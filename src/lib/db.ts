import { createClient, type Client, type InValue } from "@libsql/client";
import fs from "fs";
import path from "path";
import type { Data, ComponentData } from "@puckeditor/core";
import { generateId } from "@/lib/helpers";

export const DEFAULT_SITE_SLUG = "default";

const dataDir = path.join(process.cwd(), "data");
const localDbFile = path.join(dataDir, "site-builder.sqlite");

let client: Client | null = null;
let migrated = false;
let migratePromise: Promise<void> | null = null;

function databaseUrl(): string {
  if (process.env.TURSO_DATABASE_URL) return process.env.TURSO_DATABASE_URL;
  if (process.env.LIBSQL_URL) return process.env.LIBSQL_URL;
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
  // Absolute file URL for local LibSQL
  return `file:${localDbFile}`;
}

function getClient(): Client {
  if (!client) {
    const url = databaseUrl();
    const authToken =
      process.env.TURSO_AUTH_TOKEN || process.env.LIBSQL_AUTH_TOKEN;
    client = createClient({
      url,
      authToken: url.startsWith("file:") ? undefined : authToken,
    });
  }
  return client;
}

async function exec(sql: string, args: InValue[] = []) {
  return getClient().execute({ sql, args });
}

async function execMultiple(sql: string) {
  return getClient().executeMultiple(sql);
}

async function all<T extends Record<string, unknown>>(
  sql: string,
  args: InValue[] = []
): Promise<T[]> {
  const rs = await exec(sql, args);
  return rs.rows.map((row) => {
    const out: Record<string, unknown> = {};
    for (const col of rs.columns) {
      out[col] = row[col];
    }
    return out as T;
  });
}

async function get<T extends Record<string, unknown>>(
  sql: string,
  args: InValue[] = []
): Promise<T | undefined> {
  const rows = await all<T>(sql, args);
  return rows[0];
}

async function run(sql: string, args: InValue[] = []) {
  const rs = await exec(sql, args);
  return { changes: Number(rs.rowsAffected || 0) };
}

async function applySeedIfEmpty(): Promise<boolean> {
  const seedPath = path.join(process.cwd(), "data", "seed.json");
  if (!fs.existsSync(seedPath)) return false;

  let seed: {
    sites?: Array<{
      slug: string;
      name: string;
      created_at: string;
    }>;
    pages?: Array<{
      site_slug: string;
      slug: string;
      title: string;
      menu_label: string;
      enabled: number;
      show_in_nav: number;
      sort_order: number;
      parent_slug: string | null;
      is_section: number;
      is_home: number;
      data: string;
      updated_at: string;
    }>;
    orders?: Array<Record<string, unknown>>;
  };
  try {
    seed = JSON.parse(fs.readFileSync(seedPath, "utf8"));
  } catch {
    return false;
  }

  const sites = seed.sites || [];
  const pages = seed.pages || [];
  if (!sites.length) return false;

  const stmts: { sql: string; args: InValue[] }[] = [];

  for (const s of sites) {
    stmts.push({
      sql: `INSERT OR IGNORE INTO sites (slug, name, created_at) VALUES (?, ?, ?)`,
      args: [s.slug, s.name, s.created_at],
    });
  }

  for (const p of pages) {
    stmts.push({
      sql: `INSERT OR IGNORE INTO pages (
        site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order,
        parent_slug, is_section, is_home, data, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        p.site_slug,
        p.slug,
        p.title,
        p.menu_label,
        Number(p.enabled) ? 1 : 0,
        Number(p.show_in_nav) ? 1 : 0,
        Number(p.sort_order) || 0,
        p.parent_slug,
        Number(p.is_section) ? 1 : 0,
        Number(p.is_home) ? 1 : 0,
        typeof p.data === "string" ? p.data : JSON.stringify(p.data),
        p.updated_at,
      ],
    });
  }

  for (const o of seed.orders || []) {
    stmts.push({
      sql: `INSERT OR IGNORE INTO orders (
        id, full_name, phone, province_code, province_name,
        ward_code, ward_name, street, note, lat, lng,
        payment_method, status, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        String(o.id ?? ""),
        String(o.full_name ?? ""),
        String(o.phone ?? ""),
        String(o.province_code ?? ""),
        String(o.province_name ?? ""),
        String(o.ward_code ?? ""),
        String(o.ward_name ?? ""),
        String(o.street ?? ""),
        String(o.note ?? ""),
        (o.lat as number | null) ?? null,
        (o.lng as number | null) ?? null,
        String(o.payment_method ?? "cod"),
        String(o.status ?? "pending"),
        String(o.created_at ?? new Date().toISOString()),
      ],
    });
  }

  // batch in chunks (Turso / LibSQL limits)
  const chunk = 40;
  for (let i = 0; i < stmts.length; i += chunk) {
    await getClient().batch(stmts.slice(i, i + chunk), "write");
  }
  return true;
}

