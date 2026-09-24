"use client";

import { use } from "react";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Render, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import Link from "next/link";
import { Loading } from "@/components/common/Loading";
import { puckConfig } from "@/puck/config";
import { apiUrl } from "@/lib/apiBase";
import { usePageTheme } from "@/features/sites/PageThemeContext";
import type { SiteTheme } from "@/lib/siteTheme";

type HomeSectionBlock = {
  slug: string;
  title: string;
  menuLabel: string;
  data: Data;
};

type PageData = {
  enabled: boolean;
  isSection?: boolean;
  isHomeSection?: boolean;
  isHome?: boolean;
  data: Data;
  title: string;
  slug: string;
  theme?: SiteTheme;
  homeSections?: HomeSectionBlock[];
};

function scrollToHash() {
  if (typeof window === "undefined") return;
  const id = window.location.hash.replace(/^#/, "");
  if (!id) return;
  const el = document.getElementById(id);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function SiteHomePage({
  params,
}: {
  params: Promise<{ site: string }>;
}) {
  const { site } = use(params);
  const t = useTranslations();
  const { setTheme } = usePageTheme();

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ["public-site-home", site],
    queryFn: async () => {
      const listRes = await fetch(
        apiUrl(`/api/pages?site=${encodeURIComponent(site)}`)
      );
      const listJson = await listRes.json();
      if (!listJson.success) throw new Error(listJson.message || "Load failed");
      const pages = listJson.data as {
        slug: string;
        isHome?: boolean;
        isSection?: boolean;
        isHomeSection?: boolean;
        enabled?: boolean;
      }[];
      const home =
        pages.find((p) => p.isHome && !p.isSection && !p.isHomeSection) ||
        pages.find((p) => !p.isSection && !p.isHomeSection);
      if (!home) throw new Error("No home page");
      const res = await fetch(
        apiUrl(`/api/pages/${home.slug}?site=${encodeURIComponent(site)}`)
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
    scrollToHash();
    const onHash = () => scrollToHash();
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [page]);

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

  const sections = page.homeSections || [];

  return (
    <>
      <Render config={puckConfig} data={page.data} />
      {sections.map((section) => (
        <section
          key={section.slug}
          id={section.slug}
          className="scroll-mt-20"
          aria-label={section.menuLabel || section.title}
        >
          <Render config={puckConfig} data={section.data} />
        </section>
      ))}
    </>
  );
}
