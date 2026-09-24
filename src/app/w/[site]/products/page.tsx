"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Loading } from "@/components/common/Loading";
import { fetchProducts, formatVnd } from "@/features/products/api";

export default function SiteProductsPage() {
  const params = useParams();
  const siteSlug = String(params.site || "");

  const { data, isLoading, error } = useQuery({
    queryKey: ["products", siteSlug],
    queryFn: () => fetchProducts(siteSlug),
  });

  if (isLoading) return <Loading className="py-24" text="Đang tải sản phẩm…" />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8" id="product_list">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Sản phẩm</h1>
        <p className="mt-2 text-slate-500">Danh mục từ Shopee import</p>
      </div>

      {error ? (
        <p className="text-sm text-red-500">
          {error instanceof Error ? error.message : "Không tải được sản phẩm"}
        </p>
      ) : null}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {(data || []).map((p) => (
          <Link
            key={p.slug}
            href={`/w/${siteSlug}/products/${p.slug}`}
            className="group overflow-hidden rounded-2xl bg-white ring-1 ring-slate-100 transition hover:shadow-md"
          >
            <div className="aspect-square bg-slate-100">
              {p.thumbnailUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={p.thumbnailUrl}
                  alt={p.name}
                  className="h-full w-full object-cover transition group-hover:scale-[1.02]"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  Chưa có ảnh
                </div>
              )}
            </div>
            <div className="p-4">
              <h2 className="line-clamp-2 font-semibold text-slate-900">{p.name}</h2>
              <p className="mt-2 text-lg font-bold text-[var(--site-primary,#ec4899)]">
                {formatVnd(p.priceMinor)}
              </p>
              <p className="mt-1 text-xs text-slate-400">Còn {p.stock}</p>
            </div>
          </Link>
        ))}
      </div>

      {!data?.length && !error ? (
        <p className="py-12 text-center text-sm text-slate-500">Chưa có sản phẩm nào.</p>
      ) : null}
    </div>
  );
}
