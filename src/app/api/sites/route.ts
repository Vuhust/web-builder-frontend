import { NextRequest, NextResponse } from "next/server";
import {
  countPages,
  createSite,
  listSites,
  publicHomePath,
} from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const sites = listSites().map((s) => ({
    ...s,
    pageCount: countPages(s.slug),
    homePath: publicHomePath(s.slug),
    pagesAdminPath: `/admin/pages?site=${encodeURIComponent(s.slug)}`,
  }));
  return NextResponse.json({ success: true, data: sites });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const site = createSite({
      slug: String(body.slug || ""),
      name: String(body.name || ""),
    });
    return NextResponse.json({
      success: true,
      data: {
        ...site,
        pageCount: countPages(site.slug),
        homePath: publicHomePath(site.slug),
        pagesAdminPath: `/admin/pages?site=${encodeURIComponent(site.slug)}`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Create failed",
      },
      { status: 400 }
    );
  }
}
