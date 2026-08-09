import Database from "better-sqlite3";
import fs from "fs";
import path from "path";
import type { Data, ComponentData } from "@puckeditor/core";
import { generateId } from "@/lib/helpers";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "site-builder.sqlite");

if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");

db.exec(`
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
`);

function ensurePageColumns() {
  const cols = db.prepare("PRAGMA table_info(pages)").all() as { name: string }[];
  const names = new Set(cols.map((c) => c.name));
  const add = (name: string, sql: string) => {
    if (!names.has(name)) db.exec(sql);
  };
  add("show_in_nav", "ALTER TABLE pages ADD COLUMN show_in_nav INTEGER NOT NULL DEFAULT 1");
  add("sort_order", "ALTER TABLE pages ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0");
  add("parent_slug", "ALTER TABLE pages ADD COLUMN parent_slug TEXT");
  add("is_section", "ALTER TABLE pages ADD COLUMN is_section INTEGER NOT NULL DEFAULT 0");
  add("is_home", "ALTER TABLE pages ADD COLUMN is_home INTEGER NOT NULL DEFAULT 0");
  add("site_slug", "ALTER TABLE pages ADD COLUMN site_slug TEXT");
}
ensurePageColumns();

db.exec(`
  CREATE TABLE IF NOT EXISTS sites (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL
  );
`);

export const DEFAULT_SITE_SLUG = "default";

