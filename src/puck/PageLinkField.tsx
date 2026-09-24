"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { apiUrl } from "@/lib/apiBase";

type PageOpt = {
  slug: string;
  title: string;
  menuLabel: string;
  publicPath: string | null;
  parentSlug?: string | null;
  isSection?: boolean;
  kind?: string;
};

type PageLinkFieldProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  label?: string;
  labelKey?: string;
};

/**
 * Link field for Puck blocks: pick a CMS page → `/w/{site}/p/a/b/c` (folder path),
 * or type a custom path / external URL. Never use menu labels as URLs.
 */
export function PageLinkField({
  id,
  value,
  onChange,
  readOnly,
  label,
  labelKey,
}: PageLinkFieldProps) {
  const t = useTranslations();
  const fieldLabel = label || (labelKey ? t(labelKey) : t("link.label"));
  const [pages, setPages] = useState<PageOpt[]>([]);

  const presets = useMemo(
    () => [{ label: t("link.presetAdmin"), href: "/admin/pages" }],
    [t]
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const site =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("site") ||
              "default"
            : "default";
        const res = await fetch(
          apiUrl(`/api/pages?site=${encodeURIComponent(site)}`)
        );
        const json = await res.json();
        if (!json.success || cancelled) return;
        setPages(
          (json.data as PageOpt[]).filter(
            (p) => !p.isSection && p.kind !== "section" && p.publicPath
          )
        );
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const cmsOptions = useMemo(() => {
    return pages
      .slice()
      .sort((a, b) => {
        const ap = a.parentSlug || "";
        const bp = b.parentSlug || "";
        if (ap !== bp) return ap.localeCompare(bp);
        return (a.menuLabel || a.title).localeCompare(b.menuLabel || b.title);
      })
      .map((p) => {
        const indent = p.parentSlug ? "↳ " : "";
        return {
          href: p.publicPath!,
          label: `${indent}${p.menuLabel || p.title} (${p.publicPath})`,
        };
      });
  }, [pages]);

  const selectValue = useMemo(() => {
    if (!value) return "";
    if (presets.some((p) => p.href === value)) return value;
    if (cmsOptions.some((p) => p.href === value)) return value;
    return "__custom__";
  }, [value, cmsOptions, presets]);

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-xs font-medium text-slate-600">
        {fieldLabel}
      </label>
      <select
        id={id}
        disabled={readOnly}
        className="w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-sm text-slate-800"
        value={selectValue === "__custom__" ? "__custom__" : value || ""}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "__custom__") {
            if (
              !value ||
              presets.some((p) => p.href === value) ||
              cmsOptions.some((p) => p.href === value)
            ) {
              onChange("");
            }
            return;
          }
          onChange(v);
        }}
      >
        <option value="">{t("link.pick")}</option>
        <optgroup label={t("link.fixed")}>
          {presets.map((p) => (
            <option key={p.href} value={p.href}>
              {p.label} ({p.href})
            </option>
          ))}
        </optgroup>
        <optgroup label={t("link.cms")}>
          {cmsOptions.map((p) => (
            <option key={p.href} value={p.href}>
              {p.label}
            </option>
          ))}
        </optgroup>
        <option value="__custom__">{t("link.custom")}</option>
      </select>

      {(selectValue === "__custom__" || selectValue === "") && (
        <input
          type="text"
          disabled={readOnly}
          value={value || ""}
          onChange={(e) => onChange(e.target.value.trim())}
          placeholder={t("link.placeholder")}
          className="w-full rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
        />
      )}

      <p className="text-[11px] leading-snug text-slate-400">{t("link.hint")}</p>
    </div>
  );
}

export function pageLinkField(labelKey?: string) {
  return {
    type: "custom" as const,
    label: " ",
    render: ({
      id,
      value,
      onChange,
      readOnly,
    }: {
      id: string;
      value: string;
      onChange: (value: string) => void;
      readOnly?: boolean;
    }) => (
      <PageLinkField
        id={id}
        value={typeof value === "string" ? value : ""}
        onChange={onChange}
        readOnly={readOnly}
        labelKey={labelKey}
      />
    ),
  };
}
