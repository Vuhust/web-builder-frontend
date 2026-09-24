"use client";

import { Suspense, use } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Render, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { puckConfig } from "@/puck/config";
import { ArrowLeft, Pencil, ExternalLink } from "lucide-react";
import { apiUrl } from "@/lib/apiBase";

type PageData = {
  title: string;
  menuLabel: string;
  enabled: boolean;
  isHome?: boolean;
  data: Data;
  updatedAt?: string;
  publicPath?: string;
  homeSections?: {
    slug: string;
    title: string;
    menuLabel: string;
    data: Data;
  }[];
};

function PreviewInner({ slug }: { slug: string }) {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const siteSlug = searchParams.get("site") || "default";
  const siteQ = `site=${encodeURIComponent(siteSlug)}`;
  const pagesHref = `/admin/pages?${siteQ}`;

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ["admin-preview", siteSlug, slug],
    queryFn: async () => {
      const res = await fetch(apiUrl(`/api/pages/${slug}?${siteQ}`));
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Load failed");
      return json.data as PageData;
    },
  });

  if (isLoading) {
    return <Loading className="py-32" text={t("preview.loading")} />;
  }

  if (isError || !page) {
    return (
      <div className="mx-auto max-w-lg px-4 py-32 text-center">
        <h1 className="text-xl font-bold text-slate-900">{t("preview.loadFailed")}</h1>
        <Link href={pagesHref} className="btn-primary mt-6 inline-flex">
          {t("common.back")}
        </Link>
      </div>
    );
  }

  const publicPath = page.publicPath || `/w/${siteSlug}/p/${slug}`;

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="sticky top-0 z-50 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href={pagesHref} className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
              <ArrowLeft className="h-5 w-5" />
            </Link>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">
                {t("preview.title", { title: page.title || slug })}
              </p>
              <p className="truncate text-xs text-slate-500">
                {page.enabled ? t("preview.visible") : t("preview.hidden")} · {publicPath}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Link href={`/admin/builder?${siteQ}&page=${encodeURIComponent(slug)}`}>
              <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5">
                <Pencil className="h-3.5 w-3.5" />
                {t("common.edit")}
              </Button>
            </Link>
            <Link href={publicPath} target="_blank">
              <Button size="sm" className="inline-flex items-center gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" />
                {t("common.live")}
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-5xl px-2 py-6 sm:px-4">
        <div className="overflow-hidden rounded-2xl bg-white shadow-lg ring-1 ring-slate-200">
          <Render config={puckConfig} data={page.data} />
          {(page.homeSections || []).map((section) => (
            <section
              key={section.slug}
              id={section.slug}
              className="scroll-mt-20 border-t border-dashed border-slate-200"
            >
              <Render config={puckConfig} data={section.data} />
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function AdminPreviewPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  return (
    <Suspense fallback={<Loading className="py-32" />}>
      <PreviewInner slug={slug} />
    </Suspense>
  );
}
