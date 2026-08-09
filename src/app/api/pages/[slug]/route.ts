import { NextRequest, NextResponse } from "next/server";
import {
  getPage,
  savePage,
  deletePage,
  updatePageMeta,
  getSite,
  pageAdminPaths,
  pagePublicPath,
} from "@/lib/db";
import type { Data } from "@puckeditor/core";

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
  const page = getPage(siteSlug, slug);
  if (!page) {
    return NextResponse.json(
      { success: false, message: "Page not found" },
      { status: 404 }
    );
  }
  return NextResponse.json({
    success: true,
    data: {
      ...page,
      publicPath: pagePublicPath(siteSlug, page),
    },
  });
}

export async function PUT(request: NextRequest, context: Ctx) {
  const siteOrErr = requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  const body = await request.json();
  const data = body.data as Data | undefined;

  if (!data || !Array.isArray(data.content)) {
    return NextResponse.json(
      { success: false, message: "Invalid Puck data" },
      { status: 400 }
    );
  }

  try {
    const page = savePage(siteSlug, slug, {
      data,
      title: body.title,
      menuLabel: body.menuLabel,
      enabled: body.enabled,
      showInNav: body.showInNav,
      sortOrder: body.sortOrder,
    });
    return NextResponse.json({
      success: true,
      data: {
        ...page,
        publicPath: pagePublicPath(siteSlug, page),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Save failed",
      },
      { status: 404 }
    );
  }
}

/** Meta-only update (nav visibility / labels) without Puck body. */
export async function PATCH(request: NextRequest, context: Ctx) {
  const siteOrErr = requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  try {
    const body = await request.json();
    const page = updatePageMeta(siteSlug, slug, {
      title: body.title,
      menuLabel: body.menuLabel,
      enabled: body.enabled,
      showInNav: body.showInNav,
      sortOrder: body.sortOrder,
      parentSlug: body.parentSlug,
      isSection: body.isSection,
      isHome: body.isHome,
    });
    return NextResponse.json({
      success: true,
      data: {
        ...page,
        ...pageAdminPaths(siteSlug, page),
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Update failed",
      },
      { status: 404 }
    );
  }
}

export async function DELETE(request: NextRequest, context: Ctx) {
  const siteOrErr = requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  try {
    const ok = deletePage(siteSlug, slug);
    if (!ok) {
      return NextResponse.json(
        { success: false, message: "Page not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Delete failed",
      },
      { status: 400 }
    );
  }
}
