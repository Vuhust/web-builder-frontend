"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, Link2, Loader2, Unlink } from "lucide-react";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import {
  disconnectShopee,
  disconnectTikTok,
  fetchImportJob,
  fetchShopeeConnection,
  fetchTikTokConnection,
  getShopeeOAuthUrl,
  getTikTokOAuthUrl,
  startShopeeBuyerSync,
  startShopeeSync,
  startTikTokSync,
  testShopeeBuyerCookies,
  type ImportJob,
  type ShopeeConnection,
  type TikTokConnection,
} from "@/features/products/api";

export default function ShopeeImportPage() {
  const params = useParams();
  const siteSlug = String(params.slug || "");
  const [connection, setConnection] = useState<ShopeeConnection | null | undefined>(undefined);
  const [tiktokConnection, setTiktokConnection] = useState<TikTokConnection | null | undefined>(
    undefined
  );
  const [buyerCookies, setBuyerCookies] = useState("");
  const [shopUsername, setShopUsername] = useState("kiliggifts");
  const [buyerTest, setBuyerTest] = useState<{
    shopId: number;
    shopName: string;
    shopUsername: string;
    apiOk: boolean;
    apiError: number;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [job, setJob] = useState<ImportJob | null>(null);

  const loadConnection = useCallback(async () => {
    try {
      const conn = await fetchShopeeConnection(siteSlug);
      setConnection(conn);
    } catch {
      setConnection(null);
    }
  }, [siteSlug]);

  const loadTikTokConnection = useCallback(async () => {
    try {
      const conn = await fetchTikTokConnection(siteSlug);
      setTiktokConnection(conn);
    } catch {
      setTiktokConnection(null);
    }
  }, [siteSlug]);

  useEffect(() => {
    void loadConnection();
    void loadTikTokConnection();
  }, [loadConnection, loadTikTokConnection]);

  useEffect(() => {
    if (!job?.id) return;
    if (job.status === "COMPLETED" || job.status === "FAILED") return;
    const timer = window.setInterval(() => {
      void fetchImportJob(job.id)
        .then(setJob)
        .catch(() => undefined);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [job?.id, job?.status]);

  const connectShopee = async () => {
    setBusy(true);
    setError("");
    try {
      const { url } = await getShopeeOAuthUrl(siteSlug);
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Connect failed");
      setBusy(false);
    }
  };

  const syncProducts = async () => {
    setBusy(true);
    setError("");
    try {
      const next = await startShopeeSync(siteSlug);
      setJob(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sync failed");
    } finally {
      setBusy(false);
    }
  };

  const testBuyerCookiesHandler = async () => {
    setBusy(true);
    setError("");
    setBuyerTest(null);
    try {
      const result = await testShopeeBuyerCookies({
        buyerCookies: buyerCookies.trim() || undefined,
        shopUsername: shopUsername.trim() || undefined,
      });
      setBuyerTest(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Cookie test failed");
    } finally {
      setBusy(false);
    }
  };

  const syncViaBuyerCookies = async () => {
    setBusy(true);
    setError("");
    try {
      const next = await startShopeeBuyerSync({
        siteSlug,
        buyerCookies: buyerCookies.trim() || undefined,
        shopUsername: shopUsername.trim() || undefined,
      });
      setJob(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Buyer sync failed");
    } finally {
      setBusy(false);
    }
  };

  const disconnect = async () => {
    setBusy(true);
    setError("");
    try {
      await disconnectShopee(siteSlug);
      setConnection(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Disconnect failed");
    } finally {
      setBusy(false);
    }
  };

  const connectTikTok = async () => {
    setBusy(true);
    setError("");
    try {
      const { url } = await getTikTokOAuthUrl(siteSlug);
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : "TikTok connect failed");
      setBusy(false);
    }
  };

  const syncTikTokProducts = async () => {
    setBusy(true);
    setError("");
    try {
      const next = await startTikTokSync(siteSlug);
      setJob(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "TikTok sync failed");
    } finally {
      setBusy(false);
    }
  };

  const disconnectTikTokHandler = async () => {
    setBusy(true);
    setError("");
    try {
      await disconnectTikTok(siteSlug);
      setTiktokConnection(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "TikTok disconnect failed");
    } finally {
      setBusy(false);
    }
  };

  const linked = connection != null;
  const tiktokLinked = tiktokConnection != null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center gap-2">
        <Link href="/admin/sites" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <span className="text-sm text-slate-500">Shopee import · /w/{siteSlug}</span>
      </div>

      <h1 className="text-3xl font-bold text-slate-900">Kết nối & đồng bộ sản phẩm</h1>
      <p className="mt-2 text-slate-500">
        TikTok Shop (OAuth) hoặc Shopee — cookie người mua / Open Platform.
      </p>

      <section className="mt-8 rounded-2xl border border-slate-900/10 bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-white shadow-sm">
        <h2 className="font-semibold">TikTok Shop (OAuth)</h2>
        <p className="mt-2 text-sm text-slate-300">
          Kết nối shop qua Partner Center — cần{" "}
          <code className="rounded bg-white/10 px-1">TIKTOK_APP_KEY</code>,{" "}
          <code className="rounded bg-white/10 px-1">TIKTOK_APP_SECRET</code>,{" "}
          <code className="rounded bg-white/10 px-1">TIKTOK_SERVICE_ID</code> trong backend/.env.
        </p>
        {tiktokConnection === undefined ? (
          <p className="mt-2 text-sm text-slate-400">Đang kiểm tra…</p>
        ) : tiktokLinked ? (
          <div className="mt-3 space-y-1 text-sm">
            <p>
              <span className="font-medium">{tiktokConnection.shopName || "TikTok shop"}</span>
              {tiktokConnection.shopRegion ? ` · ${tiktokConnection.shopRegion}` : ""}
            </p>
            <p className="text-xs text-slate-400">
              Token hết hạn:{" "}
              {new Date(tiktokConnection.accessTokenExpiresAt).toLocaleString("vi-VN")}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-amber-300">Chưa kết nối TikTok Shop.</p>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          {!tiktokLinked ? (
            <Button onClick={() => void connectTikTok()} disabled={busy} className="inline-flex gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              Kết nối TikTok
            </Button>
          ) : (
            <>
              <Button
                onClick={() => void syncTikTokProducts()}
                disabled={busy}
                className="inline-flex gap-2"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Đồng bộ TikTok
              </Button>
              <Button
                variant="secondary"
                onClick={() => void disconnectTikTokHandler()}
                disabled={busy}
                className="inline-flex gap-2"
              >
                <Unlink className="h-4 w-4" />
                Ngắt TikTok
              </Button>
            </>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Đồng bộ qua cookie người mua</h2>
        <p className="mt-2 text-sm text-slate-600">
          Đăng nhập{" "}
          <a href="https://shopee.vn" className="text-blue-600 underline" target="_blank" rel="noreferrer">
            shopee.vn
          </a>
          , F12 → Network → mở trang shop → copy header <strong>Cookie</strong> từ request tới{" "}
          <code>shopee.vn/api/...</code>.
        </p>
        <label className="mt-3 block text-sm font-medium text-slate-700">Shop username</label>
        <Input
          className="mt-1"
          value={shopUsername}
          onChange={(e) => setShopUsername(e.target.value)}
          placeholder="kiliggifts"
        />
        <textarea
          className="mt-3 w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-700 shadow-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
          rows={4}
          placeholder="SPC_EC=...; SPC_SI=...; SPC_F=...; ..."
          value={buyerCookies}
          onChange={(e) => setBuyerCookies(e.target.value)}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => void testBuyerCookiesHandler()} disabled={busy}>
            Kiểm tra cookie
          </Button>
          <Button onClick={() => void syncViaBuyerCookies()} disabled={busy} className="inline-flex gap-2">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            Đồng bộ (cookie người mua)
          </Button>
        </div>
        {buyerTest ? (
          <p className="mt-3 text-sm text-emerald-800">
            Shop: {buyerTest.shopName} (@{buyerTest.shopUsername}, id {buyerTest.shopId}) · API list SP:{" "}
            {buyerTest.apiOk ? "OK" : `lỗi ${buyerTest.apiError}`}
          </p>
        ) : null}
        <p className="mt-2 text-xs text-slate-500">
          Hoặc set <code className="rounded bg-white px-1">SHOPEE_BUYER_COOKIES</code> +{" "}
          <code className="rounded bg-white px-1">SHOPEE_SHOP_USERNAME</code> trong backend/.env.
        </p>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="font-semibold text-slate-900">Shopee Open Platform (OAuth)</h2>
        {connection === undefined ? (
          <p className="mt-2 text-sm text-slate-500">Đang kiểm tra…</p>
        ) : linked ? (
          <div className="mt-3 space-y-1 text-sm text-slate-700">
            <p>
              <span className="font-medium">{connection.shopName || "Shopee shop"}</span> · shop_id{" "}
              {connection.shopId}
            </p>
            <p className="text-xs text-slate-500">
              Token hết hạn: {new Date(connection.accessTokenExpiresAt).toLocaleString("vi-VN")}
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-amber-700">Chưa kết nối Shopee.</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          {!linked ? (
            <Button onClick={() => void connectShopee()} disabled={busy} className="inline-flex gap-2">
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2 className="h-4 w-4" />}
              Kết nối Shopee
            </Button>
          ) : (
            <>
              <Button onClick={() => void syncProducts()} disabled={busy} className="inline-flex gap-2">
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
                Đồng bộ sản phẩm
              </Button>
              <Button
                variant="secondary"
                onClick={() => void disconnect()}
                disabled={busy}
                className="inline-flex gap-2"
              >
                <Unlink className="h-4 w-4" />
                Ngắt kết nối
              </Button>
            </>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-700">
        <h2 className="font-semibold text-slate-900">Cấu hình local (dev)</h2>
        <pre className="mt-2 overflow-x-auto rounded-lg bg-white p-3 text-xs ring-1 ring-slate-200">
{`# TikTok Shop
TIKTOK_APP_KEY=...
TIKTOK_APP_SECRET=...
TIKTOK_SERVICE_ID=...
TIKTOK_REDIRECT_URI=http://localhost:3000/admin/sites/${siteSlug}/tiktok/callback

# Shopee
SHOPEE_BUYER_COOKIES=SPC_EC=...; SPC_SI=...; ...
SHOPEE_SHOP_USERNAME=kiliggifts
SHOPEE_PARTNER_ID=...
SHOPEE_PARTNER_KEY=...
SHOPEE_REDIRECT_URI=http://localhost:3000/admin/sites/${siteSlug}/shopee/callback`}
        </pre>
      </section>

      {error ? <p className="mt-4 text-sm text-red-500">{error}</p> : null}

      {job ? (
        <section className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">Tiến độ đồng bộ</h2>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-medium text-slate-600 ring-1 ring-slate-200">
              {job.status}
            </span>
          </div>
          <p className="mt-2 text-sm text-slate-600">{job.message}</p>
          {job.logText ? (
            <pre className="mt-4 max-h-64 overflow-auto rounded-lg bg-white p-3 text-xs text-slate-700 ring-1 ring-slate-200">
              {job.logText}
            </pre>
          ) : null}
          {job.status === "COMPLETED" ? (
            <Link href={`/w/${siteSlug}/products`} className="mt-4 inline-block text-sm text-blue-600">
              Xem sản phẩm →
            </Link>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}