async function migrateSchema() {
  await execMultiple(`
    CREATE TABLE IF NOT EXISTS pages (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      menu_label TEXT NOT NULL DEFAULT '',
      enabled INTEGER NOT NULL DEFAULT 1,
      show_in_nav INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      parent_slug TEXT,
      is_section INTEGER NOT NULL DEFAULT 0,
      is_home INTEGER NOT NULL DEFAULT 0,
      data TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS orders (
      id TEXT PRIMARY KEY,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      province_code TEXT NOT NULL DEFAULT '',
      province_name TEXT NOT NULL DEFAULT '',
      ward_code TEXT NOT NULL DEFAULT '',
      ward_name TEXT NOT NULL DEFAULT '',
      street TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      lat REAL,
      lng REAL,
      payment_method TEXT NOT NULL DEFAULT 'cod',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sites (
      slug TEXT PRIMARY KEY,
      name TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );
  `);

  const cols = await all<{ name: string }>(`PRAGMA table_info(pages)`);
  const names = new Set(cols.map((c) => String(c.name)));
  const addCol = async (name: string, ddl: string) => {
    if (!names.has(name)) await exec(ddl);
  };
  await addCol(
    "show_in_nav",
    "ALTER TABLE pages ADD COLUMN show_in_nav INTEGER NOT NULL DEFAULT 1"
  );
  await addCol(
    "sort_order",
    "ALTER TABLE pages ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0"
  );
  await addCol("parent_slug", "ALTER TABLE pages ADD COLUMN parent_slug TEXT");
  await addCol(
    "is_section",
    "ALTER TABLE pages ADD COLUMN is_section INTEGER NOT NULL DEFAULT 0"
  );
  await addCol(
    "is_home",
    "ALTER TABLE pages ADD COLUMN is_home INTEGER NOT NULL DEFAULT 0"
  );
  await addCol("site_slug", "ALTER TABLE pages ADD COLUMN site_slug TEXT");

  await run(
    `UPDATE pages SET site_slug = ? WHERE site_slug IS NULL OR site_slug = ''`,
    [DEFAULT_SITE_SLUG]
  );

  const info = await all<{ name: string; pk: number | bigint }>(
    `PRAGMA table_info(pages)`
  );
  const slugIsPk = info.some(
    (c) => String(c.name) === "slug" && Number(c.pk) === 1
  );
  const siteIsPk = info.some(
    (c) => String(c.name) === "site_slug" && Number(c.pk) === 1
  );
  if (slugIsPk && !siteIsPk) {
    await execMultiple(`
      CREATE TABLE pages_v2 (
        site_slug TEXT NOT NULL,
        slug TEXT NOT NULL,
        title TEXT NOT NULL DEFAULT '',
        menu_label TEXT NOT NULL DEFAULT '',
        enabled INTEGER NOT NULL DEFAULT 1,
        show_in_nav INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        parent_slug TEXT,
        is_section INTEGER NOT NULL DEFAULT 0,
        is_home INTEGER NOT NULL DEFAULT 0,
        data TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (site_slug, slug)
      );
      INSERT INTO pages_v2 (
        site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order,
        parent_slug, is_section, is_home, data, updated_at
      )
      SELECT
        COALESCE(NULLIF(site_slug, ''), '${DEFAULT_SITE_SLUG}'),
        slug, title, menu_label, enabled, show_in_nav, sort_order,
        parent_slug, is_section, is_home, data, updated_at
      FROM pages;
      DROP TABLE pages;
      ALTER TABLE pages_v2 RENAME TO pages;
    `);
  }

  const siteCount = await get<{ c: number | bigint }>(
    `SELECT COUNT(*) as c FROM sites`
  );
  if (Number(siteCount?.c || 0) === 0) {
    const seeded = await applySeedIfEmpty();
    if (!seeded) {
      const now = new Date().toISOString();
      await run(
        `INSERT INTO sites (slug, name, created_at) VALUES (?, ?, ?)`,
        [DEFAULT_SITE_SLUG, "Website mặc định", now]
      );
    }
  }
}

async function ready() {
  if (migrated) return getClient();
  if (!migratePromise) {
    migratePromise = migrateSchema()
      .then(() => {
        migrated = true;
      })
      .catch((err) => {
        migratePromise = null;
        throw err;
      });
  }
  await migratePromise;
  return getClient();
}

const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "p",
  "w",
  "sites",
  "uploads",
  "favicon.ico",
]);

