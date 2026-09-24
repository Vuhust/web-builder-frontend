"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import type { Data } from "@puckeditor/core";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { AppNav } from "@/components/layout/AppNav";
import { TemplateCardPreview } from "@/components/templates/TemplateCardPreview";
import { useAuth } from "@/features/auth/AuthProvider";
import { fetchTemplates } from "@/features/templates/api";

export default function HomePage() {
  const t = useTranslations();
  const { user } = useAuth();
  const [q, setQ] = useState("");

  const { data: templates, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["site-templates"],
    queryFn: fetchTemplates,
    retry: 1,
  });

  const filtered = useMemo(() => {
    const list = templates || [];
    const needle = q.trim().toLowerCase();
    if (!needle) return list;
    return list.filter(
      (tpl) =>
        tpl.name.toLowerCase().includes(needle) ||
        tpl.slug.toLowerCase().includes(needle) ||
        (tpl.description || "").toLowerCase().includes(needle)
    );
  }, [templates, q]);

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-pink-50 via-slate-50 to-slate-100">
      <AppNav />

      <section className="mx-auto max-w-5xl px-4 pb-10 pt-16 sm:px-6 sm:pt-20">
        <p className="text-sm font-semibold uppercase tracking-wide text-pink-600">
          {t("app.name")}
        </p>
        <h1 className="mt-3 max-w-2xl text-4xl font-bold tracking-tight text-slate-900 sm:text-5xl">
          {t("home.headline")}
        </h1>
        <p className="mt-4 max-w-xl text-base text-slate-600 sm:text-lg">
          {t("home.sub")}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <a href="#templates">
            <Button size="lg">{t("home.browse")}</Button>
          </a>
          {user ? (
            <Link href="/admin/sites">
              <Button size="lg" variant="outline">
                {t("nav.mySites")}
              </Button>
            </Link>
          ) : (
            <Link href="/login?next=/">
              <Button size="lg" variant="outline">
                {t("home.signIn")}
              </Button>
            </Link>
          )}
        </div>
      </section>

      <section id="templates" className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        <h2 className="text-2xl font-bold text-slate-900">
          {t("home.templatesTitle")}
        </h2>
        <p className="mt-2 text-sm text-slate-500">{t("home.templatesSub")}</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("home.templatesSearch")}
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none ring-pink-200 focus:ring-2"
          />
          {!isLoading && templates?.length ? (
            <p className="text-xs text-slate-400">
              {t("home.templatesCount", {
                shown: filtered.length,
                total: templates.length,
              })}
            </p>
          ) : null}
        </div>

        {isLoading ? (
          <Loading className="py-20" text={t("common.loading")} />
        ) : isError ? (
          <div className="mt-10 rounded-2xl bg-white p-8 text-center ring-1 ring-slate-100">
            <p className="text-sm text-red-500">
              {error instanceof Error ? error.message : t("home.loadFailed")}
            </p>
            <Button className="mt-4" variant="outline" onClick={() => void refetch()}>
              {t("home.retry")}
            </Button>
          </div>
        ) : !filtered.length ? (
          <p className="mt-10 text-center text-slate-500">{t("home.templatesEmptySearch")}</p>
        ) : (
          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((tpl) => (
              <li key={tpl.slug}>
                <Link
                  href={`/templates/${tpl.slug}`}
                  className="group block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100 transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative border-b border-slate-100">
                    <TemplateCardPreview
                      data={(tpl.homePreview as Data | null) || null}
                      theme={tpl.theme}
                    />
                    {tpl.layoutFormLabel ? (
                      <span className="absolute left-3 top-3 z-10 rounded-full bg-slate-900/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm">
                        {tpl.layoutFormLabel}
                      </span>
                    ) : null}
                    {tpl.navModeLabel ? (
                      <span
                        className={
                          tpl.navMode === "one-page"
                            ? "absolute bottom-3 left-3 z-10 rounded-full bg-emerald-700/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm"
                            : tpl.navMode === "multi-page"
                              ? "absolute bottom-3 left-3 z-10 rounded-full bg-sky-700/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm"
                              : "absolute bottom-3 left-3 z-10 rounded-full bg-slate-600/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white backdrop-blur-sm"
                        }
                      >
                        {tpl.navModeLabel}
                      </span>
                    ) : null}
                    {tpl.free ? (
                      <span className="absolute right-3 top-3 z-10 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-700">
                        {t("home.free")}
                      </span>
                    ) : null}
                  </div>
                  <div className="p-4">
                    <h3 className="font-semibold text-slate-900 group-hover:text-primary-600">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm text-slate-500">
                      {tpl.description}
                    </p>
                    {tpl.navModeLabel ? (
                      <p className="mt-2 text-xs font-medium text-slate-600">
                        {tpl.navModeLabel}
                      </p>
                    ) : null}
                    <span className="mt-3 inline-block text-sm font-medium text-primary-600">
                      {t("home.preview")} →
                    </span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
