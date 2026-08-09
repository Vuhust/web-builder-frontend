import { redirect } from "next/navigation";
import {
  DEFAULT_SITE_SLUG,
  getPage,
  pagePublicPath,
  listPages,
} from "@/lib/db";

export default async function LegacyPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await getPage(DEFAULT_SITE_SLUG, slug);
  if (page) {
    const all = await listPages(DEFAULT_SITE_SLUG);
    const path = pagePublicPath(DEFAULT_SITE_SLUG, page, all);
    if (path) redirect(path);
  }
  redirect(`/w/${DEFAULT_SITE_SLUG}/p/${slug}`);
}
