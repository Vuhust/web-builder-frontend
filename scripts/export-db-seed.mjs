/**
 * Export MongoDB → data/seed.json for empty-DB bootstrap.
 * Usage:
 *   MONGODB_URI='mongodb+srv://...' node scripts/export-db-seed.mjs
 */
import { MongoClient } from "mongodb";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const outFile = path.join(root, "data", "seed.json");
const uri = process.env.MONGODB_URI || process.env.MONGO_URI || "";

if (!uri) {
  console.error("Set MONGODB_URI");
  process.exit(1);
}

function dbNameFromUri(u) {
  if (process.env.MONGODB_DB) return process.env.MONGODB_DB;
  try {
    const name = new URL(u).pathname.replace(/^\//, "").split("?")[0];
    if (name) return name;
  } catch {}
  return "site-builder";
}

const client = new MongoClient(uri);
await client.connect();
const db = client.db(dbNameFromUri(uri));

const siteDocs = await db.collection("sites").find({}).sort({ createdAt: 1 }).toArray();
const sites = siteDocs.map((s) => ({
  slug: s.slug,
  name: s.name || "",
  created_at: s.createdAt || "",
}));

const pageDocs = await db
  .collection("pages")
  .find({})
  .sort({ siteSlug: 1, sortOrder: 1, slug: 1 })
  .toArray();
const pages = pageDocs.map((p) => ({
  site_slug: p.siteSlug,
  slug: p.slug,
  title: p.title || "",
  menu_label: p.menuLabel || "",
  enabled: p.enabled ? 1 : 0,
  show_in_nav: p.showInNav === false ? 0 : 1,
  sort_order: Number(p.sortOrder || 0),
  parent_slug: p.parentSlug || null,
  is_section: p.isSection ? 1 : 0,
  is_home: p.isHome ? 1 : 0,
  data: typeof p.data === "string" ? p.data : JSON.stringify(p.data || {}),
  updated_at: p.updatedAt || "",
}));

const orderDocs = await db
  .collection("orders")
  .find({})
  .sort({ createdAt: 1 })
  .toArray();
const orders = orderDocs.map((o) => ({
  id: o.id,
  full_name: o.fullName || "",
  phone: o.phone || "",
  province_code: o.provinceCode || "",
  province_name: o.provinceName || "",
  ward_code: o.wardCode || "",
  ward_name: o.wardName || "",
  street: o.street || "",
  note: o.note || "",
  lat: o.lat ?? null,
  lng: o.lng ?? null,
  payment_method: o.paymentMethod || "cod",
  status: o.status || "pending",
  created_at: o.createdAt || "",
}));

const seed = {
  version: 1,
  exportedAt: new Date().toISOString(),
  sites,
  pages,
  orders,
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(seed, null, 2), "utf8");
console.log(
  `Wrote ${outFile} (${sites.length} sites, ${pages.length} pages, ${orders.length} orders)`
);
await client.close();
