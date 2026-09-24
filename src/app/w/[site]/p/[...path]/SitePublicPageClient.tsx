"use client";

import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Render, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import Link from "next/link";
import { Loading } from "@/components/common/Loading";
import { puckConfig } from "@/puck/config";
import { apiUrl } from "@/lib/apiBase";
import { usePageTheme } from "@/features/sites/PageThemeContext";
import type { SiteTheme } from "@/lib/siteTheme";

type PageData = {
  enabled: boolean;
  isSection?: boolean;
  isHomeSection?: boolean;
  isHome?: boolean;
  data: Data;
  title: string;
  publicPath?: string | null;
  theme?: SiteTheme;
};

export function SitePublicPageClient({
  site,
  slug,
  pathSegments,
}: {
  site: string;
  slug: string;
  pathSegments?: string[];
}) {
  const t = useTranslations();
  const router = useRouter();
  const { setTheme } = usePageTheme();

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ["public-page", site, slug],
    queryFn: async () => {
      const res = await fetch(
        apiUrl(`/api/pages/${encodeURIComponent(slug)}?site=${encodeURIComponent(site)}`)
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Load failed");
      return json.data as PageData;
    },
  });

  useEffect(() => {
    if (page?.theme) setTheme(page.theme);
  }, [page?.theme, setTheme]);

  useEffect(() => {
    if (!page) return;
    if (page.isHome) {
      router.replace(`/w/${site}`);
      return;
    }
    if (page.isHomeSection) {
      router.replace(page.publicPath || `/w/${site}#${slug}`);
      return;
    }
    if (page.publicPath && typeof window !== "undefined") {
      const current = window.location.pathname.replace(/\/$/, "") || "/";
      const canonicalPath =
        page.publicPath.split("#")[0].replace(/\/$/, "") || "/";
      if (current !== canonicalPath) {
        router.replace(page.publicPath);
      }
    }
  }, [page, router, site, pathSegments, slug]);

  if (isLoading) {
    return <Loading className="py-32" text={t("public.loading")} />;
  }

  if (isError || !page || page.isSection) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-32 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{t("public.notFound")}</h1>
        <Link href={`/w/${site}`} className="btn-primary mt-6 inline-flex">
          {t("public.backHome")}
        </Link>
      </div>
    );
  }

  if (!page.enabled) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-32 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{t("public.disabled")}</h1>
        <p className="mt-2 text-slate-500">{page.title}</p>
        <Link href={`/w/${site}`} className="btn-primary mt-6 inline-flex">
          {t("public.backHome")}
        </Link>
      </div>
    );
  }

  return <Render config={puckConfig} data={page.data} />;
}
