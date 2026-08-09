"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import type { ParentOption, TemplateOpt } from "@/features/pages/types";

type PageCreateFormProps = {
  cloneFrom: string | null;
  title: string;
  slug: string;
  menuLabel: string;
  parentSlug: string;
  isSection: boolean;
  template: string;
  templates: TemplateOpt[];
  parentOptions: ParentOption[];
  busy: boolean;
  error: string;
  onTitleChange: (value: string) => void;
  onSlugChange: (value: string) => void;
  onMenuLabelChange: (value: string) => void;
  onParentSlugChange: (value: string) => void;
  onSectionChange: (checked: boolean) => void;
  onTemplateChange: (value: string) => void;
  onSubmit: () => void;
  onCancel: () => void;
};

export function PageCreateForm({
  cloneFrom,
  title,
  slug,
  menuLabel,
  parentSlug,
  isSection,
  template,
  templates,
  parentOptions,
  busy,
  error,
  onTitleChange,
  onSlugChange,
  onMenuLabelChange,
  onParentSlugChange,
  onSectionChange,
  onTemplateChange,
  onSubmit,
  onCancel,
}: PageCreateFormProps) {
  const t = useTranslations();
  const formTitle = cloneFrom
    ? t("pages.formClone", { slug: cloneFrom })
    : t("pages.formNew");

  return (
    <div className="mt-8 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
      <h2 className="text-lg font-bold text-slate-900">{formTitle}</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t("pages.fieldTitle")}
          </label>
          <Input
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            placeholder={t("pages.titlePlaceholder")}
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t("pages.fieldSlug")}
          </label>
          <Input
            value={slug}
            onChange={(e) => onSlugChange(e.target.value)}
            placeholder={t("pages.slugPlaceholder")}
          />
          <p className="mt-1 text-[11px] text-slate-400">
            {isSection
              ? t("pages.sectionNoUrl")
              : t("pages.livePath", { slug: slug || "..." })}
          </p>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-slate-600">
            {t("pages.fieldMenu")}
          </label>
          <Input
            value={menuLabel}
            onChange={(e) => onMenuLabelChange(e.target.value)}
            placeholder={t("pages.menuPlaceholder")}
          />
        </div>
        {!cloneFrom && (
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4">
            <label className="inline-flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={isSection}
                onChange={(e) => onSectionChange(e.target.checked)}
              />
              {t("pages.sectionCheck")}
            </label>
          </div>
        )}
        {!isSection && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              {t("pages.fieldParent")}
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              value={parentSlug}
              onChange={(e) => onParentSlugChange(e.target.value)}
            >
              <option value="">{t("pages.rootLevel")}</option>
              {parentOptions.map((o) => (
                <option key={o.slug} value={o.slug}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        )}
        {!cloneFrom && !isSection && templates.length > 0 && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-600">
              {t("pages.fieldTemplate")}
            </label>
            <select
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
              value={template}
              onChange={(e) => onTemplateChange(e.target.value)}
            >
              {templates.map((tpl) => (
                <option key={tpl.id} value={tpl.id}>
                  {t.has(`template.${tpl.id}`)
                    ? t(`template.${tpl.id}`)
                    : `${tpl.label} — ${tpl.description}`}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
      {error ? <p className="mt-3 text-sm text-red-500">{error}</p> : null}
      <div className="mt-4 flex gap-2">
        <Button onClick={onSubmit} disabled={busy || !slug}>
          {busy
            ? t("pages.creating")
            : cloneFrom
              ? t("pages.cloneEdit")
              : isSection
                ? t("pages.createSection")
                : t("pages.createEdit")}
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={busy}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}
