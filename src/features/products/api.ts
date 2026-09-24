import { apiFetch } from "@/lib/apiBase";

export type ProductListItem = {
  slug: string;
  name: string;
  priceMinor: number;
  currency: string;
  stock: number;
  thumbnailUrl: string;
  shopeeUrl: string;
  status: string;
};

export type ProductVariant = {
  id: string;
  name: string;
  sku: string;
  priceMinor: number;
  stock: number;
  sortOrder: number;
};

export type ProductDetail = {
  slug: string;
  name: string;
  description: string;
  priceMinor: number;
  currency: string;
  stock: number;
  images: { url: string; sortOrder: number }[];
  variants: ProductVariant[];
  shopeeUrl: string;
  shopeeItemId: number | null;
  updatedAt: string;
};

export type ImportJob = {
  id: string;
  sourceType: string;
  sourceUrl: string;
  status: string;
  totalItems: number;
  processedItems: number;
  importedItems: number;
  failedItems: number;
  message: string;
  logText: string;
  createdAt: string;
  updatedAt: string;
};

export type ShopeeConnection = {
  shopId: number;
  shopName: string;
  accessTokenExpiresAt: string;
  updatedAt: string;
};

export type TikTokConnection = {
  shopId: string;
  shopCipher: string;
  shopName: string;
  shopRegion: string;
  accessTokenExpiresAt: string;
  updatedAt: string;
};

export function formatVnd(priceMinor: number) {
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(priceMinor);
}

export async function fetchProducts(siteSlug: string): Promise<ProductListItem[]> {
  const res = await apiFetch(`/api/sites/${encodeURIComponent(siteSlug)}/products`);
  const json = (await res.json()) as { success: boolean; data: ProductListItem[]; message?: string };
  if (!json.success) throw new Error(json.message || "Load products failed");
  return json.data;
}

export async function fetchProduct(siteSlug: string, productSlug: string): Promise<ProductDetail> {
  const res = await apiFetch(
    `/api/sites/${encodeURIComponent(siteSlug)}/products/${encodeURIComponent(productSlug)}`
  );
  if (res.status === 404) throw new Error("Sản phẩm không tồn tại");
  const json = (await res.json()) as { success: boolean; data: ProductDetail; message?: string };
  if (!json.success) throw new Error(json.message || "Load product failed");
  return json.data;
}

export async function getShopeeOAuthUrl(siteSlug: string): Promise<{ url: string; state: string }> {
  const res = await apiFetch(`/api/shopee/oauth/url?siteSlug=${encodeURIComponent(siteSlug)}`);
  const json = (await res.json()) as {
    success: boolean;
    data: { url: string; state: string };
    message?: string;
  };
  if (!json.success) throw new Error(json.message || "OAuth URL failed");
  return json.data;
}

