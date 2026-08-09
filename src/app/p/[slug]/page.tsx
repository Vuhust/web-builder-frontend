import { redirect } from "next/navigation";
import {
  DEFAULT_SITE_SLUG,
  getPage,
  pagePublicPath,
} from "@/lib/db";

export default async function LegacyPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getPage(DEFAULT_SITE_SLUG, slug);
  if (page) {
    const path = pagePublicPath(DEFAULT_SITE_SLUG, page);
    if (path) redirect(path);
  }
  redirect(`/w/${DEFAULT_SITE_SLUG}/p/${slug}`);
}
