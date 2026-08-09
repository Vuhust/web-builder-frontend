import { SiteHeader } from "@/components/layout/SiteHeader";

export default async function SiteLiveLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ site: string }>;
}) {
  const { site } = await params;
  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <SiteHeader siteSlug={site} />
      {children}
    </div>
  );
}
