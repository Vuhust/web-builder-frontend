import { MongoClient, type Db, type Collection } from "mongodb";
import fs from "fs";
import path from "path";
import type { Data, ComponentData } from "@puckeditor/core";
import { generateId } from "@/lib/helpers";

export const DEFAULT_SITE_SLUG = "default";

type SiteDoc = {
  slug: string;
  name: string;
  createdAt: string;
};

type PageDoc = {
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
  data: string;
  updatedAt: string;
};

type OrderDoc = {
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
  paymentMethod: string;
  status: string;
  createdAt: string;
};

declare global {
  // eslint-disable-next-line no-var
  var __mongoClientPromise: Promise<MongoClient> | undefined;
}

let readyPromise: Promise<Db> | null = null;
let indexesReady = false;

function readEnv(key: string): string {
  // Key is dynamic so Next/Turbopack cannot inline an empty value at build time.
  return String(process.env[key] ?? "").trim();
}

function mongoUri(): string {
  const uri =
    readEnv("MONGODB_URI") || readEnv("MONGO_URI") || readEnv("MONGODB_URL");
  if (!uri) {
    throw new Error(
      "Missing MONGODB_URI on this deployment. In Vercel: Settings → Environment Variables → add MONGODB_URI for Production (and Preview) → Redeploy (do not reuse old deployment)."
    );
  }
  return uri;
}