export type SiteRecord = {
  slug: string;
  name: string;
  createdAt: string;
};

export function isValidSiteSlug(slug: string): boolean {
  return (
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    slug.length >= 2 &&
    slug.length <= 64 &&
    !RESERVED_SLUGS.has(slug) &&
    slug !== "w"
  );
}

export async function listSites(): Promise<SiteRecord[]> {
  await ready();
  const rows = await all<{ slug: string; name: string; created_at: string }>(
    `SELECT slug, name, created_at FROM sites ORDER BY created_at ASC`
  );
  return rows.map((r) => ({
    slug: String(r.slug),
    name: String(r.name),
    createdAt: String(r.created_at),
  }));
}

export async function getSite(slug: string): Promise<SiteRecord | null> {
  await ready();
  const row = await get<{ slug: string; name: string; created_at: string }>(
    `SELECT slug, name, created_at FROM sites WHERE slug = ?`,
    [slug]
  );
  return row
    ? {
        slug: String(row.slug),
        name: String(row.name),
        createdAt: String(row.created_at),
      }
    : null;
}

export async function createSite(input: {
  slug: string;
  name: string;
}): Promise<SiteRecord> {
  await ready();
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSiteSlug(slug)) {
    throw new Error("Slug web không hợp lệ (a-z, 0-9, dấu gạch ngang)");
  }
  if (await getSite(slug)) throw new Error("Slug web đã tồn tại");
  const name = input.name.trim() || slug;
  const now = new Date().toISOString();
  await run(`INSERT INTO sites (slug, name, created_at) VALUES (?, ?, ?)`, [
    slug,
    name,
    now,
  ]);
  await ensureHomePage(slug);
  return (await getSite(slug))!;
}

export async function updateSite(
  slug: string,
  payload: { name?: string }
): Promise<SiteRecord> {
  await ready();
  const site = await getSite(slug);
  if (!site) throw new Error("Website không tồn tại");
  const name = payload.name?.trim() || site.name;
  await run(`UPDATE sites SET name = ? WHERE slug = ?`, [name, slug]);
  return (await getSite(slug))!;
}

export async function deleteSite(slug: string): Promise<boolean> {
  await ready();
  if (slug === DEFAULT_SITE_SLUG) {
    throw new Error("Không thể xóa website mặc định");
  }
  const count = await get<{ c: number | bigint }>(
    `SELECT COUNT(*) as c FROM pages WHERE site_slug = ?`,
    [slug]
  );
  if (Number(count?.c || 0) > 0) {
    throw new Error("Xóa hết trang (hoặc chuyển web) trước khi xóa website");
  }
  const result = await run(`DELETE FROM sites WHERE slug = ?`, [slug]);
  return result.changes > 0;
}

export type PageRecord = {
  siteSlug: string;
  slug: string;
  title: string;
  menuLabel: string;
  enabled: boolean;
  showInNav: boolean;
  sortOrder: number;
  parentSlug: string | null;
  isSection: boolean;
  isHome: boolean;
  data: Data;
  updatedAt: string;
};

export type PageMeta = {
  siteSlug: string;
  slug: string;
  title: string;
  menuLabel: string;
  enabled: boolean;
  showInNav: boolean;
  sortOrder: number;
  parentSlug: string | null;
  isSection: boolean;
  isHome: boolean;
  updatedAt: string;
};

export type NavNode = {
  slug: string;
  menuLabel: string;
  publicPath: string | null;
  isSection: boolean;
  children: NavNode[];
};

export type LayoutTemplateId = "blank" | "default" | "landing" | "two-column";

export const LAYOUT_TEMPLATES: {
  id: LayoutTemplateId;
  label: string;
  description: string;
}[] = [
  { id: "blank", label: "Trống", description: "Canvas trống" },
  { id: "default", label: "Mặc định", description: "Hero + Text + CTA" },
  { id: "landing", label: "Landing", description: "Hero + TextBox + CTA" },
  { id: "two-column", label: "2 cột", description: "Heading + Columns" },
];

export function isValidSlug(slug: string): boolean {
  return (
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) &&
    slug.length >= 2 &&
    slug.length <= 64 &&
    !RESERVED_SLUGS.has(slug)
  );
}

export function publicHomePath(siteSlug: string): string {
  return `/w/${siteSlug}`;
}

/** Sync path walk from an in-memory page list (folder style). */
export function pathSegmentsFromPages(
  pages: PageMeta[],
  pageSlug: string
): string[] {
  const bySlug = new Map(pages.map((p) => [p.slug, p]));
  const chain: string[] = [];
  let cur: string | null = pageSlug;
  const seen = new Set<string>();
  while (cur) {
    if (seen.has(cur)) break;
    seen.add(cur);
    const p = bySlug.get(cur);
    if (!p) break;
    if (!p.isHome) chain.unshift(p.slug);
    cur = p.parentSlug;
  }
  return chain;
}

