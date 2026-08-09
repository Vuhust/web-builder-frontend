"use client";

import { useTranslations } from "next-intl";
import { PageRow } from "@/features/pages/components/PageRow";
import type { OrderedRow, PageItem, ParentOption } from "@/features/pages/types";

type PagesListProps = {
  siteSlug: string;
  sitePages: PageItem[];
  orderedSite: OrderedRow[];
  parentOptions: ParentOption[];
  busy: boolean;
  blockedParentsFor: (slug: string) => Set<string>;
  onClone: (page: PageItem) => void;
  onRemove: (page: PageItem) => void;
  onToggleNav: (page: PageItem) => void;
  onMove: (page: PageItem, dir: -1 | 1) => void;
  onSetParent: (page: PageItem, parentSlug: string | null) => void;
  onSetHome: (page: PageItem) => void;
};

export function PagesList({
  siteSlug,
  sitePages,
  orderedSite,
  parentOptions,
  busy,
  blockedParentsFor,
  onClone,
  onRemove,
  onToggleNav,
  onMove,
  onSetParent,
  onSetHome,
}: PagesListProps) {
  const t = useTranslations();

  return (
    <section className="mt-10">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
        {t("pages.sitePages", { count: sitePages.length })}
      </h2>
      <div className="mt-3 space-y-3">
        {orderedSite.map(({ page, depth }, i) => (
          <PageRow
            key={page.slug}
            siteSlug={siteSlug}
            page={page}
            busy={busy}
            depth={depth}
            parentOptions={parentOptions}
            blockedParentSlugs={blockedParentsFor(page.slug)}
            canMoveUp={i > 0}
            canMoveDown={i < orderedSite.length - 1}
            onClone={onClone}
            onRemove={onRemove}
            onToggleNav={onToggleNav}
            onMove={onMove}
            onSetParent={onSetParent}
            onSetHome={onSetHome}
          />
        ))}
        {!sitePages.length && (
          <p className="py-8 text-center text-sm text-slate-500">{t("pages.empty")}</p>
        )}
      </div>
    </section>
  );
}