function migrateToSites() {
  const now = new Date().toISOString();
  const siteCount = (
    db.prepare("SELECT COUNT(*) as c FROM sites").get() as { c: number }
  ).c;
  if (siteCount === 0) {
    db.prepare(
      `INSERT INTO sites (slug, name, created_at) VALUES (?, ?, ?)`
    ).run(DEFAULT_SITE_SLUG, "Website mặc định", now);
  }

  db.prepare(
    `UPDATE pages SET site_slug = ? WHERE site_slug IS NULL OR site_slug = ''`
  ).run(DEFAULT_SITE_SLUG);

  const info = db.prepare("PRAGMA table_info(pages)").all() as {
    name: string;
    pk: number;
  }[];
  const slugIsPk = info.some((c) => c.name === "slug" && c.pk === 1);
  const siteIsPk = info.some((c) => c.name === "site_slug" && c.pk === 1);
  if (slugIsPk && !siteIsPk) {
    db.exec(`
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
}
migrateToSites();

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

export function listSites(): SiteRecord[] {
  const rows = db
    .prepare(`SELECT slug, name, created_at FROM sites ORDER BY created_at ASC`)
    .all() as { slug: string; name: string; created_at: string }[];
  return rows.map((r) => ({
    slug: r.slug,
    name: r.name,
    createdAt: r.created_at,
  }));
}

export function getSite(slug: string): SiteRecord | null {
  const row = db
    .prepare(`SELECT slug, name, created_at FROM sites WHERE slug = ?`)
    .get(slug) as { slug: string; name: string; created_at: string } | undefined;
  return row
    ? { slug: row.slug, name: row.name, createdAt: row.created_at }
    : null;
}

export function createSite(input: { slug: string; name: string }): SiteRecord {
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSiteSlug(slug)) {
    throw new Error("Slug web không hợp lệ (a-z, 0-9, dấu gạch ngang)");
  }
  if (getSite(slug)) throw new Error("Slug web đã tồn tại");
  const name = input.name.trim() || slug;
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO sites (slug, name, created_at) VALUES (?, ?, ?)`).run(
    slug,
    name,
    now
  );
  ensureHomePage(slug);
  return getSite(slug)!;
}

export function updateSite(
  slug: string,
  payload: { name?: string }
): SiteRecord {
  const site = getSite(slug);
  if (!site) throw new Error("Website không tồn tại");
  const name = payload.name?.trim() || site.name;
  db.prepare(`UPDATE sites SET name = ? WHERE slug = ?`).run(name, slug);
  return getSite(slug)!;
}

export function deleteSite(slug: string): boolean {
  if (slug === DEFAULT_SITE_SLUG) {
    throw new Error("Không thể xóa website mặc định");
  }
  const count = (
    db
      .prepare(`SELECT COUNT(*) as c FROM pages WHERE site_slug = ?`)
      .get(slug) as { c: number }
  ).c;
  if (count > 0) {
    throw new Error("Xóa hết trang (hoặc chuyển web) trước khi xóa website");
  }
  const result = db.prepare(`DELETE FROM sites WHERE slug = ?`).run(slug);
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

/**
 * Folder-style path segments for a page (ancestors → self).
 * Home is the site root and is omitted from the path.
 * e.g. about → child-1 → child-2  ⇒  ["about", "child-1", "child-2"]
 */
export function getPagePathSegments(siteSlug: string, pageSlug: string): string[] {
  const chain: string[] = [];
  let cur: string | null = pageSlug;
  const seen = new Set<string>();
  while (cur) {
    if (seen.has(cur)) break;
    seen.add(cur);
    const p = getPage(siteSlug, cur);
    if (!p) break;
    if (!p.isHome) chain.unshift(p.slug);
    cur = p.parentSlug;
  }
  return chain;
}

/** Live URL: /w/{site}/p/a/b/c  (folder style) */
export function publicPathForSlug(siteSlug: string, pageSlug: string): string {
  const page = getPage(siteSlug, pageSlug);
  if (!page) return `/w/${siteSlug}/p/${pageSlug}`;
  const path = pagePublicPath(siteSlug, page);
  return path || `/w/${siteSlug}/p/${pageSlug}`;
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
          value.every((v) => v && typeof v === "object" && "type" in v && "props" in v)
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
  enabled: number;
  show_in_nav?: number;
  sort_order?: number;
  parent_slug?: string | null;
  is_section?: number;
  is_home?: number;
  data: string;
  updated_at: string;
};

function rowToRecord(row: PageRow): PageRecord {
  return {
    siteSlug: row.site_slug,
    slug: row.slug,
    title: row.title,
    menuLabel: row.menu_label,
    enabled: Boolean(row.enabled),
    showInNav: row.show_in_nav === undefined ? true : Boolean(row.show_in_nav),
    sortOrder: row.sort_order ?? 0,
    parentSlug: row.parent_slug || null,
    isSection: Boolean(row.is_section),
    isHome: Boolean(row.is_home),
    data: JSON.parse(row.data) as Data,
    updatedAt: row.updated_at,
  };
}

function nextSortOrder(siteSlug: string): number {
  const row = db
    .prepare(`SELECT MAX(sort_order) as m FROM pages WHERE site_slug = ?`)
    .get(siteSlug) as { m: number | null } | undefined;
  return (row?.m ?? 0) + 10;
}

function metaFromRow(row: {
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
  updated_at: string;
}): PageMeta {
  return {
    siteSlug: row.site_slug,
    slug: row.slug,
    title: row.title,
    menuLabel: row.menu_label,
    enabled: Boolean(row.enabled),
    showInNav: Boolean(row.show_in_nav),
    sortOrder: row.sort_order,
    parentSlug: row.parent_slug || null,
    isSection: Boolean(row.is_section),
    isHome: Boolean(row.is_home),
    updatedAt: row.updated_at,
  };
}

function assertSiteExists(siteSlug: string) {
  if (!getSite(siteSlug)) throw new Error("Website không tồn tại");
}

export function pagePublicPath(
  siteSlug: string,
  page: Pick<PageMeta, "slug" | "isHome" | "isSection">
) {
  if (page.isSection) return null;
  if (page.isHome) return publicHomePath(siteSlug);
  const segments = getPagePathSegments(siteSlug, page.slug);
  if (!segments.length) return publicHomePath(siteSlug);
  return `/w/${siteSlug}/p/${segments.join("/")}`;
}

export function pageAdminPaths(
  siteSlug: string,
  page: Pick<PageMeta, "slug" | "isHome" | "isSection">
) {
  return {
    publicPath: pagePublicPath(siteSlug, page),
    editPath: page.isSection
      ? null
      : `/admin/builder?site=${encodeURIComponent(siteSlug)}&page=${encodeURIComponent(page.slug)}`,
    previewPath: page.isSection
      ? null
      : `/admin/preview/${encodeURIComponent(page.slug)}?site=${encodeURIComponent(siteSlug)}`,
  };
}

/** Seed a starter home page for a site once. */
export function ensureHomePage(siteSlug: string = DEFAULT_SITE_SLUG) {
  assertSiteExists(siteSlug);
  const existing = db
    .prepare(`SELECT slug FROM pages WHERE site_slug = ? AND slug = ?`)
    .get(siteSlug, "home");
  if (existing) return;
  const now = new Date().toISOString();
  const data = dataForTemplate("default", "Trang chủ");
  db.prepare(
    `INSERT INTO pages (site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at)
     VALUES (?, ?, ?, ?, 1, 1, ?, NULL, 0, 1, ?, ?)`
  ).run(siteSlug, "home", "Trang chủ", "Trang chủ", 10, JSON.stringify(data), now);
}

export function listPages(siteSlug: string): PageMeta[] {
  assertSiteExists(siteSlug);
  ensureHomePage(siteSlug);
  const rows = db
    .prepare(
      `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, updated_at
       FROM pages
       WHERE site_slug = ?
       ORDER BY sort_order ASC, title ASC`
    )
    .all(siteSlug) as {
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
    updated_at: string;
  }[];
  return rows.map(metaFromRow);
}

export function listEnabledSitePages(siteSlug: string): PageMeta[] {
  return listPages(siteSlug).filter((p) => p.showInNav && (p.isSection || p.enabled));
}

export function listEnabledPages(siteSlug: string): PageMeta[] {
  return listEnabledSitePages(siteSlug);
}

export function buildNavTree(siteSlug: string, pages?: PageMeta[]): NavNode[] {
  const source = pages ?? listEnabledSitePages(siteSlug);
  const nav = source.filter((p) => p.showInNav && (p.isSection || p.enabled));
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
    publicPath: pagePublicPath(siteSlug, p),
    isSection: p.isSection,
    children: sortPages(childrenOf.get(p.slug) || []).map(toNode),
  });

  return sortPages(childrenOf.get(null) || []).map(toNode);
}