export async function getPagePathSegments(
  siteSlug: string,
  pageSlug: string
): Promise<string[]> {
  const pages = await listPages(siteSlug);
  return pathSegmentsFromPages(pages, pageSlug);
}

export async function publicPathForSlug(
  siteSlug: string,
  pageSlug: string
): Promise<string> {
  const pages = await listPages(siteSlug);
  const page = pages.find((p) => p.slug === pageSlug);
  if (!page) return `/w/${siteSlug}/p/${pageSlug}`;
  return pagePublicPath(siteSlug, page, pages) || `/w/${siteSlug}/p/${pageSlug}`;
}

export function pagePublicPath(
  siteSlug: string,
  page: Pick<PageMeta, "slug" | "isHome" | "isSection">,
  allPages: PageMeta[]
): string | null {
  if (page.isSection) return null;
  if (page.isHome) return publicHomePath(siteSlug);
  const segments = pathSegmentsFromPages(allPages, page.slug);
  if (!segments.length) return publicHomePath(siteSlug);
  return `/w/${siteSlug}/p/${segments.join("/")}`;
}

export function pageAdminPaths(
  siteSlug: string,
  page: Pick<PageMeta, "slug" | "isHome" | "isSection">,
  allPages: PageMeta[]
) {
  return {
    publicPath: pagePublicPath(siteSlug, page, allPages),
    editPath: page.isSection
      ? null
      : `/admin/builder?site=${encodeURIComponent(siteSlug)}&page=${encodeURIComponent(page.slug)}`,
    previewPath: page.isSection
      ? null
      : `/admin/preview/${encodeURIComponent(page.slug)}?site=${encodeURIComponent(siteSlug)}`,
  };
}

function newId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function clonePuckData(data: Data): Data {
  const cloneContent = (items: ComponentData[] = []): ComponentData[] =>
    items.map((item) => {
      const props = { ...(item.props || {}) } as Record<string, unknown>;
      props.id = newId();
      for (const [key, value] of Object.entries(props)) {
        if (
          Array.isArray(value) &&
          value.every(
            (v) => v && typeof v === "object" && "type" in v && "props" in v
          )
        ) {
          props[key] = cloneContent(value as ComponentData[]);
        }
      }
      return { ...item, props } as ComponentData;
    });

  return {
    ...data,
    root: data.root
      ? {
          ...data.root,
          props: {
            ...(data.root as { props?: Record<string, unknown> }).props,
          },
        }
      : data.root,
    content: cloneContent(data.content || []),
  };
}

const defaultPuckData: Data = {
  root: { props: { title: "Trang mới" } },
  content: [
    {
      type: "Hero",
      props: {
        id: "hero-1",
        title: "Website của bạn",
        subtitle: "Tạo bằng Site Builder",
        description: "Kéo thả block, preview, rồi export JSON hoặc HTML.",
        align: "center",
        ctaLabel: "Bắt đầu",
        ctaHref: "/admin/pages",
        padding: "64px",
      },
    },
    {
      type: "Text",
      props: {
        id: "text-1",
        text: "Chỉnh sửa nội dung trong Admin → Builder.",
        align: "center",
        size: "m",
        padding: "24px",
      },
    },
    {
      type: "CTA",
      props: {
        id: "cta-1",
        title: "Sẵn sàng publish?",
        description: "Bật trang và mở Live / Export.",
        buttonLabel: "Về danh sách trang",
        buttonHref: "/admin/pages",
        padding: "48px",
      },
    },
  ],
};

function buildLandingTemplate(title: string): Data {
  return {
    root: { props: { title } },
    content: [
      {
        type: "Hero",
        props: {
          id: newId(),
          title,
          subtitle: "Landing page",
          description: "Mô tả ngắn — chỉnh trong builder.",
          align: "center",
          ctaLabel: "Liên hệ",
          ctaHref: "#",
          padding: "64px",
        },
      },
      {
        type: "TextBox",
        props: {
          id: newId(),
          html: "<p>Nội dung rich text — <strong>bold</strong>, list, link…</p>",
          padding: "24px",
        },
      },
      {
        type: "CTA",
        props: {
          id: newId(),
          title: "Call to action",
          description: "Thêm nút liên kết tới trang khác.",
          buttonLabel: "Tìm hiểu thêm",
          buttonHref: "#",
          padding: "48px",
        },
      },
    ],
  };
}

