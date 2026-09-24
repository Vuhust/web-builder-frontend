"use client";

import { useQuery } from "@tanstack/react-query";
import { apiUrl } from "@/lib/apiBase";
import { normalizeTheme, type SiteTheme } from "@/lib/siteTheme";

export function useSiteTheme(siteSlug: string) {
  return useQuery({
    queryKey: ["site-theme", siteSlug],
    queryFn: async (): Promise<SiteTheme> => {
      const res = await fetch(
        apiUrl(`/api/pages?site=${encodeURIComponent(siteSlug)}`)
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Load theme failed");
      return normalizeTheme(json.theme as Partial<SiteTheme> | undefined);
    },
    enabled: Boolean(siteSlug),
    staleTime: 60_000,
  });
}
