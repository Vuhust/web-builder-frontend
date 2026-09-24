import { SiteLiveShell } from "@/components/theme/SiteLiveShell";

export default async function SiteLiveLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ site: string }>;
}) {
  const { site } = await params;
  return <SiteLiveShell siteSlug={site}>{children}</SiteLiveShell>;
}