function buildTwoColumnTemplate(title: string): Data {
  return {
    root: { props: { title } },
    content: [
      {
        type: "Heading",
        props: {
          id: newId(),
          text: title,
          level: "h1",
          align: "center",
          padding: "32px",
        },
      },
      {
        type: "Columns",
        props: {
          id: newId(),
          columns: "2",
          gap: "24px",
          padding: "16px",
        },
      },
    ],
  };
}

function dataForTemplate(template: LayoutTemplateId, title: string): Data {
  switch (template) {
    case "blank":
      return { root: { props: { title } }, content: [] };
    case "landing":
      return buildLandingTemplate(title);
    case "two-column":
      return buildTwoColumnTemplate(title);
    case "default":
    default: {
      const data = clonePuckData(defaultPuckData);
      if (data.root && "props" in data.root && data.root.props) {
        (data.root.props as { title?: string }).title = title;
      }
      return data;
    }
  }
}

type PageRow = {
  site_slug: string;
  slug: string;
  title: string;
  menu_label: string;
  enabled: number | bigint;
  show_in_nav?: number | bigint;
  sort_order?: number | bigint;
  parent_slug?: string | null;
  is_section?: number | bigint;
  is_home?: number | bigint;
  data: string;
  updated_at: string;
};

function rowToRecord(row: PageRow): PageRecord {
  return {
    siteSlug: String(row.site_slug),
    slug: String(row.slug),
    title: String(row.title),
    menuLabel: String(row.menu_label),
    enabled: Boolean(Number(row.enabled)),
    showInNav:
      row.show_in_nav === undefined ? true : Boolean(Number(row.show_in_nav)),
    sortOrder: Number(row.sort_order ?? 0),
    parentSlug: row.parent_slug ? String(row.parent_slug) : null,
    isSection: Boolean(Number(row.is_section)),
    isHome: Boolean(Number(row.is_home)),
    data: JSON.parse(String(row.data)) as Data,
    updatedAt: String(row.updated_at),
  };
}

function metaFromRow(row: {
  site_slug: string;
  slug: string;
  title: string;
  menu_label: string;
  enabled: number | bigint;
  show_in_nav: number | bigint;
  sort_order: number | bigint;
  parent_slug: string | null;
  is_section: number | bigint;
  is_home: number | bigint;
  updated_at: string;
}): PageMeta {
  return {
    siteSlug: String(row.site_slug),
    slug: String(row.slug),
    title: String(row.title),
    menuLabel: String(row.menu_label),
    enabled: Boolean(Number(row.enabled)),
    showInNav: Boolean(Number(row.show_in_nav)),
    sortOrder: Number(row.sort_order),
    parentSlug: row.parent_slug ? String(row.parent_slug) : null,
    isSection: Boolean(Number(row.is_section)),
    isHome: Boolean(Number(row.is_home)),
    updatedAt: String(row.updated_at),
  };
}

async function nextSortOrder(siteSlug: string): Promise<number> {
  const row = await get<{ m: number | bigint | null }>(
    `SELECT MAX(sort_order) as m FROM pages WHERE site_slug = ?`,
    [siteSlug]
  );
  return Number(row?.m ?? 0) + 10;
}

async function assertSiteExists(siteSlug: string) {
  if (!(await getSite(siteSlug))) throw new Error("Website không tồn tại");
}

export async function ensureHomePage(siteSlug: string = DEFAULT_SITE_SLUG) {
  await ready();
  await assertSiteExists(siteSlug);
  const existing = await get<{ slug: string }>(
    `SELECT slug FROM pages WHERE site_slug = ? AND slug = ?`,
    [siteSlug, "home"]
  );
  if (existing) return;
  const now = new Date().toISOString();
  const data = dataForTemplate("default", "Trang chủ");
  await run(
    `INSERT INTO pages (site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at)
     VALUES (?, ?, ?, ?, 1, 1, ?, NULL, 0, 1, ?, ?)`,
    [siteSlug, "home", "Trang chủ", "Trang chủ", 10, JSON.stringify(data), now]
  );
}

export async function listPages(siteSlug: string): Promise<PageMeta[]> {
  await ready();
  await assertSiteExists(siteSlug);
  await ensureHomePage(siteSlug);
  const rows = await all<{
    site_slug: string;
    slug: string;
    title: string;
    menu_label: string;
    enabled: number | bigint;
    show_in_nav: number | bigint;
    sort_order: number | bigint;
    parent_slug: string | null;
    is_section: number | bigint;
    is_home: number | bigint;
    updated_at: string;
  }>(
    `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, updated_at
     FROM pages
     WHERE site_slug = ?
     ORDER BY sort_order ASC, title ASC`,
    [siteSlug]
  );
  return rows.map(metaFromRow);
}

