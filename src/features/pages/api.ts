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
  const res = await fetch(withSite("/api/pages", siteSlug));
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
  const res = await fetch(withSite(`/api/pages/${slug}`, siteSlug), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  await assertOk(res, "Update failed");
}

export async function reorderPages(
  siteSlug: string,
  order: string[]
): Promise<void> {
  const res = await fetch(withSite("/api/pages", siteSlug), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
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
  template?: string;
};

export async function createPage(
  siteSlug: string,
  input: CreatePageInput
): Promise<{ editPath?: string | null }> {
  const res = await fetch(withSite("/api/pages", siteSlug), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  const res = await fetch(withSite(`/api/pages/${slug}`, siteSlug), {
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
};

export async function fetchSites(): Promise<SiteItem[]> {
  const res = await fetch("/api/sites");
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
}): Promise<SiteItem> {
  const res = await fetch("/api/sites", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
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
  name: string
): Promise<SiteItem> {
  const res = await fetch(`/api/sites/${slug}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name }),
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
  const res = await fetch(`/api/sites/${slug}`, { method: "DELETE" });
  await assertOk(res, "Delete failed");
}
