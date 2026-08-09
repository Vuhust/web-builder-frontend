"use client";

import { Suspense, useEffect } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, ArrowLeft, Download, Eye, ExternalLink } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { PageCreateForm } from "@/features/pages/components/PageCreateForm";
import { PagesList } from "@/features/pages/components/PagesList";
import { useAdminPages } from "@/features/pages/useAdminPages";
import { fetchSites } from "@/features/pages/api";

const LAST_SITE_KEY = "admin-last-site";

function AdminPagesInner() {
  const t = useTranslations();
  const router = useRouter();
  const searchParams = useSearchParams();
  const siteFromUrl = searchParams.get("site") || "";

  const { data: sites, isLoading: sitesLoading } = useQuery({
    queryKey: ["sites"],
    queryFn: fetchSites,
  });

  useEffect(() => {
    if (sitesLoading || !sites?.length) return;
    if (siteFromUrl && sites.some((s) => s.slug === siteFromUrl)) {
      try {
        localStorage.setItem(LAST_SITE_KEY, siteFromUrl);
      } catch {
        /* ignore */
      }
      return;
    }
    let next = sites[0].slug;
    try {
      const remembered = localStorage.getItem(LAST_SITE_KEY);
      if (remembered && sites.some((s) => s.slug === remembered)) {
        next = remembered;
      }
    } catch {
      /* ignore */
    }
    router.replace(`/admin/pages?site=${encodeURIComponent(next)}`);
  }, [sites, sitesLoading, siteFromUrl, router]);

  const siteSlug = siteFromUrl;
  const site = sites?.find((s) => s.slug === siteSlug);
  const pages = useAdminPages(siteSlug);

  if (sitesLoading || !siteSlug || !site) {
    return <Loading className="py-32" text={t("common.loading")} />;
  }

  if (pages.isLoading) {
    return <Loading className="py-32" text={t("common.loading")} />;
  }

  const homePage =
    pages.sitePages.find((p) => p.isHome && !p.isSection) ||
    pages.sitePages.find((p) => !p.isSection);
  const previewHref = homePage?.previewPath
    ? homePage.previewPath
    : homePage
      ? `/admin/preview/${encodeURIComponent(homePage.slug)}?site=${encodeURIComponent(siteSlug)}`
      : null;
  const liveHref = site.homePath || `/w/${encodeURIComponent(siteSlug)}`;

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link
          href="/admin/sites"
          className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-sm text-slate-500">
          <Link href="/admin/sites" className="hover:text-pink-600">
            {t("sites.title")}
          </Link>
          <span className="mx-1.5 text-slate-300">/</span>
          {site.name}
        </span>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t("pages.title")}</h1>
          <p className="mt-2 text-slate-500">{t("pages.subtitle")}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {previewHref ? (
            <Link href={previewHref} target="_blank">
              <Button variant="outline" className="inline-flex items-center gap-2">
                <Eye className="h-4 w-4" />
                {t("common.preview")}
              </Button>
            </Link>
          ) : null}
          <Link href={liveHref} target="_blank">
            <Button variant="outline" className="inline-flex items-center gap-2">
              <ExternalLink className="h-4 w-4" />
              {t("common.live")}
            </Button>
          </Link>
          <a href={`/api/sites/${encodeURIComponent(siteSlug)}/export`}>
            <Button variant="outline" className="inline-flex items-center gap-2">
              <Download className="h-4 w-4" />
              {t("sites.exportZip")}
            </Button>
          </a>
          <Button onClick={pages.openNew} className="inline-flex items-center gap-2">
            <Plus className="h-4 w-4" />
            {t("pages.add")}
          </Button>
        </div>
      </div>

      {pages.formOpen && (
        <PageCreateForm
          cloneFrom={pages.cloneFrom}
          title={pages.title}
          slug={pages.slug}
          menuLabel={pages.menuLabel}
          parentSlug={pages.parentSlug}
          isSection={pages.isSection}
          template={pages.template}
          templates={pages.templates}
          parentOptions={pages.parentOptions}
          busy={pages.busy}
          error={pages.error}
          onTitleChange={pages.onTitleChange}
          onSlugChange={pages.onSlugChange}
          onMenuLabelChange={pages.setMenuLabel}
          onParentSlugChange={pages.setParentSlug}
          onSectionChange={pages.onSectionChange}
          onTemplateChange={pages.setTemplate}
          onSubmit={() => void pages.submit()}
          onCancel={pages.closeForm}
        />
      )}

      <PagesList
        siteSlug={siteSlug}
        sitePages={pages.sitePages}
        orderedSite={pages.orderedSite}
        parentOptions={pages.parentOptions}
        busy={pages.busy}
        blockedParentsFor={pages.blockedParentsFor}
        onClone={pages.openClone}
        onRemove={(p) => void pages.remove(p)}
        onToggleNav={(p) => void pages.toggleNav(p)}
        onMove={(p, dir) => void pages.moveSite(p, dir)}
        onSetParent={(p, parent) => void pages.setParent(p, parent)}
        onSetHome={(p) => void pages.setHome(p)}
      />
    </div>
  );
}

export default function AdminPagesPage() {
  return (
    <Suspense fallback={<Loading className="py-32" />}>
      <AdminPagesInner />
    </Suspense>
  );
}
