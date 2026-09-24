"use client";

import type { ReactNode } from "react";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Loading } from "@/components/common/Loading";
import { PageThemeProvider } from "@/features/sites/PageThemeContext";
import { useSiteTheme } from "@/features/sites/useSiteTheme";
import { useTranslations } from "next-intl";

/** Site chrome; page CSS/theme is applied per-page via PageThemeProvider + setTheme. */
export function SiteLiveShell({
  siteSlug,
  children,
}: {
  siteSlug: string;
  children: ReactNode;
}) {
  const t = useTranslations();
  const { data: siteTheme, isLoading } = useSiteTheme(siteSlug);

  if (isLoading) {
    return <Loading className="py-32" text={t("public.loading")} />;
  }

  return (
    <PageThemeProvider initialTheme={siteTheme}>
      <SiteHeader siteSlug={siteSlug} />
      {children}
    </PageThemeProvider>
  );
}