export async function listEnabledSitePages(
  siteSlug: string
): Promise<PageMeta[]> {
  return (await listPages(siteSlug)).filter(
    (p) => p.showInNav && (p.isSection || p.enabled)
  );
}

export async function listEnabledPages(siteSlug: string): Promise<PageMeta[]> {
  return listEnabledSitePages(siteSlug);
}

export async function buildNavTree(
  siteSlug: string,
  pages?: PageMeta[]
): Promise<NavNode[]> {
  const all = pages ?? (await listPages(siteSlug));
  const nav = all.filter((p) => p.showInNav && (p.isSection || p.enabled));
  const bySlug = new Map(nav.map((p) => [p.slug, p]));
  const childrenOf = new Map<string | null, PageMeta[]>();

  for (const p of nav) {
    const parent =
      p.parentSlug && bySlug.has(p.parentSlug) && p.parentSlug !== p.slug
        ? p.parentSlug
        : null;
    const list = childrenOf.get(parent) || [];
    list.push(p);
    childrenOf.set(parent, list);
  }

  const sortPages = (list: PageMeta[]) =>
    list.slice().sort((a, b) => {
      if (a.isHome !== b.isHome) return a.isHome ? -1 : 1;
      return a.sortOrder - b.sortOrder;
    });

  const toNode = (p: PageMeta): NavNode => ({
    slug: p.slug,
    menuLabel: p.menuLabel || p.title || p.slug,
    publicPath: pagePublicPath(siteSlug, p, all),
    isSection: p.isSection,
    children: sortPages(childrenOf.get(p.slug) || []).map(toNode),
  });

  return sortPages(childrenOf.get(null) || []).map(toNode);
}

export async function getPage(
  siteSlug: string,
  slug: string
): Promise<PageRecord | null> {
  await ready();
  if (slug === "home") await ensureHomePage(siteSlug);
  const row = await get<PageRow>(
    `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at
     FROM pages WHERE site_slug = ? AND slug = ?`,
    [siteSlug, slug]
  );
  return row ? rowToRecord(row) : null;
}

export async function getHomePage(
  siteSlug: string
): Promise<PageRecord | null> {
  await ready();
  await ensureHomePage(siteSlug);
  const row = await get<PageRow>(
    `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at
     FROM pages WHERE site_slug = ? AND is_home = 1 LIMIT 1`,
    [siteSlug]
  );
  return row ? rowToRecord(row) : getPage(siteSlug, "home");
}

async function wouldCreateCycle(
  siteSlug: string,
  selfSlug: string,
  parentSlug: string
): Promise<boolean> {
  let cur: string | null = parentSlug;
  const seen = new Set<string>();
  while (cur) {
    if (cur === selfSlug) return true;
    if (seen.has(cur)) return true;
    seen.add(cur);
    const page = await getPage(siteSlug, cur);
    cur = page?.parentSlug ?? null;
  }
  return false;
}

async function resolveParentSlug(
  siteSlug: string,
  parentSlug: string | null | undefined,
  selfSlug?: string
): Promise<string | null> {
  if (!parentSlug) return null;
  if (selfSlug && parentSlug === selfSlug) {
    throw new Error("Không thể đặt trang cha là chính nó");
  }
  const parent = await getPage(siteSlug, parentSlug);
  if (!parent) throw new Error("Trang cha không tồn tại");
  if (selfSlug && (await wouldCreateCycle(siteSlug, selfSlug, parentSlug))) {
    throw new Error("Không thể đặt trang cha là trang con của chính nó");
  }
  return parent.slug;
}

