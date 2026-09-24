"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { completeShopeeOAuth } from "@/features/products/api";

export default function ShopeeOAuthCallbackPage() {
  const params = useParams();
  const search = useSearchParams();
  const router = useRouter();
  const siteSlug = String(params.slug || "");
  const [error, setError] = useState("");

  useEffect(() => {
    const code = search.get("code");
    const shopId = Number(search.get("shop_id") || search.get("shopId") || 0);
    const state = search.get("state") || "";

    if (!code || !shopId) {
      setError("Shopee không trả code/shop_id. Thử kết nối lại.");
      return;
    }

    void completeShopeeOAuth({ siteSlug, code, shopId, state })
      .then(() => router.replace(`/admin/sites/${siteSlug}/import`))
      .catch((err) => setError(err instanceof Error ? err.message : "OAuth failed"));
  }, [search, siteSlug, router]);

  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      {error ? (
        <>
          <p className="text-red-500">{error}</p>
          <Link href={`/admin/sites/${siteSlug}/import`} className="mt-4 inline-block text-blue-600">
            ← Quay lại import
          </Link>
        </>
      ) : (
        <p className="inline-flex items-center gap-2 text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin" />
          Đang kết nối Shopee…
        </p>
      )}
    </div>
  );
}