export async function completeShopeeOAuth(input: {
  siteSlug: string;
  code: string;
  shopId: number;
  state: string;
}): Promise<ShopeeConnection> {
  const res = await apiFetch("/api/shopee/oauth/complete", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const json = (await res.json()) as { success: boolean; data: ShopeeConnection; message?: string };
  if (!json.success) throw new Error(json.message || "OAuth complete failed");
  return json.data;
}

export async function fetchShopeeConnection(siteSlug: string): Promise<ShopeeConnection | null> {
  const res = await apiFetch(`/api/shopee/connection?siteSlug=${encodeURIComponent(siteSlug)}`);
  const json = (await res.json()) as { success: boolean; data: ShopeeConnection | null; message?: string };
  if (!json.success) throw new Error(json.message || "Load connection failed");
  return json.data;
}

export async function disconnectShopee(siteSlug: string): Promise<void> {
  const res = await apiFetch(`/api/shopee/connection?siteSlug=${encodeURIComponent(siteSlug)}`, {
    method: "DELETE",
  });
  const json = (await res.json()) as { success: boolean; message?: string };
  if (!json.success) throw new Error(json.message || "Disconnect failed");
}

export async function startShopeeSync(siteSlug: string): Promise<ImportJob> {
  const res = await apiFetch("/api/import/shopee-sync", {
    method: "POST",
    body: JSON.stringify({ siteSlug }),
  });
  const json = (await res.json()) as { success: boolean; data: ImportJob; message?: string };
  if (!json.success) throw new Error(json.message || "Sync failed");
  return json.data;
}

export async function testShopeeBuyerCookies(input?: {
  buyerCookies?: string;
  shopUsername?: string;
}): Promise<{ shopId: number; shopName: string; shopUsername: string; apiOk: boolean; apiError: number }> {
  const res = await apiFetch("/api/import/shopee-buyer-test", {
    method: "POST",
    body: JSON.stringify(input || {}),
  });
  const json = (await res.json()) as {
    success: boolean;
    data: { shopId: number; shopName: string; shopUsername: string; apiOk: boolean; apiError: number };
    message?: string;
  };
  if (!json.success) throw new Error(json.message || "Cookie test failed");
  return json.data;
}

export async function startShopeeBuyerSync(input: {
  siteSlug: string;
  buyerCookies?: string;
  shopUsername?: string;
}): Promise<ImportJob> {
  const res = await apiFetch("/api/import/shopee-buyer-sync", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const json = (await res.json()) as { success: boolean; data: ImportJob; message?: string };
  if (!json.success) throw new Error(json.message || "Buyer sync failed");
  return json.data;
}

export async function testShopeeSellerCookies(
  sellerCookies?: string
): Promise<{ shopId: number; shopName: string; hasSpcCds: boolean }> {
  const res = await apiFetch("/api/import/shopee-seller-test", {
    method: "POST",
    body: JSON.stringify({ sellerCookies: sellerCookies || undefined }),
  });
  const json = (await res.json()) as {
    success: boolean;
    data: { shopId: number; shopName: string; hasSpcCds: boolean };
    message?: string;
  };
  if (!json.success) throw new Error(json.message || "Cookie test failed");
  return json.data;
}

export async function startShopeeSellerSync(input: {
  siteSlug: string;
  sellerCookies?: string;
}): Promise<ImportJob> {
  const res = await apiFetch("/api/import/shopee-seller-sync", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const json = (await res.json()) as { success: boolean; data: ImportJob; message?: string };
  if (!json.success) throw new Error(json.message || "Seller sync failed");
  return json.data;
}

export async function fetchImportJob(jobId: string): Promise<ImportJob> {
  const res = await apiFetch(`/api/import/jobs/${encodeURIComponent(jobId)}`);
  const json = (await res.json()) as { success: boolean; data: ImportJob; message?: string };
  if (!json.success) throw new Error(json.message || "Load job failed");
  return json.data;
}

export async function getTikTokOAuthUrl(siteSlug: string): Promise<{ url: string; state: string }> {
  const res = await apiFetch(`/api/tiktok/oauth/url?siteSlug=${encodeURIComponent(siteSlug)}`);
  const json = (await res.json()) as {
    success: boolean;
    data: { url: string; state: string };
    message?: string;
  };
  if (!json.success) throw new Error(json.message || "TikTok OAuth URL failed");
  return json.data;
}

export async function completeTikTokOAuth(input: {
  siteSlug: string;
  code: string;
  state: string;
}): Promise<TikTokConnection> {
  const res = await apiFetch("/api/tiktok/oauth/complete", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const json = (await res.json()) as { success: boolean; data: TikTokConnection; message?: string };
  if (!json.success) throw new Error(json.message || "TikTok OAuth complete failed");
  return json.data;
}

export async function fetchTikTokConnection(siteSlug: string): Promise<TikTokConnection | null> {
  const res = await apiFetch(`/api/tiktok/connection?siteSlug=${encodeURIComponent(siteSlug)}`);
  const json = (await res.json()) as { success: boolean; data: TikTokConnection | null; message?: string };
  if (!json.success) throw new Error(json.message || "Load TikTok connection failed");
  return json.data;
}

export async function disconnectTikTok(siteSlug: string): Promise<void> {
  const res = await apiFetch(`/api/tiktok/connection?siteSlug=${encodeURIComponent(siteSlug)}`, {
    method: "DELETE",
  });
  const json = (await res.json()) as { success: boolean; message?: string };
  if (!json.success) throw new Error(json.message || "TikTok disconnect failed");
}

export async function startTikTokSync(siteSlug: string): Promise<ImportJob> {
  const res = await apiFetch("/api/import/tiktok-sync", {
    method: "POST",
    body: JSON.stringify({ siteSlug }),
  });
  const json = (await res.json()) as { success: boolean; data: ImportJob; message?: string };
  if (!json.success) throw new Error(json.message || "TikTok sync failed");
  return json.data;
}