export async function savePage(
  siteSlug: string,
  slug: string,
  payload: {
    title?: string;
    menuLabel?: string;
    enabled?: boolean;
    showInNav?: boolean;
    sortOrder?: number;
    parentSlug?: string | null;
    isSection?: boolean;
    isHome?: boolean;
    data: Data;
  }
): Promise<PageRecord> {
  await ready();
  const current = await getPage(siteSlug, slug);
  if (!current) throw new Error(`Page not found: ${siteSlug}/${slug}`);
  if (payload.isHome && current.isSection) {
    throw new Error("Menu section không thể là Home");
  }

  const now = new Date().toISOString();
  const title = payload.title ?? current.title;
  const menuLabel = payload.menuLabel ?? current.menuLabel;
  const enabled =
    payload.enabled === undefined ? current.enabled : payload.enabled;
  const showInNav =
    payload.showInNav === undefined ? current.showInNav : payload.showInNav;
  const sortOrder =
    payload.sortOrder === undefined ? current.sortOrder : payload.sortOrder;
  const isSection =
    payload.isSection === undefined ? current.isSection : payload.isSection;
  const isHome =
    payload.isHome === undefined ? current.isHome : payload.isHome;
  const parentSlug =
    payload.parentSlug === undefined
      ? current.parentSlug
      : await resolveParentSlug(siteSlug, payload.parentSlug, slug);

  if (isHome) {
    await run(
      `UPDATE pages SET is_home = 0 WHERE site_slug = ? AND slug != ?`,
      [siteSlug, slug]
    );
  }

  await run(
    `UPDATE pages
     SET title = ?, menu_label = ?, enabled = ?, show_in_nav = ?, sort_order = ?,
         parent_slug = ?, is_section = ?, is_home = ?, data = ?, updated_at = ?
     WHERE site_slug = ? AND slug = ?`,
    [
      title,
      menuLabel,
      enabled ? 1 : 0,
      showInNav ? 1 : 0,
      sortOrder,
      parentSlug,
      isSection ? 1 : 0,
      isHome ? 1 : 0,
      JSON.stringify(payload.data),
      now,
      siteSlug,
      slug,
    ]
  );

  return (await getPage(siteSlug, slug))!;
}

export async function updatePageMeta(
  siteSlug: string,
  slug: string,
  payload: {
    title?: string;
    menuLabel?: string;
    enabled?: boolean;
    showInNav?: boolean;
    sortOrder?: number;
    parentSlug?: string | null;
    isSection?: boolean;
    isHome?: boolean;
  }
): Promise<PageRecord> {
  const current = await getPage(siteSlug, slug);
  if (!current) throw new Error(`Page not found: ${siteSlug}/${slug}`);
  return savePage(siteSlug, slug, { ...payload, data: current.data });
}

export async function reorderPages(
  siteSlug: string,
  slugs: string[]
): Promise<void> {
  await ready();
  const stmts = slugs.map((slug, i) => ({
    sql: `UPDATE pages SET sort_order = ? WHERE site_slug = ? AND slug = ?`,
    args: [(i + 1) * 10, siteSlug, slug] as InValue[],
  }));
  await getClient().batch(stmts, "write");
}

export async function createPage(input: {
  siteSlug: string;
  slug: string;
  title: string;
  menuLabel?: string;
  enabled?: boolean;
  showInNav?: boolean;
  parentSlug?: string | null;
  isSection?: boolean;
  template?: LayoutTemplateId;
  cloneFrom?: string;
}): Promise<PageRecord> {
  await ready();
  await assertSiteExists(input.siteSlug);
  const siteSlug = input.siteSlug;
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    throw new Error("Slug không hợp lệ (a-z, 0-9, dấu gạch ngang)");
  }
  if (await getPage(siteSlug, slug)) throw new Error("Slug đã tồn tại");

  const isSection = Boolean(input.isSection);
  let title = input.title || (isSection ? "Nhóm menu" : "Trang mới");
  let menuLabel = input.menuLabel || title;
  let enabled = isSection ? false : (input.enabled ?? true);
  let showInNav = input.showInNav ?? true;
  let data: Data;

  if (isSection && input.parentSlug) {
    throw new Error("Menu section phải ở cấp gốc");
  }
  const parentSlug = await resolveParentSlug(
    siteSlug,
    input.parentSlug ?? null,
    slug
  );

  if (input.cloneFrom) {
    const source = await getPage(siteSlug, input.cloneFrom);
    if (!source) throw new Error("Trang nguồn không tồn tại");
    if (source.isSection) throw new Error("Không clone được menu section");
    data = clonePuckData(source.data);
    title = input.title || `${source.title} (copy)`;
    menuLabel = input.menuLabel || `${source.menuLabel} copy`;
    enabled = input.enabled ?? source.enabled;
    showInNav = input.showInNav ?? source.showInNav;
  } else if (isSection) {
    data = { root: { props: { title } }, content: [] };
  } else {
    data = dataForTemplate(input.template || "default", title);
  }

  const now = new Date().toISOString();
  await run(
    `INSERT INTO pages (site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`,
    [
      siteSlug,
      slug,
      title,
      menuLabel,
      enabled ? 1 : 0,
      showInNav ? 1 : 0,
      await nextSortOrder(siteSlug),
      parentSlug,
      isSection ? 1 : 0,
      JSON.stringify(data),
      now,
    ]
  );

  return (await getPage(siteSlug, slug))!;
}

