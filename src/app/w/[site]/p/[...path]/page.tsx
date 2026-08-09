import { notFound, redirect } from "next/navigation";
import { getPage, getPagePathSegments, pagePublicPath, listPages } from "@/lib/db";
import { SitePublicPageClient } from "./SitePublicPageClient";

type Ctx = { params: Promise<{ site: string; path: string[] }> };

export default async function SitePublicPage({ params }: Ctx) {
  const { site, path: segments } = await params;
  if (!segments?.length) {
    redirect(`/w/${site}`);
  }

  const leaf = segments[segments.length - 1];
  const page = await getPage(site, leaf);
  if (!page || page.isSection) notFound();

  if (page.isHome) {
    redirect(`/w/${site}`);
  }

  const all = await listPages(site);
  const expected = await getPagePathSegments(site, page.slug);
  if (expected.join("/") !== segments.join("/")) {
    const canonical = pagePublicPath(site, page, all);
    if (canonical) redirect(canonical);
    notFound();
  }

  return <SitePublicPageClient site={site} slug={page.slug} />;
}
