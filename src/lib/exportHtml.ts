import fs from "fs";
import path from "path";
import type { Data, ComponentData } from "@puckeditor/core";

function esc(s: unknown): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function textOf(v: unknown): string {
  if (typeof v === "string") return v;
  return "";
}

type ResolveOpts = {
  baseUrl: string;
  /** zip path (assets/foo.jpg) → file bytes */
  assets: Map<string, Buffer>;
  /** Prefix for asset hrefs inside HTML ("./"" or "../") */
  assetPrefix: string;
};

/**
 * Local /uploads/* → copy into ZIP as ./assets/name (plain files, no base64).
 * Other relative paths → absolute via baseUrl; remote URLs left as-is.
 */
function resolveAssetUrl(url: unknown, opts: ResolveOpts): string {
  const raw = String(url || "").trim();
  if (!raw) return "";
  if (/^(data:|https?:|blob:)/i.test(raw)) return raw;

  if (raw.startsWith("/uploads/")) {
    const name = path.basename(raw);
    if (!name || name.includes("..")) {
      return opts.baseUrl ? `${opts.baseUrl}${raw}` : raw;
    }
    const filePath = path.join(process.cwd(), "public", "uploads", name);
    try {
      if (fs.existsSync(filePath)) {
        const zipPath = `assets/${name}`;
        if (!opts.assets.has(zipPath)) {
          opts.assets.set(zipPath, fs.readFileSync(filePath));
        }
        return `${opts.assetPrefix}${zipPath}`;
      }
    } catch {
      /* fall through */
    }
    return opts.baseUrl ? `${opts.baseUrl}${raw}` : raw;
  }

  if (raw.startsWith("/") && opts.baseUrl) {
    return `${opts.baseUrl}${raw}`;
  }
  return raw;
}