function dbNameFromUri(uri: string): string {
  if (process.env.MONGODB_DB) return process.env.MONGODB_DB;
  try {
    const u = new URL(uri);
    const name = u.pathname.replace(/^\//, "").split("?")[0];
    if (name) return name;
  } catch {
    /* ignore */
  }
  return "site-builder";
}

async function getClient(): Promise<MongoClient> {
  if (!global.__mongoClientPromise) {
    const client = new MongoClient(mongoUri());
    global.__mongoClientPromise = client.connect();
  }
  return global.__mongoClientPromise;
}

function sitesCol(db: Db): Collection<SiteDoc> {
  return db.collection<SiteDoc>("sites");
}
function pagesCol(db: Db): Collection<PageDoc> {
  return db.collection<PageDoc>("pages");
}
function ordersCol(db: Db): Collection<OrderDoc> {
  return db.collection<OrderDoc>("orders");
}

async function applySeedIfEmpty(db: Db): Promise<boolean> {
  const seedPath = path.join(process.cwd(), "data", "seed.json");
  if (!fs.existsSync(seedPath)) return false;

  let seed: {
    sites?: Array<{ slug: string; name: string; created_at: string }>;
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

  await sitesCol(db).insertMany(
    sites.map((s) => ({
      slug: s.slug,
      name: s.name,
      createdAt: s.created_at,
    })),
    { ordered: false }
  ).catch(() => undefined);

  if (pages.length) {
    await pagesCol(db)
      .insertMany(
        pages.map((p) => ({
          siteSlug: p.site_slug,
          slug: p.slug,
          title: p.title,
          menuLabel: p.menu_label,
          enabled: Boolean(Number(p.enabled)),
          showInNav: Boolean(Number(p.show_in_nav)),
          sortOrder: Number(p.sort_order) || 0,
          parentSlug: p.parent_slug || null,
          isSection: Boolean(Number(p.is_section)),
          isHome: Boolean(Number(p.is_home)),
          data:
            typeof p.data === "string" ? p.data : JSON.stringify(p.data ?? {}),
          updatedAt: p.updated_at,
        })),
        { ordered: false }
      )
      .catch(() => undefined);
  }

  const orders = (seed.orders || [])
    .map((o) => {
      const id = String(o.id ?? "");
      if (!id) return null;
      return {
        id,
        fullName: String(o.full_name ?? ""),
        phone: String(o.phone ?? ""),
        provinceCode: String(o.province_code ?? ""),
        provinceName: String(o.province_name ?? ""),
        wardCode: String(o.ward_code ?? ""),
        wardName: String(o.ward_name ?? ""),
        street: String(o.street ?? ""),
        note: String(o.note ?? ""),
        lat: (o.lat as number | null) ?? null,
        lng: (o.lng as number | null) ?? null,
        paymentMethod: String(o.payment_method ?? "cod"),
        status: String(o.status ?? "pending"),
        createdAt: String(o.created_at ?? new Date().toISOString()),
      } satisfies OrderDoc;
    })
    .filter(Boolean) as OrderDoc[];

  if (orders.length) {
    await ordersCol(db)
      .insertMany(orders, { ordered: false })
      .catch(() => undefined);
  }

  return true;
}

async function ensureIndexes(db: Db) {
  if (indexesReady) return;
  await Promise.all([
    sitesCol(db).createIndex({ slug: 1 }, { unique: true }),
    pagesCol(db).createIndex({ siteSlug: 1, slug: 1 }, { unique: true }),
    pagesCol(db).createIndex({ siteSlug: 1, sortOrder: 1 }),
    ordersCol(db).createIndex({ id: 1 }, { unique: true }),
    ordersCol(db).createIndex({ createdAt: -1 }),
  ]);
  indexesReady = true;
}

async function ensureBootstrapped(db: Db) {
  await ensureIndexes(db);
  const count = await sitesCol(db).countDocuments();
  if (count > 0) return;

  const seeded = await applySeedIfEmpty(db);
  if (!seeded) {
    const now = new Date().toISOString();
    await sitesCol(db).updateOne(
      { slug: DEFAULT_SITE_SLUG },
      {
        $setOnInsert: {
          slug: DEFAULT_SITE_SLUG,
          name: "Website mặc định",
          createdAt: now,
        },
      },
      { upsert: true }
    );
  }
}

async function ready(): Promise<Db> {
  if (!readyPromise) {
    readyPromise = (async () => {
      const client = await getClient();
      const db = client.db(dbNameFromUri(mongoUri()));
      await ensureBootstrapped(db);
      return db;
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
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

function mapSite(doc: SiteDoc): SiteRecord {
  return {
    slug: String(doc.slug),
    name: String(doc.name || ""),
    createdAt: String(doc.createdAt || ""),
  };
}

export async function listSites(): Promise<SiteRecord[]> {
  const db = await ready();
  const rows = await sitesCol(db).find({}).sort({ createdAt: 1 }).toArray();
  return rows.map(mapSite);
}

export async function getSite(slug: string): Promise<SiteRecord | null> {
  const db = await ready();
  const doc = await sitesCol(db).findOne({ slug });
  return doc ? mapSite(doc) : null;
}

export async function createSite(input: {
  slug: string;
  name: string;
}): Promise<SiteRecord> {
  const db = await ready();
  const slug = input.slug.trim().toLowerCase();
  if (!isValidSiteSlug(slug)) {
    throw new Error("Slug web không hợp lệ (a-z, 0-9, dấu gạch ngang)");
  }
  if (await getSite(slug)) throw new Error("Slug web đã tồn tại");
  const name = input.name.trim() || slug;
  const now = new Date().toISOString();
  await sitesCol(db).insertOne({ slug, name, createdAt: now });
  await ensureHomePage(slug);
  return (await getSite(slug))!;
}

export async function updateSite(
  slug: string,
  payload: { name?: string }
): Promise<SiteRecord> {
  const db = await ready();
  const site = await getSite(slug);
  if (!site) throw new Error("Website không tồn tại");
  const name = payload.name?.trim() || site.name;
  await sitesCol(db).updateOne({ slug }, { $set: { name } });
  return (await getSite(slug))!;
}

export async function deleteSite(slug: string): Promise<boolean> {
  const db = await ready();
  if (slug === DEFAULT_SITE_SLUG) {
    throw new Error("Không thể xóa website mặc định");
  }
  const pageCount = await pagesCol(db).countDocuments({ siteSlug: slug });
  if (pageCount > 0) {
    throw new Error("Xóa hết trang (hoặc chuyển web) trước khi xóa website");
  }
  const res = await sitesCol(db).deleteOne({ slug });
  return res.deletedCount > 0;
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

function docToRecord(doc: PageDoc): PageRecord {
  return {
    siteSlug: String(doc.siteSlug),
    slug: String(doc.slug),
    title: String(doc.title || ""),
    menuLabel: String(doc.menuLabel || ""),
    enabled: Boolean(doc.enabled),
    showInNav: doc.showInNav === undefined ? true : Boolean(doc.showInNav),
    sortOrder: Number(doc.sortOrder ?? 0),
    parentSlug: doc.parentSlug ? String(doc.parentSlug) : null,
    isSection: Boolean(doc.isSection),
    isHome: Boolean(doc.isHome),
    data: JSON.parse(String(doc.data || "{}")) as Data,
    updatedAt: String(doc.updatedAt || ""),
  };
}

function metaFromDoc(doc: PageDoc): PageMeta {
  const r = docToRecord(doc);
  return {
    siteSlug: r.siteSlug,
    slug: r.slug,
    title: r.title,
    menuLabel: r.menuLabel,
    enabled: r.enabled,
    showInNav: r.showInNav,
    sortOrder: r.sortOrder,
    parentSlug: r.parentSlug,
    isSection: r.isSection,
    isHome: r.isHome,
    updatedAt: r.updatedAt,
  };
}

async function nextSortOrder(db: Db, siteSlug: string): Promise<number> {
  const top = await pagesCol(db)
    .find({ siteSlug })
    .sort({ sortOrder: -1 })
    .limit(1)
    .toArray();
  return Number(top[0]?.sortOrder ?? 0) + 10;
}

async function assertSiteExists(siteSlug: string) {
  if (!(await getSite(siteSlug))) throw new Error("Website không tồn tại");
}

export async function ensureHomePage(siteSlug: string = DEFAULT_SITE_SLUG) {
  const db = await ready();
  await assertSiteExists(siteSlug);
  const existing = await pagesCol(db).findOne({ siteSlug, slug: "home" });
  if (existing) return;
  const now = new Date().toISOString();
  const data = dataForTemplate("default", "Trang chủ");
  await pagesCol(db).updateOne(
    { siteSlug, slug: "home" },
    {
      $setOnInsert: {
        siteSlug,
        slug: "home",
        title: "Trang chủ",
        menuLabel: "Trang chủ",
        enabled: true,
        showInNav: true,
        sortOrder: 10,
        parentSlug: null,
        isSection: false,
        isHome: true,
        data: JSON.stringify(data),
        updatedAt: now,
      },
    },
    { upsert: true }
  );
}

export async function listPages(siteSlug: string): Promise<PageMeta[]> {
  const db = await ready();
  await assertSiteExists(siteSlug);
  await ensureHomePage(siteSlug);
  const rows = await pagesCol(db)
    .find({ siteSlug })
    .sort({ sortOrder: 1, title: 1 })
    .toArray();
  return rows.map(metaFromDoc);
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
  const db = await ready();
  if (slug === "home") await ensureHomePage(siteSlug);
  const doc = await pagesCol(db).findOne({ siteSlug, slug });
  return doc ? docToRecord(doc) : null;
}

export async function getHomePage(
  siteSlug: string
): Promise<PageRecord | null> {
  const db = await ready();
  await ensureHomePage(siteSlug);
  const doc = await pagesCol(db).findOne({ siteSlug, isHome: true });
  return doc ? docToRecord(doc) : getPage(siteSlug, "home");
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
  const db = await ready();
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
    await pagesCol(db).updateMany(
      { siteSlug, slug: { $ne: slug }, isHome: true },
      { $set: { isHome: false } }
    );
  }

  await pagesCol(db).updateOne(
    { siteSlug, slug },
    {
      $set: {
        title,
        menuLabel,
        enabled,
        showInNav,
        sortOrder,
        parentSlug,
        isSection,
        isHome,
        data: JSON.stringify(payload.data),
        updatedAt: now,
      },
    }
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
  const db = await ready();
  await Promise.all(
    slugs.map((slug, i) =>
      pagesCol(db).updateOne(
        { siteSlug, slug },
        { $set: { sortOrder: (i + 1) * 10 } }
      )
    )
  );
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
  const db = await ready();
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
  await pagesCol(db).insertOne({
    siteSlug,
    slug,
    title,
    menuLabel,
    enabled,
    showInNav,
    sortOrder: await nextSortOrder(db, siteSlug),
    parentSlug,
    isSection,
    isHome: false,
    data: JSON.stringify(data),
    updatedAt: now,
  });

  return (await getPage(siteSlug, slug))!;
}

export async function deletePage(
  siteSlug: string,
  slug: string
): Promise<boolean> {
  const db = await ready();
  const page = await getPage(siteSlug, slug);
  if (!page) return false;
  if (page.isHome) {
    throw new Error("Không thể xóa trang chủ");
  }

  await pagesCol(db).updateMany(
    { siteSlug, parentSlug: slug },
    { $set: { parentSlug: null } }
  );
  const res = await pagesCol(db).deleteOne({ siteSlug, slug });
  return res.deletedCount > 0;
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
  const db = await ready();
  return pagesCol(db).countDocuments({ siteSlug });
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

function mapOrder(doc: OrderDoc): OrderRecord {
  return {
    id: String(doc.id),
    fullName: String(doc.fullName || ""),
    phone: String(doc.phone || ""),
    provinceCode: String(doc.provinceCode || ""),
    provinceName: String(doc.provinceName || ""),
    wardCode: String(doc.wardCode || ""),
    wardName: String(doc.wardName || ""),
    street: String(doc.street || ""),
    note: String(doc.note || ""),
    lat: doc.lat == null ? null : Number(doc.lat),
    lng: doc.lng == null ? null : Number(doc.lng),
    paymentMethod: "cod",
    status: (String(doc.status) as OrderStatus) || "pending",
    createdAt: String(doc.createdAt || ""),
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
  const db = await ready();
  const id = `ORD-${generateId()}`;
  const createdAt = new Date().toISOString();
  await ordersCol(db).insertOne({
    id,
    fullName: input.fullName.trim(),
    phone: input.phone.trim(),
    provinceCode: input.provinceCode,
    provinceName: input.provinceName,
    wardCode: input.wardCode,
    wardName: input.wardName,
    street: input.street.trim(),
    note: (input.note || "").trim(),
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    paymentMethod: "cod",
    status: "pending",
    createdAt,
  });
  return (await getOrder(id))!;
}

export async function listOrders(): Promise<OrderRecord[]> {
  const db = await ready();
  const rows = await ordersCol(db).find({}).sort({ createdAt: -1 }).toArray();
  return rows.map(mapOrder);
}

export async function getOrder(id: string): Promise<OrderRecord | null> {
  const db = await ready();
  const doc = await ordersCol(db).findOne({ id });
  return doc ? mapOrder(doc) : null;
}

export async function updateOrderStatus(
  id: string,
  status: OrderStatus
): Promise<OrderRecord | null> {
  const db = await ready();
  const existing = await getOrder(id);
  if (!existing) return null;
  await ordersCol(db).updateOne({ id }, { $set: { status } });
  return getOrder(id);
}
