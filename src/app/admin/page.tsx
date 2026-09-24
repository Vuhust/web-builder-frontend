"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { useLocale, useTranslations } from "next-intl";
import { FileText, ImageIcon, Plus, ArrowRight, Globe } from "lucide-react";
import { fetchSites } from "@/features/pages/api";
import { apiUrl } from "@/lib/apiBase";

type PageItem = {
  slug: string;
  title: string;
  updatedAt: string;
  editPath: string | null;
  previewPath: string | null;
  publicPath: string | null;
  isSection?: boolean;
  siteSlug?: string;
};

export default function AdminPage() {
  const t = useTranslations();
  const locale = useLocale();
  const dateLocale = locale === "vi" ? "vi-VN" : "en-US";

  const { data: sites, isLoading: sitesLoading } = useQuery({
    queryKey: ["sites"],
    queryFn: fetchSites,
  });

  const primarySite = sites?.[0]?.slug || "default";

  const { data: pages, isLoading } = useQuery({
    queryKey: ["pages-all", primarySite],
    queryFn: async () => {
      const res = await fetch(
        apiUrl(`/api/pages?site=${encodeURIComponent(primarySite)}`)
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Load failed");
      return (json.data as PageItem[]).filter((p) => !p.isSection);
    },
    enabled: Boolean(sites?.length),
  });

  if (sitesLoading || isLoading) {
    return <Loading className="py-32" text={t("common.loading")} />;
  }

  const recent = (pages || []).slice(0, 5);
  const pagesHref = `/admin/pages?site=${encodeURIComponent(primarySite)}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6">
      <h1 className="text-3xl font-bold text-slate-900">{t("app.name")}</h1>
      <p className="mt-1 text-slate-500">{t("app.tagline")}</p>

      <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/admin/sites"
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition hover:ring-pink-200"
        >
          <Globe className="h-8 w-8 text-pink-600" />
          <h2 className="mt-4 font-bold text-slate-900">{t("home.sitesTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("home.sitesDesc")}</p>
        </Link>
        <Link
          href={pagesHref}
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition hover:ring-pink-200"
        >
          <FileText className="h-8 w-8 text-pink-600" />
          <h2 className="mt-4 font-bold text-slate-900">{t("home.pagesTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("home.pagesDesc")}</p>
        </Link>
        <Link
          href="/admin/media"
          className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-100 transition hover:ring-pink-200"
        >
          <ImageIcon className="h-8 w-8 text-pink-600" />
          <h2 className="mt-4 font-bold text-slate-900">{t("home.mediaTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("home.mediaDesc")}</p>
        </Link>
      </div>

      <div className="mt-4">
        <Link
          href="/admin/sites"
          className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-6 py-4 text-white shadow-sm transition hover:bg-slate-800"
        >
          <Plus className="h-5 w-5" />
          <span>
            <span className="block font-bold">{t("home.createTitle")}</span>
            <span className="block text-sm text-slate-300">
              {t("home.createDesc")}
            </span>
          </span>
        </Link>
      </div>

      <section className="mt-12">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {t("home.recent")}
          </h2>
          <Link href={pagesHref} className="text-sm text-pink-600 hover:underline">
            {t("home.viewAll")}
          </Link>
        </div>
        <div className="mt-3 space-y-2">
          {recent.map((page) => (
            <div
              key={page.slug}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-white px-4 py-3 ring-1 ring-slate-100"
            >
              <div>
                <p className="font-medium text-slate-900">{page.title}</p>
                <p className="text-xs text-slate-400">
                  {page.publicPath || `/w/${primarySite}/p/${page.slug}`} ·{" "}
                  {new Date(page.updatedAt).toLocaleString(dateLocale)}
                </p>
              </div>
              <div className="flex gap-2">
                {page.editPath ? (
                  <Link href={page.editPath}>
                    <Button size="sm">{t("common.edit")}</Button>
                  </Link>
                ) : null}
                {page.previewPath ? (
                  <Link href={page.previewPath} target="_blank">
                    <Button size="sm" variant="outline">
                      {t("common.preview")}
                    </Button>
                  </Link>
                ) : null}
              </div>
            </div>
          ))}
          {!recent.length ? (
            <p className="py-8 text-center text-sm text-slate-500">
              {t("home.empty")}{" "}
              <Link href="/admin/sites" className="text-pink-600">
                /admin/sites
              </Link>
            </p>
          ) : null}
        </div>
      </section>

      <p className="mt-10 flex items-center gap-2 text-sm text-slate-400">
        <ArrowRight className="h-4 w-4" />
        {t("home.workflow")}
      </p>
    </div>
  );
}
