import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import {
  buildNavTree,
  getSite,
  listPages,
  getPage,
  pathSegmentsFromPages,
} from "@/lib/db";
import { puckDataToHtmlBundle } from "@/lib/exportHtml";
import { APP_NAME } from "@/lib/constants";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ site: string }> };

export async function GET(_request: NextRequest, context: Ctx) {
  const { site: siteSlug } = await context.params;
  const site = await getSite(siteSlug);
  if (!site) {
    return NextResponse.json(
      { success: false, message: "Website not found" },
      { status: 404 }
    );
  }

  const allPages = await listPages(siteSlug);
  const pages = allPages.filter((p) => !p.isSection && p.enabled);
  if (!pages.length) {
    return NextResponse.json(
      { success: false, message: "Website has no pages to export" },
      { status: 400 }
    );
  }

  const homeMeta = pages.find((p) => p.isHome) || pages[0];
  const homeSlug = homeMeta.slug;
  const navTree = await buildNavTree(siteSlug, allPages);

  const pathBySlug = new Map<string, string[]>();
  for (const meta of pages) {
    pathBySlug.set(
      meta.slug,
      meta.isHome || meta.slug === homeSlug
        ? []
        : pathSegmentsFromPages(allPages, meta.slug)
    );
  }

  const zip = new JSZip();
  const root = zip.folder(siteSlug) || zip;
  const sharedAssets = new Map<string, Buffer>();

  for (const meta of pages) {
    const page = await getPage(siteSlug, meta.slug);
    if (!page || page.isSection) continue;

    const isHome = page.isHome || page.slug === homeSlug;
    const pathSegments = pathBySlug.get(page.slug) || [];

    const { html } = puckDataToHtmlBundle({
      title: page.title,
      slug: page.slug,
      isHome,
      homeSlug,
      data: page.data,
      brand: site.name || APP_NAME,
      navTree,
      linkMode: "zip-relative",
      pathSegments,
      pathBySlug,
      assetsOut: sharedAssets,
    });

    if (isHome || pathSegments.length === 0) {
      root.file("index.html", html);
    } else {
      const folderPath = pathSegments.join("/");
      root.folder(folderPath)?.file("index.html", html);
    }
  }

  for (const [zipPath, buf] of sharedAssets) {
    root.file(zipPath, buf);
  }

  const zipBuf = await zip.generateAsync({
    type: "nodebuffer",
    compression: "DEFLATE",
    compressionOptions: { level: 6 },
  });

  return new NextResponse(new Uint8Array(zipBuf), {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${siteSlug}-site.zip"`,
    },
  });
}
