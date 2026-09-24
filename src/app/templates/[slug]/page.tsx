"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Render, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { AppNav } from "@/components/layout/AppNav";
import { SiteThemeScope } from "@/components/theme/SiteThemeScope";
import { puckConfig } from "@/puck/config";
import { useAuth } from "@/features/auth/AuthProvider";
import { fetchTemplate, type SiteTemplatePage } from "@/features/templates/api";
import { resolveTemplateSlug } from "@/features/templates/slugAliases";
import { scrollToHashId } from "@/features/templates/scrollToHash";
import { createSite } from "@/features/pages/api";
import { slugify } from "@/features/pages/utils";
import { normalizeTheme } from "@/lib/siteTheme";

function UseTemplateModal({
  templateSlug,
  templateName,
  onClose,
}: {
  templateSlug: string;
  templateName: string;
  onClose: () => void;
}) {
  const t = useTranslations();
  const [name, setName] = useState(templateName);
  const [slug, setSlug] = useState(slugify(templateName));
  const [slugLocked, setSlugLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (goLive: boolean) => {
    setBusy(true);
    setError("");
    try {
      const cleanSlug = slugify(slug || name);
      if (cleanSlug.length < 2) {
        throw new Error("Slug tối thiểu 2 ký tự");
      }
      const site = await createSite({
        slug: cleanSlug,
        name: (name || cleanSlug).trim(),
        templateSlug,
      });
      window.location.href = goLive ? site.homePath : site.pagesAdminPath;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4">
      <div
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
        role="dialog"
        aria-modal="true"
      >
        <h2 className="text-lg font-bold text-slate-900">
          {t("templates.createTitle")}
        </h2>
        <p className="mt-1 text-sm text-slate-500">{templateName}</p>
        <div className="mt-4 space-y-3">
          <div>
            <label className="text-xs font-medium text-slate-500">
              {t("templates.name")}
            </label>
            <Input
              className="mt-1"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!slugLocked) setSlug(slugify(e.target.value));
              }}
            />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500">
              {t("templates.slug")}
            </label>
            <Input
              className="mt-1"
              value={slug}
              onChange={(e) => {
                setSlugLocked(true);
                setSlug(e.target.value);
              }}
            />
            <p className="mt-1 text-[11px] text-slate-400">
              /w/{slugify(slug || name) || "…"}
            </p>
          </div>
          {error ? <p className="text-sm text-red-500">{error}</p> : null}
        </div>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            {t("common.cancel")}
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => void submit(false)}
          >
            {t("templates.createEdit")}
          </Button>
          <Button disabled={busy} onClick={() => void submit(true)}>
            {busy ? t("templates.creating") : t("templates.createLive")}
          </Button>
        </div>
      </div>
    </div>
  );
}

function navLinkClass(active: boolean) {
  return active
    ? "text-sm font-semibold text-primary-600"
    : "text-sm font-medium text-slate-700 hover:text-primary-600";
}

function PreviewNavItem({
  basePath,
  page,
  active,
  onePageScroll,
  onSelectPage,
}: {
  basePath: string;
  page: SiteTemplatePage;
  active: boolean;
  onePageScroll: boolean;
  onSelectPage: (slug: string) => void;
}) {
  const label = page.menuLabel || page.title;

  if (onePageScroll) {
    const href = page.isHome ? basePath : `${basePath}#${page.slug}`;
    if (page.isHome) {
      return (
        <a
          href={href}
          className={navLinkClass(active)}
          onClick={(e) => {
            if (typeof window === "undefined") return;
            if (window.location.pathname.replace(/\/$/, "") === basePath.replace(/\/$/, "")) {
              e.preventDefault();
              window.history.pushState(null, "", href);
              window.scrollTo({ top: 0, behavior: "smooth" });
            }
          }}
        >
          {label}
        </a>
      );
    }
    return (
      <a
        href={href}
        className={navLinkClass(active)}
        onClick={(e) => {
          if (typeof window === "undefined") return;
          if (window.location.pathname.replace(/\/$/, "") === basePath.replace(/\/$/, "")) {
            e.preventDefault();
            window.history.pushState(null, "", href);
            scrollToHashId(page.slug);
          }
        }}
      >
        {label}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelectPage(page.slug)}
      className={navLinkClass(active)}
    >
      {label}
    </button>
  );
}