function resolveHref(href: unknown, opts: ResolveOpts): string {
  const raw = String(href || "").trim() || "#";
  if (/^(https?:|mailto:|tel:|#|data:|\.\/)/i.test(raw)) return raw;
  if (raw.startsWith("/") && opts.baseUrl) return `${opts.baseUrl}${raw}`;
  return raw;
}

export type ExportNavNode = {
  slug: string;
  menuLabel: string;
  publicPath: string | null;
  isSection: boolean;
  children: ExportNavNode[];
};

export type ExportLinkMode = "live" | "zip-relative";

/** Relative href between two folder paths in the ZIP (each page is …/index.html). */
export function zipRelativeHref(fromSegs: string[], toSegs: string[]): string {
  if (fromSegs.join("/") === toSegs.join("/")) return "index.html";
  const fromDir = fromSegs.length ? fromSegs.join("/") : ".";
  const toFile = toSegs.length
    ? `${toSegs.join("/")}/index.html`
    : "index.html";
  let rel = path.posix.relative(fromDir, toFile);
  if (!rel) return "index.html";
  if (!rel.startsWith(".") && !rel.startsWith("/")) rel = `./${rel}`;
  return rel;
}

function navHref(
  node: ExportNavNode,
  currentSlug: string,
  opts: {
    baseUrl: string;
    linkMode: ExportLinkMode;
    homeSlug: string;
    currentIsHome: boolean;
    pathSegments: string[];
    pathBySlug: Map<string, string[]>;
  }
): string {
  if (opts.linkMode === "zip-relative") {
    if (!node.publicPath && node.isSection) return "#";
    if (!node.publicPath) return "#";
    const toSegs =
      node.slug === opts.homeSlug
        ? []
        : opts.pathBySlug.get(node.slug) || [node.slug];
    return zipRelativeHref(opts.pathSegments, toSegs);
  }
  if (!node.publicPath) return "#";
  if (node.slug === currentSlug) return "index.html";
  if (opts.baseUrl) return `${opts.baseUrl}${node.publicPath}`;
  return "#";
}

function renderHeaderHtml(opts: {
  brand: string;
  currentSlug: string;
  baseUrl: string;
  navTree: ExportNavNode[];
  linkMode: ExportLinkMode;
  homeSlug: string;
  currentIsHome: boolean;
  pathSegments: string[];
  pathBySlug: Map<string, string[]>;
}): string {
  const {
    brand,
    currentSlug,
    baseUrl,
    navTree,
    linkMode,
    homeSlug,
    currentIsHome,
    pathSegments,
    pathBySlug,
  } = opts;
  const hrefOpts = {
    baseUrl,
    linkMode,
    homeSlug,
    currentIsHome,
    pathSegments,
    pathBySlug,
  };
  const brandHref =
    linkMode === "zip-relative"
      ? zipRelativeHref(pathSegments, [])
      : baseUrl
        ? `${baseUrl}/`
        : "index.html";

  const items = (navTree || [])
    .map((node) => {
      if (node.children?.length) {
        const flattenLinks = (nodes: ExportNavNode[], depth: number): string =>
          nodes
            .map((c) => {
              const pad = depth > 0 ? `${"&nbsp;".repeat(depth * 2)}` : "";
              const self =
                c.publicPath
                  ? `<a class="nav-sub" href="${esc(navHref(c, currentSlug, hrefOpts))}">${pad}${esc(c.menuLabel)}</a>`
                  : `<span class="nav-sub" style="color:#94a3b8">${pad}${esc(c.menuLabel)}</span>`;
              const kids = c.children?.length
                ? flattenLinks(c.children, depth + 1)
                : "";
              return self + kids;
            })
            .join("");
        const childLinks = flattenLinks(node.children, 0);
        const top = node.publicPath
          ? `<a class="nav-link" href="${esc(navHref(node, currentSlug, hrefOpts))}">${esc(node.menuLabel)} ▾</a>`
          : `<span class="nav-link nav-muted">${esc(node.menuLabel)} ▾</span>`;
        return `<div class="nav-drop">${top}<div class="nav-menu">${childLinks}</div></div>`;
      }
      if (node.publicPath) {
        return `<a class="nav-link" href="${esc(navHref(node, currentSlug, hrefOpts))}">${esc(node.menuLabel)}</a>`;
      }
      return `<span class="nav-section">${esc(node.menuLabel)}</span>`;
    })
    .join("\n        ");

  return `<header class="site-header">
  <div class="site-header-inner">
    <a class="brand" href="${esc(brandHref)}">${esc(brand)}</a>
    <nav class="site-nav">
        ${items}
    </nav>
  </div>
</header>`;
}

function zoneKey(parentId: string, zone: string) {
  return `${parentId}:${zone}`;
}

function zoneItems(
  data: Data,
  parentId: string,
  zone: string
): ComponentData[] {
  const zones = (data.zones || {}) as Record<string, ComponentData[]>;
  return zones[zoneKey(parentId, zone)] || [];
}

function renderItems(
  items: ComponentData[],
  data: Data,
  opts: ResolveOpts
): string {
  return items.map((item) => blockToHtml(item, data, opts)).filter(Boolean).join("\n");
}

function blockToHtml(
  item: ComponentData,
  data: Data,
  opts: ResolveOpts
): string {
  const p = (item.props || {}) as Record<string, unknown>;
  const pad = esc(p.padding || "16px");
  const id = String(p.id || item.props?.id || "");

  switch (item.type) {
    case "Hero": {
      const img = resolveAssetUrl(p.imageUrl, opts);
      return `<section class="hero" style="padding:${pad};text-align:${esc(p.align || "center")};position:relative;overflow:hidden;background:#fff">
  ${img ? `<div style="position:absolute;inset:0;pointer-events:none"><img src="${esc(img)}" alt="" style="width:100%;height:100%;object-fit:cover;opacity:0.3" /></div>` : ""}
  <div style="position:relative;z-index:1;max-width:56rem;margin:0 auto;padding:0 1rem">
    <h1 style="font-size:2.5rem;font-weight:700;margin:0;color:#0f172a">${esc(textOf(p.title))}</h1>
    ${p.subtitle ? `<p style="color:#64748b;font-size:1.125rem;margin-top:0.75rem">${esc(textOf(p.subtitle))}</p>` : ""}
    ${p.description ? `<p style="color:#475569;margin-top:1rem">${esc(textOf(p.description))}</p>` : ""}
    ${p.ctaLabel ? `<p style="margin-top:1.5rem"><a href="${esc(resolveHref(p.ctaHref, opts))}" class="btn">${esc(textOf(p.ctaLabel))}</a></p>` : ""}
  </div>
</section>`;
    }
    case "Heading": {
      const level = ["h1", "h2", "h3"].includes(String(p.level))
        ? String(p.level)
        : "h2";
      return `<div style="padding:${pad};text-align:${esc(p.align || "left")}"><${level} id="${esc(p.id)}">${esc(textOf(p.text))}</${level}></div>`;
    }
    case "Text":
      return `<div style="padding:${pad};text-align:${esc(p.align || "left")}"><p style="white-space:pre-line;color:#475569">${esc(textOf(p.text))}</p></div>`;
    case "TextBox":
      return `<div style="padding:${pad};max-width:48rem;margin:0 auto">${typeof p.html === "string" ? p.html : esc(textOf(p.html))}</div>`;
    case "Button":
      return `<div style="padding:${pad};text-align:${esc(p.align || "left")}"><a href="${esc(resolveHref(p.href, opts))}" class="btn">${esc(textOf(p.label))}</a></div>`;
    case "CTA":
      return `<section class="block-cta" style="padding:${pad}">
  <h2>${esc(textOf(p.title))}</h2>
  ${p.description ? `<p class="muted">${esc(textOf(p.description))}</p>` : ""}
  <p><a href="${esc(resolveHref(p.buttonHref, opts))}" class="btn">${esc(textOf(p.buttonLabel))}</a></p>
</section>`;
    case "Card": {
      const img = resolveAssetUrl(p.imageUrl, opts);
      return `<div class="block-card-wrap" style="padding:${pad}">
  <a href="${esc(resolveHref(p.href, opts))}" class="block-card">
    ${img ? `<img src="${esc(img)}" alt="${esc(textOf(p.title))}" />` : ""}
    <div class="block-card-body"><h3>${esc(textOf(p.title))}</h3><p>${esc(textOf(p.description))}</p></div>
  </a>
</div>`;
    }
    case "MediaImage": {
      const img = resolveAssetUrl(p.imageUrl, opts);
      return img
        ? `<div style="padding:${pad};text-align:${esc(p.align || "center")}"><img src="${esc(img)}" alt="${esc(textOf(p.alt))}" style="max-width:100%;border-radius:12px" /></div>`
        : "";
    }
    case "MediaVideo": {
      const src = resolveAssetUrl(p.videoUrl, opts);
      if (!src) return "";
      if (/\.(mp4|webm)(\?|$)/i.test(String(p.videoUrl)) || src.includes("assets/")) {
        return `<div style="padding:${pad}"><video src="${esc(src)}" controls style="width:100%;border-radius:12px"></video></div>`;
      }
      return `<div style="padding:${pad}"><iframe src="${esc(src)}" style="width:100%;aspect-ratio:16/9;border:0;border-radius:12px" allowfullscreen></iframe></div>`;
    }
    case "Divider":
      return `<div style="padding:${pad}"><hr style="border:none;border-top:1px ${esc(p.style || "solid")} #e2e8f0" /></div>`;
    case "Space":
      return `<div style="height:${esc(p.size || "24px")}"></div>`;
    case "Stats": {
      const items = Array.isArray(p.items)
        ? (p.items as { label?: string; value?: string }[])
        : [];
      return `<div style="padding:${pad};display:flex;flex-wrap:wrap;gap:24px;justify-content:center">${items
        .map(
          (i) =>
            `<div style="text-align:center"><div style="font-size:1.5rem;font-weight:700">${esc(i.value)}</div><div style="color:#64748b;font-size:0.875rem">${esc(i.label)}</div></div>`
        )
        .join("")}</div>`;
    }
    case "Collapsible":
      return `<div style="padding:${pad}"><details style="border:1px solid #e2e8f0;border-radius:12px;padding:8px 16px;background:#fff"><summary style="font-weight:600;cursor:pointer">${esc(textOf(p.title))}</summary><div style="padding:8px 0;color:#475569;white-space:pre-line">${esc(textOf(p.body))}</div></details></div>`;
    case "Carousel": {
      const images = Array.isArray(p.images)
        ? (p.images as { url?: string; alt?: string }[]).filter((i) => i.url)
        : [];
      return `<div style="padding:${pad};display:flex;gap:12px;overflow-x:auto">${images
        .map((i) => {
          const src = resolveAssetUrl(i.url, opts);
          return `<img src="${esc(src)}" alt="${esc(i.alt)}" style="height:${esc(p.height || "320px")};border-radius:12px;object-fit:cover" />`;
        })
        .join("")}</div>`;
    }
    case "EmbedUrl":
    case "EmbedCode": {
      const src =
        item.type === "EmbedUrl"
          ? String(p.url || "")
          : String(p.code || "").match(/src\s*=\s*["']([^"']+)["']/i)?.[1] ||
            "";
      return src
        ? `<div style="padding:${pad}"><iframe src="${esc(src)}" style="width:100%;height:${esc(p.height || "360px")};border:0;border-radius:12px"></iframe></div>`
        : "";
    }
    case "TableOfContents": {
      const links = Array.isArray(p.links)
        ? (p.links as { label?: string; href?: string }[])
        : [];
      return `<nav style="padding:${pad}"><strong>${esc(textOf(p.title) || "Mục lục")}</strong><ol>${links
        .map(
          (l) =>
            `<li><a href="${esc(resolveHref(l.href, opts))}">${esc(l.label)}</a></li>`
        )
        .join("")}</ol></nav>`;
    }
    case "Columns": {
      const n = Math.min(3, Math.max(1, Number(p.columns) || 1));
      const gap = esc(p.gap || "16px");
      const cols = Array.from({ length: n }, (_, i) => {
        const kids = id ? zoneItems(data, id, `col-${i}`) : [];
        return `<div>${renderItems(kids, data, opts)}</div>`;
      }).join("");
      return `<div style="padding:${pad};display:grid;gap:${gap};grid-template-columns:repeat(${n},minmax(0,1fr));max-width:64rem;margin:0 auto">${cols}</div>`;
    }
    case "Grid": {
      const cols = esc(p.columns || "2");
      const gap = esc(p.gap || "16px");
      const kids = id ? zoneItems(data, id, "grid") : [];
      return `<div style="padding:${pad};display:grid;gap:${gap};grid-template-columns:repeat(${cols},minmax(0,1fr));max-width:64rem;margin:0 auto">${renderItems(kids, data, opts)}</div>`;
    }
    case "Flex": {
      const gap = esc(p.gap || "16px");
      const justify = esc(p.justify || "flex-start");
      const kids = id ? zoneItems(data, id, "flex") : [];
      return `<div style="padding:${pad};display:flex;flex-wrap:wrap;gap:${gap};justify-content:${justify};max-width:64rem;margin:0 auto">${renderItems(kids, data, opts)}</div>`;
    }
    case "Placeholder":
      return `<div style="padding:${pad}"><div style="height:${esc(p.height || "120px")};display:flex;align-items:center;justify-content:center;border:1px dashed #cbd5e1;border-radius:12px;color:#94a3b8">${esc(textOf(p.label) || "…")}</div></div>`;
    case "OrderForm":
      return `<section style="padding:${pad};max-width:36rem;margin:0 auto;background:#fff;border:1px solid #e2e8f0;border-radius:16px">
  <h2 style="margin:0 0 8px">${esc(textOf(p.title) || "Đặt hàng")}</h2>
  ${p.description ? `<p style="color:#64748b;margin:0 0 16px">${esc(textOf(p.description))}</p>` : ""}
  <p style="color:#64748b;font-size:0.875rem;margin:0">Form COD — mở trang Live trên Site Builder để gửi đơn.</p>
</section>`;
    default:
      return `<!-- unsupported: ${esc(item.type)} -->`;
  }
}

/** Build HTML + local asset files for a ZIP (no base64). */
export function puckDataToHtmlBundle(opts: {
  title: string;
  slug: string;
  data: Data;
  baseUrl?: string;
  brand?: string;
  navTree?: ExportNavNode[];
  linkMode?: ExportLinkMode;
  isHome?: boolean;
  homeSlug?: string;
  /** Folder segments for this page in ZIP (empty = site root / home) */
  pathSegments?: string[];
  /** slug → folder segments for relative nav */
  pathBySlug?: Map<string, string[]>;
  /** Shared asset map for multi-page site export */
  assetsOut?: Map<string, Buffer>;
}): { html: string; assets: Map<string, Buffer>; entryName: string } {
  const assets = opts.assetsOut || new Map<string, Buffer>();
  const baseUrl = (opts.baseUrl || "").replace(/\/$/, "");
  const linkMode = opts.linkMode || "live";
  const isHome = Boolean(opts.isHome);
  const homeSlug = opts.homeSlug || opts.slug;
  const pathSegments = opts.pathSegments ?? (isHome ? [] : [opts.slug]);
  const pathBySlug = opts.pathBySlug || new Map<string, string[]>();
  const depth = pathSegments.length;
  const assetPrefix =
    linkMode === "zip-relative"
      ? depth === 0
        ? "./"
        : "../".repeat(depth)
      : "./";
  const resolveOpts: ResolveOpts = { baseUrl, assets, assetPrefix };
  const body = renderItems(opts.data.content || [], opts.data, resolveOpts);
  const header = renderHeaderHtml({
    brand: opts.brand || "Site Builder",
    currentSlug: opts.slug,
    baseUrl,
    navTree: opts.navTree || [],
    linkMode,
    homeSlug,
    currentIsHome: isHome,
    pathSegments,
    pathBySlug,
  });
  const entryName = "index.html";
  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(opts.title)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
      color: #1e293b;
      background: #f8f9fa;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    img, video { max-width: 100%; height: auto; display: block; }
    a { color: #db2777; }
    .site-header {
      position: sticky; top: 0; z-index: 30;
      border-bottom: 1px solid #f1f5f9;
      background: rgba(255,255,255,0.9);
      backdrop-filter: blur(8px);
    }
    .site-header-inner {
      max-width: 64rem; margin: 0 auto;
      display: flex; align-items: center; justify-content: space-between; gap: 1rem;
      padding: 0.75rem 1rem;
    }
    @media (min-width: 640px) { .site-header-inner { padding: 0.75rem 1.5rem; } }
    .brand { font-size: 0.875rem; font-weight: 700; color: #0f172a; text-decoration: none; }
    .site-nav { display: flex; flex-wrap: wrap; align-items: center; gap: 1.25rem; }
    .nav-link { font-size: 0.875rem; font-weight: 500; color: #334155; text-decoration: none; }
    .nav-link:hover { color: #db2777; }
    .nav-muted { color: #334155; font-size: 0.875rem; font-weight: 500; }
    .nav-section { font-size: 0.75rem; font-weight: 600; text-transform: uppercase; letter-spacing: 0.04em; color: #94a3b8; }
    .nav-drop { position: relative; }
    .nav-menu {
      display: none; position: absolute; left: 0; top: 100%;
      min-width: 10rem; padding-top: 0.5rem; z-index: 40;
    }
    .nav-drop:hover .nav-menu { display: block; }
    .nav-menu::before { content: ""; display: block; }
    .nav-sub {
      display: block; padding: 0.5rem 1rem; font-size: 0.875rem; color: #475569;
      text-decoration: none; background: #fff; border: 1px solid #f1f5f9;
    }
    .nav-menu .nav-sub:first-child { border-radius: 0.75rem 0.75rem 0 0; }
    .nav-menu .nav-sub:last-child { border-radius: 0 0 0.75rem 0.75rem; }
    .nav-sub:hover { background: #fdf2f8; color: #db2777; }
    .page-main { min-height: 60vh; }
    .btn {
      display: inline-flex; align-items: center; justify-content: center;
      padding: 0.75rem 1.5rem; border-radius: 999px;
      background: linear-gradient(90deg, #ec4899, #2563eb);
      color: #fff !important; text-decoration: none; font-size: 0.875rem; font-weight: 600;
      box-shadow: 0 4px 6px -1px rgb(0 0 0 / 0.1);
    }
    .block-cta { text-align: center; max-width: 48rem; margin: 0 auto; }
    .block-cta h2 { margin: 0; font-size: 1.5rem; color: #0f172a; }
    .muted { color: #64748b; }
    .block-card-wrap { max-width: 28rem; }
    .block-card {
      display: block; overflow: hidden; border-radius: 1rem;
      border: 1px solid #f1f5f9; background: #fff; text-decoration: none; color: inherit;
      box-shadow: 0 1px 2px rgb(0 0 0 / 0.04);
    }
    .block-card img { width: 100%; aspect-ratio: 4/3; object-fit: cover; }
    .block-card-body { padding: 1rem; }
    .block-card-body h3 { margin: 0 0 0.5rem; font-size: 1.125rem; color: #0f172a; }
    .block-card-body p { margin: 0; font-size: 0.875rem; color: #64748b; }
    .hero { min-height: 12rem; }
  </style>
</head>
<body>
  <!-- exported from Site Builder · slug=${esc(opts.slug)} · open index.html after unzip -->
  ${header}
  <div class="page-main">
${body}
  </div>
</body>
</html>
`;
  return { html, assets, entryName };
}

/** @deprecated use puckDataToHtmlBundle + ZIP */
export function puckDataToHtmlDocument(opts: {
  title: string;
  slug: string;
  data: Data;
  baseUrl?: string;
  brand?: string;
  navTree?: ExportNavNode[];
}): string {
  return puckDataToHtmlBundle(opts).html;
}
