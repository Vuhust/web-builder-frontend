"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Loading } from "@/components/common/Loading";
import { Button } from "@/components/common/Button";
import { fetchProduct, formatVnd } from "@/features/products/api";

export default function ProductDetailPage() {
  const params = useParams();
  const siteSlug = String(params.site || "");
  const productSlug = String(params.productSlug || "");
  const [qty, setQty] = useState(1);
  const [variantId, setVariantId] = useState<string>("");

  const { data, isLoading, error } = useQuery({
    queryKey: ["product", siteSlug, productSlug],
    queryFn: () => fetchProduct(siteSlug, productSlug),
  });

  if (isLoading) return <Loading className="py-24" text="Đang tải…" />;
  if (error || !data) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <p className="text-red-500">{error instanceof Error ? error.message : "Lỗi"}</p>
        <Link href={`/w/${siteSlug}/products`} className="mt-4 inline-block text-blue-600">
          ← Danh sách
        </Link>
      </div>
    );
  }

  const selectedVariant =
    data.variants.find((v) => v.id === variantId) || data.variants[0] || null;
  const price = selectedVariant?.priceMinor ?? data.priceMinor;
  const stock = selectedVariant?.stock ?? data.stock;
  const hero = data.images[0]?.url || "";

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link href={`/w/${siteSlug}/products`} className="text-sm text-slate-500 hover:text-slate-800">
        ← Sản phẩm
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-slate-100">
          {hero ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={hero} alt={data.name} className="aspect-square w-full object-cover" />
          ) : (
            <div className="flex aspect-square items-center justify-center text-slate-400">
              Chưa có ảnh
            </div>
          )}
          {data.images.length > 1 ? (
            <div className="grid grid-cols-4 gap-2 p-3">
              {data.images.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.url}
                  src={img.url}
                  alt=""
                  className="aspect-square rounded-lg object-cover ring-1 ring-slate-200"
                />
              ))}
            </div>
          ) : null}
        </div>

        <div>
          <h1 className="text-3xl font-bold text-slate-900">{data.name}</h1>
          <p className="mt-4 text-2xl font-bold text-[var(--site-primary,#ec4899)]">
            {formatVnd(price)}
          </p>
          <p className="mt-2 text-sm text-slate-500">Còn {stock} sản phẩm</p>

          {data.variants.length ? (
            <div className="mt-6">
              <p className="text-sm font-medium text-slate-700">Phân loại</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {data.variants.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantId(v.id)}
                    className={`rounded-full px-3 py-1.5 text-sm ring-1 ${
                      (variantId || data.variants[0]?.id) === v.id
                        ? "bg-[var(--site-primary,#ec4899)] text-white ring-transparent"
                        : "bg-white text-slate-700 ring-slate-200"
                    }`}
                  >
                    {v.name}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="mt-6 flex items-center gap-3">
            <label className="text-sm text-slate-600">Số lượng</label>
            <input
              type="number"
              min={1}
              max={Math.max(1, stock)}
              value={qty}
              onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))}
              className="w-20 rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button disabled={stock <= 0}>Thêm vào giỏ (sắp có)</Button>
            {data.shopeeUrl ? (
              <a href={data.shopeeUrl} target="_blank" rel="noreferrer">
                <Button variant="outline">Mua trên Shopee</Button>
              </a>
            ) : null}
          </div>

          {data.description ? (
            <div className="prose prose-sm mt-10 max-w-none text-slate-600">
              <h2 className="text-lg font-semibold text-slate-900">Mô tả</h2>
              <p className="whitespace-pre-wrap">{data.description}</p>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