function TemplatePreviewInner() {
  const t = useTranslations();
  const params = useParams();
  const search = useSearchParams();
  const router = useRouter();
  const rawSlug = String(params.slug || "");
  const slug = resolveTemplateSlug(rawSlug);
  const basePath = `/templates/${slug}`;
  const { user, loading: authLoading } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [activePage, setActivePage] = useState<string | null>(null);

  useEffect(() => {
    if (rawSlug !== slug) {
      const q = search.toString();
      router.replace(`${basePath}${q ? `?${q}` : ""}`, { scroll: false });
    }
  }, [rawSlug, slug, basePath, router, search]);

  const { data, isLoading, isError } = useQuery({
    queryKey: ["site-template", slug],
    queryFn: () => fetchTemplate(slug),
    enabled: Boolean(slug),
  });

  const pages = data?.pages || [];
  const onePageScroll = data?.navMode === "one-page";

  const homePage = useMemo(
    () =>
      pages.find((p) => p.isHome && !p.isHomeSection) ||
      pages.find((p) => !p.isSection && !p.isHomeSection),
    [pages]
  );

  const homeSections = useMemo(
    () => pages.filter((p) => p.isHomeSection && p.enabled !== false),
    [pages]
  );

  const navPages = useMemo(() => {
    if (onePageScroll) {
      const items: SiteTemplatePage[] = [];
      if (homePage) items.push(homePage);
      items.push(...homeSections);
      return items;
    }
    return pages.filter((p) => !p.isSection);
  }, [onePageScroll, homePage, homeSections, pages]);

  const [hashId, setHashId] = useState("");

  useEffect(() => {
    if (!onePageScroll) return;
    const sync = () => setHashId(window.location.hash.replace(/^#/, ""));
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [onePageScroll]);

  const currentPage = useMemo(() => {
    if (!pages.length) return null;
    if (onePageScroll) return homePage || pages[0];
    const key =
      activePage || pages.find((p) => p.isHome)?.slug || pages[0].slug;
    return pages.find((p) => p.slug === key) || pages[0];
  }, [pages, activePage, onePageScroll, homePage]);

  const pageData = (currentPage?.data as Data | null) || null;

  useEffect(() => {
    if (!onePageScroll || !data) return;
    const onHash = () => {
      setHashId(window.location.hash.replace(/^#/, ""));
      scrollToHashId();
    };
    onHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [onePageScroll, data]);

  useEffect(() => {
    if (authLoading) return;
    if (search.get("use") === "1" && user) {
      setShowCreate(true);
      router.replace(basePath, { scroll: false });
    }
  }, [authLoading, user, search, basePath, router]);

  const onUse = () => {
    if (!user) {
      const next = encodeURIComponent(`${basePath}?use=1`);
      router.push(`/login?next=${next}`);
      return;
    }
    setShowCreate(true);
  };

  if (isLoading || authLoading) {
    return <Loading className="py-32" text={t("common.loading")} />;
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-lg px-4 py-24 text-center">
        <h1 className="text-2xl font-bold text-slate-900">
          {t("templates.notFound")}
        </h1>
        <Link href="/#templates" className="mt-6 inline-block text-pink-600 underline">
          {t("templates.back")}
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AppNav
        trailing={
          <Button size="sm" onClick={onUse}>
            {t("templates.use")}
          </Button>
        }
      />

      <SiteThemeScope theme={normalizeTheme(data.theme)} className="bg-white">
        <div className="border-b border-slate-100 bg-slate-50 px-4 py-2 text-center sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-2">
            {data.layoutFormLabel ? (
              <span className="inline-flex rounded-full bg-slate-900 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-white">
                {data.layoutFormLabel}
              </span>
            ) : null}
            {data.navModeLabel ? (
              <span
                className={
                  data.navMode === "one-page"
                    ? "inline-flex rounded-full bg-emerald-700 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-white"
                    : data.navMode === "multi-page"
                      ? "inline-flex rounded-full bg-sky-700 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-white"
                      : "inline-flex rounded-full bg-slate-500 px-3 py-0.5 text-xs font-semibold uppercase tracking-wide text-white"
                }
              >
                {data.navModeLabel}
              </span>
            ) : null}
          </div>
        </div>

        <div className="border-b border-slate-100 bg-white">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div>
              <p className="text-sm font-bold text-slate-900">{data.name}</p>
              <p className="text-xs text-slate-500">{data.description}</p>
            </div>
            <nav className="flex flex-wrap items-center gap-4">
              {navPages.map((p) => {
                const active = onePageScroll
                  ? p.isHome
                    ? !hashId
                    : hashId === p.slug
                  : currentPage?.slug === p.slug;
                return (
                  <PreviewNavItem
                    key={p.slug}
                    basePath={basePath}
                    page={p}
                    active={active}
                    onePageScroll={onePageScroll}
                    onSelectPage={setActivePage}
                  />
                );
              })}
            </nav>
          </div>
        </div>

        <div className="mx-auto max-w-5xl">
          {onePageScroll && homePage ? (
            <>
              <Render config={puckConfig} data={homePage.data as Data} />
              {homeSections.map((section) => (
                <section
                  key={section.slug}
                  id={section.slug}
                  className="scroll-mt-20"
                  aria-label={section.menuLabel || section.title}
                >
                  <Render config={puckConfig} data={section.data as Data} />
                </section>
              ))}
            </>
          ) : pageData ? (
            <Render config={puckConfig} data={pageData} />
          ) : (
            <p className="py-20 text-center text-slate-500">
              {t("templates.loadFailed")}
            </p>
          )}
        </div>
      </SiteThemeScope>

      {showCreate ? (
        <UseTemplateModal
          templateSlug={data.slug}
          templateName={data.name}
          onClose={() => setShowCreate(false)}
        />
      ) : null}
    </div>
  );
}

export default function TemplatePreviewPage() {
  const t = useTranslations();
  return (
    <Suspense fallback={<Loading className="py-32" text={t("common.loading")} />}>
      <TemplatePreviewInner />
    </Suspense>
  );
}
