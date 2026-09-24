"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  createPage,
  deletePage,
  fetchPagesPayload,
  patchPage,
  reorderPages,
} from "@/features/pages/api";
import type {
  OrderedRow,
  PageItem,
  ParentOption,
  TemplateOpt,
} from "@/features/pages/types";
import type { PageCreateKind } from "@/features/pages/components/PageCreateForm";
import { slugify } from "@/features/pages/utils";

export function useAdminPages(siteSlug: string) {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [cloneFrom, setCloneFrom] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [menuLabel, setMenuLabel] = useState("");
  const [parentSlug, setParentSlug] = useState("");
  const [kind, setKind] = useState<PageCreateKind>("page");
  const [template, setTemplate] = useState("default");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const { data: payload, isLoading } = useQuery({
    queryKey: ["pages-all", siteSlug],
    queryFn: () => fetchPagesPayload(siteSlug),
    enabled: Boolean(siteSlug),
  });

  const pages = payload?.pages;
  const templates: TemplateOpt[] = payload?.templates || [];
  const sitePages = useMemo(() => pages || [], [pages]);

  const childrenOf = useMemo(() => {
    const map = new Map<string, PageItem[]>();
    for (const p of sitePages) {
      if (!p.parentSlug) continue;
      const list = map.get(p.parentSlug) || [];
      list.push(p);
      map.set(p.parentSlug, list);
    }
    return map;
  }, [sitePages]);

  const roots = useMemo(
    () => sitePages.filter((p) => !p.parentSlug),
    [sitePages]
  );

  const parentOptions: ParentOption[] = useMemo(() => {
    const rows: ParentOption[] = [];
    const walk = (parentKey: string | null, depth: number) => {
      const kids =
        parentKey === null
          ? roots
          : childrenOf.get(parentKey) || [];
      for (const p of kids) {
        if (
          p.isSection ||
          p.isHomeSection ||
          p.kind === "section" ||
          p.kind === "homeSection"
        ) {
          continue;
        }
        const prefix = depth > 0 ? `${"↳ ".repeat(depth)}` : "";
        rows.push({
          slug: p.slug,
          label: `${prefix}${p.menuLabel || p.title}`,
        });
        walk(p.slug, depth + 1);
      }
    };
    walk(null, 0);
    // Orphans (parent missing from list)
    for (const p of sitePages) {
      if (
        p.parentSlug &&
        !sitePages.some((x) => x.slug === p.parentSlug) &&
        !rows.some((r) => r.slug === p.slug)
      ) {
        rows.push({ slug: p.slug, label: p.menuLabel || p.title });
      }
    }
    return rows;
  }, [roots, childrenOf, sitePages]);

  const orderedSite: OrderedRow[] = useMemo(() => {
    const rows: OrderedRow[] = [];
    const seen = new Set<string>();
    const walk = (parentKey: string | null, depth: number) => {
      const kids =
        parentKey === null
          ? roots
          : childrenOf.get(parentKey) || [];
      for (const page of kids) {
        if (seen.has(page.slug)) continue;
        seen.add(page.slug);
        rows.push({ page, depth });
        walk(page.slug, depth + 1);
      }
    };
    walk(null, 0);
    for (const p of sitePages) {
      if (!seen.has(p.slug)) {
        rows.push({ page: p, depth: p.parentSlug ? 1 : 0 });
      }
    }
    return rows;
  }, [roots, childrenOf, sitePages]);

  /** Slugs that must not become parent of `slug` (self + descendants). */
  const blockedParentsFor = (slug: string): Set<string> => {
    const blocked = new Set<string>([slug]);
    const walk = (s: string) => {
      for (const c of childrenOf.get(s) || []) {
        blocked.add(c.slug);
        walk(c.slug);
      }
    };
    walk(slug);
    return blocked;
  };

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["pages-all", siteSlug] });
    await queryClient.invalidateQueries({ queryKey: ["pages-nav", siteSlug] });
  };

  const toggleNav = async (page: PageItem) => {
    setBusy(true);
    try {
      await patchPage(siteSlug, page.slug, {
        showInNav: page.showInNav === false,
      });
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const setParent = async (page: PageItem, nextParent: string | null) => {
    setBusy(true);
    try {
      await patchPage(siteSlug, page.slug, { parentSlug: nextParent });
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const setHome = async (page: PageItem) => {
    setBusy(true);
    try {
      await patchPage(siteSlug, page.slug, {
        isHome: true,
        showInNav: true,
        enabled: true,
      });
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const moveSite = async (page: PageItem, dir: -1 | 1) => {
    const flat = orderedSite.map((r) => r.page.slug);
    const idx = flat.indexOf(page.slug);
    const next = idx + dir;
    if (idx < 0 || next < 0 || next >= flat.length) return;
    const order = [...flat];
    const tmp = order[idx];
    order[idx] = order[next];
    order[next] = tmp;
    setBusy(true);
    try {
      await reorderPages(siteSlug, order);
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Reorder failed");
    } finally {
      setBusy(false);
    }
  };

  const formOpen = showNew || Boolean(cloneFrom);

  const openNew = () => {
    setCloneFrom(null);
    setShowNew(true);
    setTitle("");
    setSlug("");
    setMenuLabel("");
    setParentSlug("");
    setKind("page");
    setTemplate("default");
    setError("");
  };

  const openClone = (page: PageItem) => {
    setShowNew(false);
    setCloneFrom(page.slug);
    setTitle(`${page.title} (copy)`);
    setSlug(slugify(`${page.slug}-copy`));
    setMenuLabel(`${page.menuLabel} copy`);
    setParentSlug(page.parentSlug || "");
    setKind(
      page.isHomeSection || page.kind === "homeSection"
        ? "homeSection"
        : "page"
    );
    setTemplate("default");
    setError("");
  };

  const closeForm = () => {
    setShowNew(false);
    setCloneFrom(null);
    setError("");
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const isSection = kind === "menuSection";
      const isHomeSection = kind === "homeSection";
      const data = await createPage(siteSlug, {
        slug,
        title: title || slug,
        menuLabel: menuLabel || title || slug,
        cloneFrom: cloneFrom || undefined,
        enabled: !isSection,
        showInNav: true,
        parentSlug: isSection || isHomeSection ? null : parentSlug || null,
        isSection,
        isHomeSection,
        template: cloneFrom || isSection ? undefined : template,
      });
      await invalidate();
      closeForm();
      if (data.editPath) {
        window.location.href = data.editPath;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (page: PageItem) => {
    if (page.isHome) return;
    if (!confirm(t("pages.confirmDelete", { title: page.title }))) return;
    setBusy(true);
    try {
      await deletePage(siteSlug, page.slug);
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  const onTitleChange = (value: string) => {
    setTitle(value);
    if (!cloneFrom || !slug) setSlug(slugify(value));
  };

  const onSlugChange = (value: string) => {
    setSlug(slugify(value));
  };

  const onKindChange = (next: PageCreateKind) => {
    setKind(next);
    if (next !== "page") setParentSlug("");
  };

  return {
    isLoading,
    busy,
    error,
    formOpen,
    cloneFrom,
    title,
    slug,
    menuLabel,
    parentSlug,
    kind,
    template,
    templates,
    sitePages,
    orderedSite,
    parentOptions,
    setMenuLabel,
    setParentSlug,
    setTemplate,
    onTitleChange,
    onSlugChange,
    onKindChange,
    openNew,
    openClone,
    closeForm,
    submit,
    remove,
    toggleNav,
    setParent,
    setHome,
    moveSite,
    blockedParentsFor,
  };
}
