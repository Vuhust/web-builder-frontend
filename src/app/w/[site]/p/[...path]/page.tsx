import { redirect } from "next/navigation";
import { SitePublicPageClient } from "./SitePublicPageClient";

type Ctx = { params: Promise<{ site: string; path: string[] }> };

/** Public nested page — leaf slug from URL; content loads from Spring (client). */
export default async function SitePublicPage({ params }: Ctx) {
  const { site, path: segments } = await params;
  if (!segments?.length) {
    redirect(`/w/${site}`);
  }

  const leaf = segments[segments.length - 1];
  return (
    <SitePublicPageClient
      site={site}
      slug={leaf}
      pathSegments={segments}
    />
  );
}
