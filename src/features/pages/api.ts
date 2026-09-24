import { apiFetch } from "@/lib/apiBase";
import type { PageItem, TemplateOpt } from "@/features/pages/types";

async function assertOk(res: Response, fallback: string) {
  const json = (await res.json()) as { success: boolean; message?: string };
  if (!json.success) throw new Error(json.message || fallback);
  return json;
}

function withSite(path: string, siteSlug: string) {
  const join = path.includes("?") ? "&" : "?";
  return `${path}${join}site=${encodeURIComponent(siteSlug)}`;
}

export async function fetchPagesPayload(siteSlug: string): Promise<{
  pages: PageItem[];
  templates: TemplateOpt[];
}> {
  const res = await apiFetch(withSite("/api/pages", siteSlug));
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: PageItem[];
    templates?: TemplateOpt[];
  };
  if (!json.success) throw new Error(json.message || "Load failed");
  return {
    pages: json.data,
    templates: json.templates || [],
  };
}

export async function patchPage(
  siteSlug: string,
  slug: string,
  body: Record<string, unknown>
): Promise<void> {
  const res = await apiFetch(withSite(`/api/pages/${slug}`, siteSlug), {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  await assertOk(res, "Update failed");
}

export async function reorderPages(
  siteSlug: string,
  order: string[]
): Promise<void> {
  const res = await apiFetch(withSite("/api/pages", siteSlug), {
    method: "PATCH",
    body: JSON.stringify({ order }),
  });
  await assertOk(res, "Reorder failed");
}

export type CreatePageInput = {
  slug: string;
  title: string;
  menuLabel: string;
  cloneFrom?: string;
  enabled: boolean;
  showInNav: boolean;
  parentSlug: string | null;
  isSection: boolean;
  isHomeSection?: boolean;
  template?: string;
};

export async function createPage(
  siteSlug: string,
  input: CreatePageInput
): Promise<{ editPath?: string | null }> {
  const res = await apiFetch(withSite("/api/pages", siteSlug), {
    method: "POST",
    body: JSON.stringify(input),
  });
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: { editPath?: string | null };
  };
  if (!json.success) throw new Error(json.message || "Create failed");
  return json.data;
}

export async function deletePage(siteSlug: string, slug: string): Promise<void> {
  const res = await apiFetch(withSite(`/api/pages/${slug}`, siteSlug), {
    method: "DELETE",
  });
  await assertOk(res, "Delete failed");
}

export type SiteItem = {
  slug: string;
  name: string;
  createdAt: string;
  pageCount: number;
  homePath: string;
  pagesAdminPath: string;
  theme?: {
    primary: string;
    accent: string;
    font: string;
  };
};

export async function fetchSites(): Promise<SiteItem[]> {
  const res = await apiFetch("/api/sites");
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: SiteItem[];
  };
  if (!json.success) throw new Error(json.message || "Load failed");
  return json.data;
}

export async function createSite(input: {
  slug: string;
  name: string;
  templateSlug?: string;
}): Promise<SiteItem> {
  const res = await apiFetch("/api/sites", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: SiteItem;
  };
  if (!json.success) throw new Error(json.message || "Create failed");
  return json.data;
}

export async function updateSite(
  slug: string,
  patch: {
    name?: string;
    themePrimary?: string;
    themeAccent?: string;
    themeFont?: string;
  }
): Promise<SiteItem> {
  const res = await apiFetch(`/api/sites/${slug}`, {
    method: "PATCH",
    body: JSON.stringify(patch),
  });
  const json = (await res.json()) as {
    success: boolean;
    message?: string;
    data: SiteItem;
  };
  if (!json.success) throw new Error(json.message || "Update failed");
  return json.data;
}

export async function deleteSite(slug: string): Promise<void> {
  const res = await apiFetch(`/api/sites/${slug}`, { method: "DELETE" });
  await assertOk(res, "Delete failed");
}
