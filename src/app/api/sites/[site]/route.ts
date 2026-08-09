import { NextRequest, NextResponse } from "next/server";
import {
  countPages,
  deleteSite,
  getSite,
  publicHomePath,
  updateSite,
} from "@/lib/db";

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
  return NextResponse.json({
    success: true,
    data: {
      ...site,
      pageCount: await countPages(site.slug),
      homePath: publicHomePath(site.slug),
      pagesAdminPath: `/admin/pages?site=${encodeURIComponent(site.slug)}`,
    },
  });
}

export async function PATCH(request: NextRequest, context: Ctx) {
  const { site: siteSlug } = await context.params;
  try {
    const body = await request.json();
    const site = await updateSite(siteSlug, { name: body.name });
    return NextResponse.json({
      success: true,
      data: {
        ...site,
        pageCount: await countPages(site.slug),
        homePath: publicHomePath(site.slug),
        pagesAdminPath: `/admin/pages?site=${encodeURIComponent(site.slug)}`,
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Update failed",
      },
      { status: 400 }
    );
  }
}

export async function DELETE(_request: NextRequest, context: Ctx) {
  const { site: siteSlug } = await context.params;
  try {
    const ok = await deleteSite(siteSlug);
    if (!ok) {
      return NextResponse.json(
        { success: false, message: "Website not found" },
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
