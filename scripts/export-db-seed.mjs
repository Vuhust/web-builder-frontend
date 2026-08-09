/**
 * Export local SQLite → data/seed.json for fresh server/Turso init.
 * Usage: node scripts/export-db-seed.mjs
 */
import { createClient } from "@libsql/client";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dbFile = path.join(root, "data", "site-builder.sqlite");
const outFile = path.join(root, "data", "seed.json");

if (!fs.existsSync(dbFile)) {
  console.error("Missing local DB:", dbFile);
  process.exit(1);
}

const client = createClient({ url: `file:${dbFile}` });

function rowsToObjects(rs) {
  return rs.rows.map((row) => {
    const o = {};
    for (const col of rs.columns) o[col] = row[col];
    return o;
  });
}

const sites = rowsToObjects(
  await client.execute(
    `SELECT slug, name, created_at FROM sites ORDER BY created_at ASC`
  )
);
const pages = rowsToObjects(
  await client.execute(
    `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order,
            parent_slug, is_section, is_home, data, updated_at
     FROM pages
     ORDER BY site_slug ASC, sort_order ASC, slug ASC`
  )
);
const orders = rowsToObjects(
  await client.execute(`SELECT * FROM orders ORDER BY created_at ASC`)
);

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
client.close();
