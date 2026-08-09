import { NextRequest, NextResponse } from "next/server";
import {
  getPage,
  savePage,
  deletePage,
  updatePageMeta,
  getSite,
  pageAdminPaths,
  pagePublicPath,
  listPages,
} from "@/lib/db";
import type { Data } from "@puckeditor/core";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ slug: string }> };

async function requireSite(
  request: NextRequest
): Promise<string | NextResponse> {
  const site = request.nextUrl.searchParams.get("site");
  if (!site) {
    return NextResponse.json(
      { success: false, message: "Missing ?site=" },
      { status: 400 }
    );
  }
  if (!(await getSite(site))) {
    return NextResponse.json(
      { success: false, message: "Website not found" },
      { status: 404 }
    );
  }
  return site;
}

export async function GET(request: NextRequest, context: Ctx) {
  const siteOrErr = await requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  const page = await getPage(siteSlug, slug);
  if (!page) {
    return NextResponse.json(
      { success: false, message: "Page not found" },
      { status: 404 }
    );
  }
  const all = await listPages(siteSlug);
  return NextResponse.json({
    success: true,
    data: {
      ...page,
      publicPath: pagePublicPath(siteSlug, page, all),
    },
  });
}

export async function PUT(request: NextRequest, context: Ctx) {
  const siteOrErr = await requireSite(request);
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
    const page = await savePage(siteSlug, slug, {
      data,
      title: body.title,
      menuLabel: body.menuLabel,
      enabled: body.enabled,
      showInNav: body.showInNav,
      sortOrder: body.sortOrder,
    });
    const all = await listPages(siteSlug);
    return NextResponse.json({
      success: true,
      data: {
        ...page,
        publicPath: pagePublicPath(siteSlug, page, all),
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

export async function PATCH(request: NextRequest, context: Ctx) {
  const siteOrErr = await requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  try {
    const body = await request.json();
    const page = await updatePageMeta(siteSlug, slug, {
      title: body.title,
      menuLabel: body.menuLabel,
      enabled: body.enabled,
      showInNav: body.showInNav,
      sortOrder: body.sortOrder,
      parentSlug: body.parentSlug,
      isSection: body.isSection,
      isHome: body.isHome,
    });
    const all = await listPages(siteSlug);
    return NextResponse.json({
      success: true,
      data: {
        ...page,
        ...pageAdminPaths(siteSlug, page, all),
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
  const siteOrErr = await requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;
  const { slug } = await context.params;
  try {
    const ok = await deletePage(siteSlug, slug);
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
