import { redirect } from "next/navigation";

/** Legacy public URL → multi-site path (Spring-backed client will load the page). */
export default async function LegacyPublicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  redirect(`/w/default/p/${encodeURIComponent(slug)}`);
}
