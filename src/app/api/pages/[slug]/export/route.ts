import { NextRequest, NextResponse } from "next/server";
import JSZip from "jszip";
import {
  buildNavTree,
  exportPageJson,
  getPage,
  getSite,
  listPages,
} from "@/lib/db";
import { puckDataToHtmlBundle } from "@/lib/exportHtml";
import { APP_NAME } from "@/lib/constants";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

function requireSite(request: NextRequest): string | NextResponse {
  const site = request.nextUrl.searchParams.get("site");
  if (!site) {
    return NextResponse.json(
      { success: false, message: "Missing ?site=" },
      { status: 400 }
    );
  }
  if (!getSite(site)) {
    return NextResponse.json(
      { success: false, message: "Website not found" },
      { status: 404 }
    );
  }
  return site;
}

export async function GET(request: NextRequest, context: Ctx) {
  const siteOrErr = requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  const format = request.nextUrl.searchParams.get("format") || "json";

  if (format === "json") {
    const payload = exportPageJson(siteSlug, slug);
    if (!payload) {
      return NextResponse.json(
        { success: false, message: "Page not found" },
        { status: 404 }
      );
    }
    const body = JSON.stringify(payload, null, 2);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${siteSlug}-${slug}.json"`,
      },
    });
  }

  // html | zip → ZIP with index.html + assets/* (plain files, no base64)
  if (format === "html" || format === "zip") {
    const page = getPage(siteSlug, slug);
    if (!page || page.isSection) {
      return NextResponse.json(
        { success: false, message: "Page not found" },
        { status: 404 }
      );
    }

    const navTree = buildNavTree(siteSlug, listPages(siteSlug));
    const homeSlug =
      listPages(siteSlug).find((p) => p.isHome)?.slug || "home";

    const { html, assets, entryName } = puckDataToHtmlBundle({
      title: page.title,
      slug: page.slug,
      isHome: page.isHome,
      homeSlug,
      data: page.data,
      baseUrl: request.nextUrl.origin,
      brand: APP_NAME,
      navTree,
      linkMode: "live",
    });

    const zip = new JSZip();
    const folder = zip.folder(slug) || zip;
    folder.file(entryName, html);
    for (const [zipPath, buf] of assets) {
      folder.file(zipPath, buf);
    }

    const zipBuf = await zip.generateAsync({
      type: "nodebuffer",
      compression: "DEFLATE",
      compressionOptions: { level: 6 },
    });

    return new NextResponse(new Uint8Array(zipBuf), {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="${siteSlug}-${slug}.zip"`,
      },
    });
  }

  return NextResponse.json(
    { success: false, message: "format must be json or html (zip)" },
    { status: 400 }
  );
}