export async function deletePage(
  siteSlug: string,
  slug: string
): Promise<boolean> {
  await ready();
  const page = await getPage(siteSlug, slug);
  if (!page) return false;
  if (page.isHome) {
    throw new Error("Không thể xóa trang chủ");
  }
  await run(
    `UPDATE pages SET parent_slug = NULL WHERE site_slug = ? AND parent_slug = ?`,
    [siteSlug, slug]
  );
  const result = await run(
    `DELETE FROM pages WHERE site_slug = ? AND slug = ?`,
    [siteSlug, slug]
  );
  return result.changes > 0;
}

export async function getPageMeta(
  siteSlug: string,
  slug: string
): Promise<PageMeta | null> {
  const page = await getPage(siteSlug, slug);
  if (!page) return null;
  return {
    siteSlug: page.siteSlug,
    slug: page.slug,
    title: page.title,
    menuLabel: page.menuLabel,
    enabled: page.enabled,
    showInNav: page.showInNav,
    sortOrder: page.sortOrder,
    parentSlug: page.parentSlug,
    isSection: page.isSection,
    isHome: page.isHome,
    updatedAt: page.updatedAt,
  };
}

export async function exportPageJson(siteSlug: string, slug: string) {
  const page = await getPage(siteSlug, slug);
  if (!page) return null;
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    siteSlug: page.siteSlug,
    slug: page.slug,
    title: page.title,
    menuLabel: page.menuLabel,
    enabled: page.enabled,
    showInNav: page.showInNav,
    parentSlug: page.parentSlug,
    isSection: page.isSection,
    isHome: page.isHome,
    data: page.data,
  };
}

export async function countPages(siteSlug: string): Promise<number> {
  await ready();
  const row = await get<{ c: number | bigint }>(
    `SELECT COUNT(*) as c FROM pages WHERE site_slug = ?`,
    [siteSlug]
  );
  return Number(row?.c || 0);
}

/* ─── Orders (COD lead form) ─── */

export type OrderStatus = "pending" | "confirmed" | "cancelled";

export type OrderRecord = {
  id: string;
  fullName: string;
  phone: string;
  provinceCode: string;
  provinceName: string;
  wardCode: string;
  wardName: string;
  street: string;
  note: string;
  lat: number | null;
  lng: number | null;
  paymentMethod: "cod";
  status: OrderStatus;
  createdAt: string;
};

type OrderRow = {
  id: string;
  full_name: string;
  phone: string;
  province_code: string;
  province_name: string;
  ward_code: string;
  ward_name: string;
  street: string;
  note: string;
  lat: number | null;
  lng: number | null;
  payment_method: string;
  status: string;
  created_at: string;
};

function mapOrder(row: OrderRow): OrderRecord {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    phone: String(row.phone),
    provinceCode: String(row.province_code),
    provinceName: String(row.province_name),
    wardCode: String(row.ward_code),
    wardName: String(row.ward_name),
    street: String(row.street),
    note: String(row.note || ""),
    lat: row.lat == null ? null : Number(row.lat),
    lng: row.lng == null ? null : Number(row.lng),
    paymentMethod: "cod",
    status: (String(row.status) as OrderStatus) || "pending",
    createdAt: String(row.created_at),
  };
}

export type CreateOrderInput = {
  fullName: string;
  phone: string;
  provinceCode: string;
  provinceName: string;
  wardCode: string;
  wardName: string;
  street: string;
  note?: string;
  lat?: number | null;
  lng?: number | null;
};

export async function createOrder(
  input: CreateOrderInput
): Promise<OrderRecord> {
  await ready();
  const id = `ORD-${generateId()}`;
  const createdAt = new Date().toISOString();
  await run(
    `INSERT INTO orders (
      id, full_name, phone, province_code, province_name,
      ward_code, ward_name, street, note, lat, lng,
      payment_method, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'pending', ?)`,
    [
      id,
      input.fullName.trim(),
      input.phone.trim(),
      input.provinceCode,
      input.provinceName,
      input.wardCode,
      input.wardName,
      input.street.trim(),
      (input.note || "").trim(),
      input.lat ?? null,
      input.lng ?? null,
      createdAt,
    ]
  );
  return (await getOrder(id))!;
}

export async function listOrders(): Promise<OrderRecord[]> {
  await ready();
  const rows = await all<OrderRow>(
    `SELECT * FROM orders ORDER BY created_at DESC`
  );
  return rows.map(mapOrder);
}

export async function getOrder(id: string): Promise<OrderRecord | null> {
  await ready();
  const row = await get<OrderRow>(`SELECT * FROM orders WHERE id = ?`, [id]);
  return row ? mapOrder(row) : null;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<OrderRecord | null> {
  await ready();
  const existing = await getOrder(id);
  if (!existing) return null;
  await run(`UPDATE orders SET status = ? WHERE id = ?`, [status, id]);
  return getOrder(id);
}
