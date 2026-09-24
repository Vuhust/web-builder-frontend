"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  Pencil,
  Eye,
  ExternalLink,
  Copy,
  Trash2,
  ArrowUp,
  ArrowDown,
  FolderTree,
} from "lucide-react";
import { Button } from "@/components/common/Button";
import type { PageItem, ParentOption } from "@/features/pages/types";

type PageRowProps = {
  siteSlug: string;
  page: PageItem;
  busy: boolean;
  depth?: number;
  parentOptions: ParentOption[];
  blockedParentSlugs?: Set<string>;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  onClone: (page: PageItem) => void;
  onRemove: (page: PageItem) => void;
  onToggleNav?: (page: PageItem) => void;
  onMove?: (page: PageItem, dir: -1 | 1) => void;
  onSetParent?: (page: PageItem, parentSlug: string | null) => void;
  onSetHome?: (page: PageItem) => void;
};

export function PageRow({
  siteSlug,
  page,
  busy,
  depth = 0,
  parentOptions,
  blockedParentSlugs,
  canMoveUp,
  canMoveDown,
  onClone,
  onRemove,
  onToggleNav,
  onMove,
  onSetParent,
  onSetHome,
}: PageRowProps) {
  const t = useTranslations();
  const locale = useLocale();
  const dateLocale = locale === "vi" ? "vi-VN" : "en-US";
  const menuSection = Boolean(page.isSection || page.kind === "section");
  const homeSection = Boolean(
    page.isHomeSection || page.kind === "homeSection"
  );
  const section = menuSection;
  const marginLeft = Math.min(depth, 6) * 24;

  return (
    <div
      className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 ${
        depth > 0 ? "border-l-2 border-pink-100" : ""
      }`}
      style={depth > 0 ? { marginLeft } : undefined}
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-lg font-bold text-slate-900">{page.title}</h2>
            {page.isHome ? (
              <span className="rounded-full bg-pink-50 px-2 py-0.5 text-xs font-medium text-pink-700">
                {t("common.home")}
              </span>
            ) : null}
            {homeSection ? (
              <span className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800">
                {t("common.homeSection")}
              </span>
            ) : null}
            {menuSection ? (
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                {t("common.menuSection")}
              </span>
            ) : (
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  page.enabled ? "bg-green-50 text-green-700" : "bg-slate-100 text-slate-500"
                }`}
              >
                {page.enabled ? t("common.public") : t("common.hidden")}
              </span>
            )}
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                page.showInNav !== false
                  ? "bg-blue-50 text-blue-700"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {page.showInNav !== false ? t("common.inMenu") : t("common.hideMenu")}
            </span>
            {page.parentSlug ? (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                {t("common.subpage")}
              </span>
            ) : null}
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {t("pages.menu", { label: page.menuLabel })}
            {page.publicPath ? ` · ${page.publicPath}` : ` · ${t("pages.noUrl")}`}
            {typeof page.sortOrder === "number" ? ` · #${page.sortOrder}` : ""}
          </p>
          <p className="mt-0.5 text-xs text-slate-400">
            {t("pages.updated", {
              date: new Date(page.updatedAt).toLocaleString(dateLocale),
            })}
          </p>
          {!section && !homeSection && onSetParent ? (
            <div className="mt-2 flex items-center gap-2">
              <FolderTree className="h-3.5 w-3.5 text-slate-400" />
              <select
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700"
                value={page.parentSlug || ""}
                disabled={busy}
                onChange={(e) =>
                  onSetParent(page, e.target.value ? e.target.value : null)
                }
              >
                <option value="">{t("pages.rootLevel")}</option>
                {parentOptions
                  .filter((o) => !blockedParentSlugs?.has(o.slug))
                  .map((o) => (
                    <option key={o.slug} value={o.slug}>
                      {t("pages.under", { label: o.label })}
                    </option>
                  ))}
              </select>
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap gap-2">
          {onMove && (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled={busy || !canMoveUp}
                onClick={() => onMove(page, -1)}
                title={t("pages.moveUp")}
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={busy || !canMoveDown}
                onClick={() => onMove(page, 1)}
                title={t("pages.moveDown")}
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </Button>
            </>
          )}
          {onToggleNav && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onToggleNav(page)}
            >
              {page.showInNav !== false ? t("common.hideMenu") : t("common.showMenu")}
            </Button>
          )}
          {!section && !homeSection && onSetHome && !page.isHome && (
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onSetHome(page)}
            >
              {t("common.setHome")}
            </Button>
          )}
          {!section && page.editPath ? (
            <Link href={page.editPath}>
              <Button size="sm" className="inline-flex items-center gap-1.5">
                <Pencil className="h-3.5 w-3.5" />
                {t("common.edit")}
              </Button>
            </Link>
          ) : null}
          {!section && page.previewPath ? (
            <Link href={page.previewPath}>
              <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" />
                {t("common.preview")}
              </Button>
            </Link>
          ) : null}
          {!section && page.publicPath ? (
            <Link href={page.publicPath} target="_blank">
              <Button variant="outline" size="sm" className="inline-flex items-center gap-1.5">
                <ExternalLink className="h-3.5 w-3.5" />
                {t("common.live")}
              </Button>
            </Link>
          ) : null}
          {!section && !homeSection ? (
            <>
              <Button
                variant="outline"
                size="sm"
                disabled
                title={t("common.exportSoon")}
              >
                {t("common.json")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled
                title={t("common.exportSoon")}
              >
                {t("common.html")}
              </Button>
            </>
          ) : null}
          {!section && (
            <Button
              variant="outline"
              size="sm"
              className="inline-flex items-center gap-1.5"
              onClick={() => onClone(page)}
              disabled={busy}
            >
              <Copy className="h-3.5 w-3.5" />
              {t("common.clone")}
            </Button>
          )}
          {page.slug !== "home" && !page.isHome && (
            <Button
              variant="outline"
              size="sm"
              className="inline-flex items-center gap-1.5 text-red-600 hover:bg-red-50"
              onClick={() => onRemove(page)}
              disabled={busy}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
