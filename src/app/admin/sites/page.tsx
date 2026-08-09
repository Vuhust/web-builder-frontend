"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  ArrowLeft,
  Plus,
  FileText,
  Download,
  Trash2,
  Pencil,
  ExternalLink,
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

export default function AdminSitesPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const [showNew, setShowNew] = useState(false);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [renaming, setRenaming] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const { data: sites, isLoading } = useQuery({
    queryKey: ["sites"],
    queryFn: fetchSites,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["sites"] });

  const submit = async () => {
    setBusy(true);
    setError("");
    try {
      const site = await createSite({
        slug,
        name: name || slug,
      });
      await invalidate();
      setShowNew(false);
      setName("");
      setSlug("");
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
      await updateSite(site.slug, renameValue.trim() || site.name);
      setRenaming(null);
      await invalidate();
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
        <Link href="/admin" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-sm text-slate-500">{t("common.admin")}</span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t("sites.title")}</h1>
          <p className="mt-2 text-slate-500">{t("sites.subtitle")}</p>
        </div>
        <Button
          onClick={() => {
            setShowNew(true);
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
                  setName(e.target.value);
                  if (!slug) setSlug(slugify(e.target.value));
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
                onChange={(e) => setSlug(slugify(e.target.value))}
                placeholder={t("sites.slugPlaceholder")}
                className="mt-1"
              />
            </div>
          </div>
          {error ? <p className="mt-3 text-sm text-red-500">{error}</p> : null}
          <div className="mt-4 flex gap-2">
            <Button onClick={() => void submit()} disabled={busy || !slug}>
              {busy ? t("sites.creating") : t("sites.createOpen")}
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowNew(false)}
              disabled={busy}
            >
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
                  /w/{site.slug} · {t("sites.pageCount", { count: site.pageCount })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href={site.pagesAdminPath}>
                  <Button
                    size="sm"
                    className="inline-flex items-center gap-1.5"
                  >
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
                <a href={`/api/sites/${encodeURIComponent(site.slug)}/export`}>
                  <Button
                    size="sm"
                    variant="outline"
                    className="inline-flex items-center gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" />
                    {t("sites.exportZip")}
                  </Button>
                </a>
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
