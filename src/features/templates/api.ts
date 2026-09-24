import { apiUrl } from "@/lib/apiBase";

export type SiteTemplateItem = {
  slug: string;
  name: string;
  description: string;
  thumbnailUrl: string | null;
  previewUrl: string | null;
  free: boolean;
  theme?: {
    primary: string;
    accent: string;
    font: string;
  };
  layoutForm?: string;
  layoutFormLabel?: string;
  navMode?: "one-page" | "multi-page" | "single-page" | string;
  navModeLabel?: string;
  homePreview?: Record<string, unknown> | null;
};

export type SiteTemplatePage = {
  slug: string;
  title: string;
  menuLabel: string;
  enabled?: boolean;
  showInNav?: boolean;
  sortOrder?: number;
  isHome?: boolean;
  isSection?: boolean;
  isHomeSection?: boolean;
  data: unknown;
};

export type SiteTemplateDetail = SiteTemplateItem & {
  pages: SiteTemplatePage[];
};

export async function fetchTemplates(): Promise<SiteTemplateItem[]> {
  const res = await fetch(apiUrl("/api/templates"));
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: SiteTemplateItem[];
  };
  if (!json.success) throw new Error(json.message || "Load templates failed");
  return json.data;
}

export async function fetchTemplate(slug: string): Promise<SiteTemplateDetail> {
  const res = await fetch(apiUrl(`/api/templates/${encodeURIComponent(slug)}`));
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: SiteTemplateDetail;
  };
  if (!json.success) throw new Error(json.message || "Load template failed");
  return json.data;
}