export function getPage(siteSlug: string, slug: string): PageRecord | null {
  if (slug === "home") ensureHomePage(siteSlug);
  const row = db
    .prepare(
      `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at
       FROM pages WHERE site_slug = ? AND slug = ?`
    )
    .get(siteSlug, slug) as PageRow | undefined;
  return row ? rowToRecord(row) : null;
}

export function getHomePage(siteSlug: string): PageRecord | null {
  ensureHomePage(siteSlug);
  const row = db
    .prepare(
      `SELECT site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at
       FROM pages WHERE site_slug = ? AND is_home = 1 LIMIT 1`
    )
    .get(siteSlug) as PageRow | undefined;
  return row ? rowToRecord(row) : getPage(siteSlug, "home");
}

/** True if setting parentSlug on selfSlug would create a cycle. */
function wouldCreateCycle(
  siteSlug: string,
  selfSlug: string,
  parentSlug: string
): boolean {
  let cur: string | null = parentSlug;
  const seen = new Set<string>();
  while (cur) {
    if (cur === selfSlug) return true;
    if (seen.has(cur)) return true;
    seen.add(cur);
    const page = getPage(siteSlug, cur);
    cur = page?.parentSlug ?? null;
  }
  return false;
}

function resolveParentSlug(
  siteSlug: string,
  parentSlug: string | null | undefined,
  selfSlug?: string
): string | null {
  if (!parentSlug) return null;
  if (selfSlug && parentSlug === selfSlug) {
    throw new Error("Không thể đặt trang cha là chính nó");
  }
  const parent = getPage(siteSlug, parentSlug);
  if (!parent) throw new Error("Trang cha không tồn tại");
  if (selfSlug && wouldCreateCycle(siteSlug, selfSlug, parentSlug)) {
    throw new Error("Không thể đặt trang cha là trang con của chính nó");
  }
  return parent.slug;
}

export function savePage(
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
): PageRecord {
  const current = getPage(siteSlug, slug);
  if (!current) throw new Error(`Page not found: ${siteSlug}/${slug}`);
  if (payload.isHome && current.isSection) {
    throw new Error("Menu section không thể là Home");
  }

  const now = new Date().toISOString();
  const title = payload.title ?? current.title;
  const menuLabel = payload.menuLabel ?? current.menuLabel;
  const enabled = payload.enabled === undefined ? current.enabled : payload.enabled;
  const showInNav =
    payload.showInNav === undefined ? current.showInNav : payload.showInNav;
  const sortOrder =
    payload.sortOrder === undefined ? current.sortOrder : payload.sortOrder;
  const isSection =
    payload.isSection === undefined ? current.isSection : payload.isSection;
  const isHome = payload.isHome === undefined ? current.isHome : payload.isHome;
  const parentSlug =
    payload.parentSlug === undefined
      ? current.parentSlug
      : resolveParentSlug(siteSlug, payload.parentSlug, slug);

  if (isHome) {
    db.prepare(
      `UPDATE pages SET is_home = 0 WHERE site_slug = ? AND slug != ?`
    ).run(siteSlug, slug);
  }

  db.prepare(
    `UPDATE pages
     SET title = ?, menu_label = ?, enabled = ?, show_in_nav = ?, sort_order = ?,
         parent_slug = ?, is_section = ?, is_home = ?, data = ?, updated_at = ?
     WHERE site_slug = ? AND slug = ?`
  ).run(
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
    slug
  );

  return getPage(siteSlug, slug)!;
}

