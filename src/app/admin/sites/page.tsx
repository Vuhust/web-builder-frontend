"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Plus,
  FileText,
  Trash2,
  Pencil,
  ExternalLink,
  Palette,
  Download,
} from "lucide-react";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import {
  createSite,
  deleteSite,
  fetchSites,
  updateSite,
  type SiteItem,
} from "@/features/pages/api";
import { slugify } from "@/features/pages/utils";
import {
  DEFAULT_SITE_THEME,
  SITE_FONT_OPTIONS,
  normalizeTheme,
} from "@/lib/siteTheme";

export default function AdminSitesPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugLocked, setSlugLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [themeEdit, setThemeEdit] = useState<string | null>(null);
  const [themePrimary, setThemePrimary] = useState(DEFAULT_SITE_THEME.primary);
  const [themeAccent, setThemeAccent] = useState(DEFAULT_SITE_THEME.accent);
  const [themeFont, setThemeFont] = useState(DEFAULT_SITE_THEME.font);
  const [themeMsg, setThemeMsg] = useState("");

  const { data: sites, isLoading } = useQuery({
    queryKey: ["sites"],
    queryFn: fetchSites,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["sites"] });

  const resetForm = () => {
    setShowNew(false);
    setName("");
    setSlug("");
    setSlugLocked(false);
    setError("");
  };

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const cleanSlug = slugify(slug || name);
      if (cleanSlug.length < 2) {
        throw new Error("Slug tối thiểu 2 ký tự (a-z, 0-9, dấu gạch ngang)");
      }
      const site = await createSite({
        slug: cleanSlug,
        name: (name || cleanSlug).trim(),
      });
      await invalidate();
      resetForm();
      window.location.href = site.pagesAdminPath;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Create failed");
    } finally {
      setBusy(false);
    }
  };

  const saveRename = async (site: SiteItem) => {
    setBusy(true);
    try {
      await updateSite(site.slug, { name: renameValue.trim() || site.name });
      setRenaming(null);
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const openTheme = (site: SiteItem) => {
    const theme = normalizeTheme(site.theme);
    setThemeEdit(site.slug);
    setThemePrimary(theme.primary);
    setThemeAccent(theme.accent);
    setThemeFont(theme.font);
    setThemeMsg("");
  };

  const saveTheme = async (site: SiteItem) => {
    setBusy(true);
    setThemeMsg("");
    try {
      await updateSite(site.slug, {
        themePrimary,
        themeAccent,
        themeFont,
      });
      await invalidate();
      void queryClient.invalidateQueries({ queryKey: ["site-theme", site.slug] });
      setThemeMsg(t("sites.themeSaved"));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Update failed");
    } finally {
      setBusy(false);
    }
  };

  const remove = async (site: SiteItem) => {
    if (!confirm(t("sites.confirmDelete", { name: site.name }))) return;
    setBusy(true);
    try {
      await deleteSite(site.slug);
      await invalidate();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  };

  if (isLoading) {
    return <Loading className="py-32" text={t("common.loading")} />;
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-2">
        <Link
          href="/admin"
          className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-sm text-slate-500">{t("nav.mySites")}</span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t("sites.title")}</h1>
          <p className="mt-2 text-slate-500">{t("sites.subtitle")}</p>
        </div>
        <Button
          onClick={() => {
            setShowNew(true);
            setName("");
            setSlug("");
            setSlugLocked(false);
            setError("");
          }}
          className="inline-flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          {t("sites.add")}
        </Button>
      </div>

      {showNew ? (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold text-slate-900">{t("sites.formNew")}</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-medium text-slate-600">
                {t("sites.fieldName")}
              </label>
              <Input
                value={name}
                onChange={(e) => {
                  const next = e.target.value;
                  setName(next);
                  if (!slugLocked) setSlug(slugify(next));
                }}
                placeholder={t("sites.namePlaceholder")}
                className="mt-1"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-slate-600">
                {t("sites.fieldSlug")}
              </label>
              <Input
                value={slug}
                onChange={(e) => {
                  setSlugLocked(true);
                  setSlug(slugify(e.target.value));
                }}
                placeholder={t("sites.slugPlaceholder")}
                className="mt-1"
              />
            </div>
          </div>
          {error ? <p className="mt-3 text-sm text-red-500">{error}</p> : null}
          <div className="mt-4 flex gap-2">
            <Button
              onClick={() => void submit()}
              disabled={busy || slugify(slug || name).length < 2}
            >
              {busy ? t("sites.creating") : t("sites.createOpen")}
            </Button>
            <Button variant="outline" onClick={resetForm} disabled={busy}>
              {t("common.cancel")}
            </Button>
          </div>
        </div>
      ) : null}

      <section className="mt-10 space-y-3">
        {(sites || []).map((site) => (
          <div
            key={site.slug}
            className="rounded-xl bg-white px-4 py-4 ring-1 ring-slate-100"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                {renaming === site.slug ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      value={renameValue}
                      onChange={(e) => setRenameValue(e.target.value)}
                      className="!w-56"
                    />
                    <Button
                      size="sm"
                      onClick={() => void saveRename(site)}
                      disabled={busy}
                    >
                      {t("common.save")}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setRenaming(null)}
                    >
                      {t("common.cancel")}
                    </Button>
                  </div>
                ) : (
                  <h2 className="truncate text-lg font-bold text-slate-900">
                    {site.name}
                  </h2>
                )}
                <p className="mt-1 text-xs text-slate-400">
                  /w/{site.slug} ·{" "}
                  {t("sites.pageCount", { count: site.pageCount })}
                </p>
                {site.theme ? (
                  <div className="mt-2 flex items-center gap-2">
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-slate-200"
                      style={{ background: site.theme.primary }}
                    />
                    <span
                      className="h-3 w-3 rounded-full ring-1 ring-slate-200"
                      style={{ background: site.theme.accent }}
                    />
                    <span className="text-[11px] text-slate-400">
                      {site.theme.font}
                    </span>
                  </div>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={`/admin/sites/${site.slug}/import`}>
                  <Button size="sm" variant="outline" className="inline-flex items-center gap-1.5">
                    <Download className="h-3.5 w-3.5" />
                    Shopee
                  </Button>
                </Link>
                <Link href={site.pagesAdminPath}>
                  <Button size="sm" className="inline-flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    {t("sites.openPages")}
                  </Button>
                </Link>
                <Link href={site.homePath} target="_blank">
                  <Button
                    size="sm"
                    variant="outline"
                    className="inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {t("common.live")}
                  </Button>
                </Link>
                <Button
                  size="sm"
                  variant="outline"
                  className="inline-flex items-center gap-1.5"
                  onClick={() =>
                    themeEdit === site.slug
                      ? setThemeEdit(null)
                      : openTheme(site)
                  }
                  disabled={busy}
                >
                  <Palette className="h-3.5 w-3.5" />
                  {t("sites.themeEdit")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="inline-flex items-center gap-1.5"
                  onClick={() => {
                    setRenaming(site.slug);
                    setRenameValue(site.name);
                  }}
                  disabled={busy}
                >
                  <Pencil className="h-3.5 w-3.5" />
                  {t("sites.rename")}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="inline-flex items-center gap-1.5 text-red-600"
                  onClick={() => void remove(site)}
                  disabled={busy}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("common.delete")}
                </Button>
              </div>
            </div>

            {themeEdit === site.slug ? (
              <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-3">
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    {t("sites.themePrimary")}
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={themePrimary}
                      onChange={(e) => setThemePrimary(e.target.value)}
                      className="h-9 w-10 cursor-pointer rounded border border-slate-200 bg-white"
                    />
                    <Input
                      value={themePrimary}
                      onChange={(e) => setThemePrimary(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    {t("sites.themeAccent")}
                  </label>
                  <div className="mt-1 flex items-center gap-2">
                    <input
                      type="color"
                      value={themeAccent}
                      onChange={(e) => setThemeAccent(e.target.value)}
                      className="h-9 w-10 cursor-pointer rounded border border-slate-200 bg-white"
                    />
                    <Input
                      value={themeAccent}
                      onChange={(e) => setThemeAccent(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-600">
                    {t("sites.themeFont")}
                  </label>
                  <select
                    value={themeFont}
                    onChange={(e) => setThemeFont(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    {SITE_FONT_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex items-center gap-2 sm:col-span-3">
                  <Button
                    size="sm"
                    onClick={() => void saveTheme(site)}
                    disabled={busy}
                  >
                    {t("sites.themeSave")}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setThemeEdit(null)}
                  >
                    {t("common.cancel")}
                  </Button>
                  {themeMsg ? (
                    <span className="text-xs text-green-600">{themeMsg}</span>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>
        ))}
        {!sites?.length ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {t("sites.empty")}
          </p>
        ) : null}
      </section>
    </div>
  );
}
