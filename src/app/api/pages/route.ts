import { NextRequest, NextResponse } from "next/server";
import {
  listPages,
  createPage,
  reorderPages,
  buildNavTree,
  LAYOUT_TEMPLATES,
  getSite,
  pageAdminPaths,
  type LayoutTemplateId,
} from "@/lib/db";

export const dynamic = "force-dynamic";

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

export async function GET(request: NextRequest) {
  const siteOrErr = await requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;

  const raw = await listPages(siteSlug);
  const pages = raw.map((p) => ({
    ...p,
    kind: p.isSection ? "section" : "site",
    ...pageAdminPaths(siteSlug, p, raw),
  }));
  return NextResponse.json({
    success: true,
    data: pages,
    siteSlug,
    navTree: await buildNavTree(siteSlug, raw),
    templates: LAYOUT_TEMPLATES,
  });
}

export async function POST(request: NextRequest) {
  const siteOrErr = await requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;

  try {
    const body = await request.json();
    const template = body.template as LayoutTemplateId | undefined;
    const page = await createPage({
      siteSlug,
      slug: body.slug,
      title: body.title,
      menuLabel: body.menuLabel,
      enabled: body.enabled,
      showInNav: body.showInNav,
      parentSlug: body.parentSlug ?? null,
      isSection: Boolean(body.isSection),
      template,
      cloneFrom: body.cloneFrom,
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
        message: err instanceof Error ? err.message : "Create failed",
      },
      { status: 400 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  const siteOrErr = await requireSite(request);
  if (siteOrErr instanceof NextResponse) return siteOrErr;
  const siteSlug = siteOrErr;

  try {
    const body = await request.json();
    if (!Array.isArray(body.order)) {
      return NextResponse.json(
        { success: false, message: "order must be string[]" },
        { status: 400 }
      );
    }
    await reorderPages(siteSlug, body.order.map(String));
    return NextResponse.json({
      success: true,
      data: await listPages(siteSlug),
    });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Reorder failed",
      },
      { status: 400 }
    );
  }
}
