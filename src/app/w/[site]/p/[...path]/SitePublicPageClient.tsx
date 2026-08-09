"use client";

import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Render, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import Link from "next/link";
import { Loading } from "@/components/common/Loading";
import { puckConfig } from "@/puck/config";

type PageData = {
  enabled: boolean;
  isSection?: boolean;
  data: Data;
  title: string;
};

export function SitePublicPageClient({
  site,
  slug,
}: {
  site: string;
  slug: string;
}) {
  const t = useTranslations();

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ["public-page", site, slug],
    queryFn: async () => {
      const res = await fetch(
        `/api/pages/${slug}?site=${encodeURIComponent(site)}`
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Load failed");
      return json.data as PageData;
    },
  });

  if (isLoading) {
    return <Loading className="py-32" text={t("public.loading")} />;
  }

  if (isError || !page || page.isSection) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-32 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{t("public.notFound")}</h1>
        <Link href={`/w/${site}`} className="btn-primary mt-6 inline-flex">
          {t("public.backAdmin")}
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
          {t("public.backAdmin")}
        </Link>
      </div>
    );
  }

  return <Render config={puckConfig} data={page.data} />;
}
