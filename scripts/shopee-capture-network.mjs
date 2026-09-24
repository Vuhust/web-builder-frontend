#!/usr/bin/env node
/** Capture Shopee buyer APIs via Chrome CDP (port 9222). */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const cdpUrl = process.env.SHOPEE_CDP || "http://127.0.0.1:9222";
const username = (process.argv[2] || "kiliggifts").trim().toLowerCase();
const shopIdArg = Number(process.argv[3] || 1417996021);
const outFile = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../backend/src/main/resources/shopee/buyer-api-catalog.json"
);

function classify(url) {
  if (url.includes("/get_shop_detail")) return "shop_detail";
  if (url.includes("/shop/search_items")) return "shop_search_items";
  if (url.includes("/shop/rcmd_items")) return "shop_rcmd_items";
  if (url.includes("/recommend/recommend")) return "recommend";
  if (url.includes("/pdp/get_pc")) return "product_detail_pc";
  if (url.includes("/item/get")) return "product_detail_item";
  if (url.includes("/get_categories")) return "shop_categories";
  if (url.includes("/search/search_items")) return "search_items";
  return "other_api";
}

function usefulFields(kind, json) {
  if (!json || json.error !== 0) return { error: json?.error, ok: false };
  if (kind === "shop_detail") {
    const d = json.data || {};
    return { ok: true, shopid: d.shopid, name: d.name, item_count: d.item_count };
  }
  if (["shop_search_items", "search_items", "shop_rcmd_items", "recommend"].includes(kind)) {
    const items = json.items || json.data?.sections?.[0]?.data?.item || [];
    const list = Array.isArray(items) ? items : [items];
    const first = list[0]?.item_basic || list[0];
    return {
      ok: true,
      count: list.length,
      sample: first
        ? { itemid: first.itemid, name: first.name?.slice(0, 80), price_raw: first.price, stock: first.stock, image: first.image }
        : null,
    };
  }
  if (kind === "product_detail_pc" || kind === "product_detail_item") {
    const item = json.data?.item || {};
    const models = item.models || [];
    return {
      ok: true,
      item_id: item.item_id || item.itemid,
      title: (item.title || item.name || "").slice(0, 80),
      price_raw: item.price,
      stock: item.stock,
      images: (item.images || []).slice(0, 3),
      variant_count: models.length,
    };
  }
  return { ok: true };
}

async function main() {
  fs.mkdirSync(path.dirname(outFile), { recursive: true });
  const captured = new Map();
  const browser = await chromium.connectOverCDP(cdpUrl);
  const ctx = browser.contexts()[0] || (await browser.newContext());
  const page = ctx.pages()[0] || (await ctx.newPage());
  let firstItemId = null;

  page.on("response", async (response) => {
    const url = response.url();
    if (!url.includes("shopee.vn/api/")) return;
    try {
      const json = await response.json();
      const kind = classify(url);
      const summary = usefulFields(kind, json);
      const key = kind + "|" + url.split("?")[0];
      captured.set(key, {
        kind,
        method: response.request().method(),
        url_template: url.split("?")[0],
        example_url: url,
        status: response.status(),
        summary,
      });
      if (summary.ok && summary.sample?.itemid) firstItemId = summary.sample.itemid;
      if (summary.ok && summary.item_id) firstItemId = summary.item_id;
    } catch {}
  });

  await page.goto(`https://shopee.vn/${username}#product_list`, { waitUntil: "domcontentloaded", timeout: 120000 });
  await page.waitForTimeout(8000);
  for (let i = 0; i < 5; i++) {
    await page.mouse.wheel(0, 1400);
    await page.waitForTimeout(1200);
  }

  if (!firstItemId) {
    const href = await page.$eval('a[href*="/product/"]', (a) => a.getAttribute("href")).catch(() => null);
    const m = (href || "").match(/\/(\d+)(?:\?|$)/);
    if (m) firstItemId = Number(m[1]);
  }

  if (firstItemId) {
    await page.goto(`https://shopee.vn/product/${shopIdArg}/${firstItemId}`, { waitUntil: "domcontentloaded", timeout: 120000 });
    await page.waitForTimeout(6000);
  }

  const catalog = {
    captured_at: new Date().toISOString(),
    cdp: cdpUrl,
    shop_username: username,
    shop_id: shopIdArg,
    browser_blocked: page.url().includes("/verify/traffic/error"),
    final_url: page.url(),
    first_item_id: firstItemId,
    endpoints: [...captured.values()].sort((a, b) => a.kind.localeCompare(b.kind)),
  };
  fs.writeFileSync(outFile, JSON.stringify(catalog, null, 2));
  console.log(JSON.stringify({ ok: true, outFile, blocked: catalog.browser_blocked, endpoints: catalog.endpoints.length, firstItemId }, null, 2));
}

main().catch((e) => {
  console.error(JSON.stringify({ ok: false, error: e.message }));
  process.exit(1);
});