export function updatePageMeta(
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
): PageRecord {
  const current = getPage(siteSlug, slug);
  if (!current) throw new Error(`Page not found: ${siteSlug}/${slug}`);
  return savePage(siteSlug, slug, { ...payload, data: current.data });
}

export function reorderPages(siteSlug: string, slugs: string[]): void {
  const upd = db.prepare(
    `UPDATE pages SET sort_order = ? WHERE site_slug = ? AND slug = ?`
  );
  const tx = db.transaction(() => {
    slugs.forEach((slug, i) => upd.run((i + 1) * 10, siteSlug, slug));
  });
  tx();
}

export function createPage(input: {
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
}): PageRecord {
  assertSiteExists(input.siteSlug);
  const siteSlug = input.siteSlug;
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSlug(slug)) {
    throw new Error("Slug không hợp lệ (a-z, 0-9, dấu gạch ngang)");
  }
  if (getPage(siteSlug, slug)) throw new Error("Slug đã tồn tại");

  const isSection = Boolean(input.isSection);
  let title = input.title || (isSection ? "Nhóm menu" : "Trang mới");
  let menuLabel = input.menuLabel || title;
  let enabled = isSection ? false : (input.enabled ?? true);
  let showInNav = input.showInNav ?? true;
  let data: Data;

  if (isSection && input.parentSlug) {
    throw new Error("Menu section phải ở cấp gốc");
  }
  const parentSlug = resolveParentSlug(siteSlug, input.parentSlug ?? null, slug);

  if (input.cloneFrom) {
    const source = getPage(siteSlug, input.cloneFrom);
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
  db.prepare(
    `INSERT INTO pages (site_slug, slug, title, menu_label, enabled, show_in_nav, sort_order, parent_slug, is_section, is_home, data, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`
  ).run(
    siteSlug,
    slug,
    title,
    menuLabel,
    enabled ? 1 : 0,
    showInNav ? 1 : 0,
    nextSortOrder(siteSlug),
    parentSlug,
    isSection ? 1 : 0,
    JSON.stringify(data),
    now
  );

  return getPage(siteSlug, slug)!;
}

export function deletePage(siteSlug: string, slug: string): boolean {
  const page = getPage(siteSlug, slug);
  if (!page) return false;
  if (page.isHome) {
    throw new Error("Không thể xóa trang chủ");
  }
  db.prepare(
    `UPDATE pages SET parent_slug = NULL WHERE site_slug = ? AND parent_slug = ?`
  ).run(siteSlug, slug);
  const result = db
    .prepare(`DELETE FROM pages WHERE site_slug = ? AND slug = ?`)
    .run(siteSlug, slug);
  return result.changes > 0;
}

export function getPageMeta(siteSlug: string, slug: string): PageMeta | null {
  const page = getPage(siteSlug, slug);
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

/** Bundle for JSON export (portable). */
export function exportPageJson(siteSlug: string, slug: string) {
  const page = getPage(siteSlug, slug);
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

export function countPages(siteSlug: string): number {
  return (
    db
      .prepare(`SELECT COUNT(*) as c FROM pages WHERE site_slug = ?`)
      .get(siteSlug) as { c: number }
  ).c;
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
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    provinceCode: row.province_code,
    provinceName: row.province_name,
    wardCode: row.ward_code,
    wardName: row.ward_name,
    street: row.street,
    note: row.note || "",
    lat: row.lat,
    lng: row.lng,
    paymentMethod: "cod",
    status: (row.status as OrderStatus) || "pending",
    createdAt: row.created_at,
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

export function createOrder(input: CreateOrderInput): OrderRecord {
  const id = `ORD-${generateId()}`;
  const createdAt = new Date().toISOString();
  db.prepare(
    `INSERT INTO orders (
      id, full_name, phone, province_code, province_name,
      ward_code, ward_name, street, note, lat, lng,
      payment_method, status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'pending', ?)`
  ).run(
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
    createdAt
  );
  return getOrder(id)!;
}

export function listOrders(): OrderRecord[] {
  const rows = db
    .prepare(`SELECT * FROM orders ORDER BY created_at DESC`)
    .all() as OrderRow[];
  return rows.map(mapOrder);
}

export function getOrder(id: string): OrderRecord | null {
  const row = db.prepare(`SELECT * FROM orders WHERE id = ?`).get(id) as
    | OrderRow
    | undefined;
  return row ? mapOrder(row) : null;
}

export function updateOrderStatus(
  id: string,
  status: OrderStatus
): OrderRecord | null {
  const existing = getOrder(id);
  if (!existing) return null;
  db.prepare(`UPDATE orders SET status = ? WHERE id = ?`).run(status, id);
  return getOrder(id);
}
