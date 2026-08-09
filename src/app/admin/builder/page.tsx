"use client";

import { memo, useCallback, useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Puck,
  blocksPlugin,
  fieldsPlugin,
  outlinePlugin,
  type Data,
} from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { puckConfig } from "@/puck/config";
import { PreviewFileDrop } from "@/puck/PreviewFileDrop";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { useLocale, useTranslations } from "next-intl";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";

type PagePayload = {
  title: string;
  menuLabel: string;
  enabled: boolean;
  data: Data;
  updatedAt?: string;
  publicPath?: string;
};

/** Idle time before autosave — avoid saving mid-edit. */
const AUTO_SAVE_IDLE_MS = 3000;

const puckPlugins = [blocksPlugin(), fieldsPlugin(), outlinePlugin()];

/**
 * Isolated from toolbar status updates. Re-rendering Puck while typing
 * remounts contentEditable and kicks the user out of the field.
 */
const BuilderCanvas = memo(function BuilderCanvas({
  siteSlug,
  slug,
  data,
  title,
  publicPath,
  onChange,
  onPublish,
}: {
  siteSlug: string;
  slug: string;
  data: Data;
  title: string;
  publicPath: string;
  onChange: (data: Data) => void;
  onPublish: (data: Data) => void;
}) {
  return (
    <div className="min-h-0 flex-1">
      <Puck
        key={`${siteSlug}:${slug}`}
        config={puckConfig}
        data={data}
        onChange={onChange}
        onPublish={onPublish}
        plugins={puckPlugins}
        overrides={{
          preview: ({ children }) => (
            <PreviewFileDrop>{children}</PreviewFileDrop>
          ),
        }}
        headerTitle={title}
        headerPath={publicPath}
        height="100%"
        iframe={{ enabled: false }}
      />
    </div>
  );
});

function BuilderInner() {
  const t = useTranslations();
  const locale = useLocale();
  const dateLocale = locale === "vi" ? "vi-VN" : "en-US";
  const searchParams = useSearchParams();
  const slug = searchParams.get("page") || "home";
  const siteSlug = searchParams.get("site") || "default";
  const siteQ = `site=${encodeURIComponent(siteSlug)}`;
  const pagesHref = `/admin/pages?${siteQ}`;
  const apiPage = `/api/pages/${slug}?${siteQ}`;
  const exportBase = `/api/pages/${slug}/export?${siteQ}`;

  const [pageMeta, setPageMeta] = useState<Omit<PagePayload, "data"> | null>(
    null
  );
  // Only set when loading a page — do NOT feed every keystroke back into <Puck data>.
  const [data, setData] = useState<Data | null>(null);
  const dataRef = useRef<Data | null>(null);
  const [menuLabel, setMenuLabel] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [autoSave, setAutoSave] = useState(true);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const metaRef = useRef({ menuLabel, enabled });
  const autoSaveRef = useRef(autoSave);
  const persistInFlight = useRef(false);
  const needsResave = useRef(false);

  useEffect(() => {
    metaRef.current = { menuLabel, enabled };
  }, [menuLabel, enabled]);

  useEffect(() => {
    autoSaveRef.current = autoSave;
  }, [autoSave]);

  const persist = useCallback(
    async (nextData: Data, silent = false) => {
      if (persistInFlight.current) {
        if (silent) {
          needsResave.current = true;
          dataRef.current = nextData;
        }
        return;
      }
      persistInFlight.current = true;
      if (!silent) {
        setSaving(true);
        setError("");
      }
      try {
        const { menuLabel: label, enabled: isEnabled } = metaRef.current;
        const res = await fetch(apiPage, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            data: nextData,
            menuLabel: label,
            enabled: isEnabled,
            title: (nextData.root as { props?: { title?: string } })?.props
              ?.title,
          }),
        });
        const text = await res.text();
        let json: {
          success?: boolean;
          message?: string;
          data?: PagePayload & { updatedAt?: string; publicPath?: string };
        };
        try {
          json = JSON.parse(text);
        } catch {
          throw new Error(
            res.ok ? t("builder.saveFailed") : `Save failed (${res.status})`
          );
        }
        if (!json.success) throw new Error(json.message || "Save failed");

        // Silent autosave: only status text — never setData / remount Puck.
        if (silent) {
          setStatus(
            t("builder.autoSaved", {
              time: new Date(
                json.data!.updatedAt!
              ).toLocaleTimeString(dateLocale),
            })
          );
        } else {
          setPageMeta((prev) =>
            prev
              ? {
                  ...prev,
                  updatedAt: json.data?.updatedAt,
                  menuLabel: label,
                  enabled: isEnabled,
                  publicPath: json.data?.publicPath,
                }
              : prev
          );
          setStatus(
            t("builder.published", {
              time: new Date(
                json.data!.updatedAt!
              ).toLocaleString(dateLocale),
            })
          );
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : t("builder.saveFailed"));
      } finally {
        persistInFlight.current = false;
        if (!silent) setSaving(false);
        if (silent && needsResave.current && autoSaveRef.current) {
          needsResave.current = false;
          if (saveTimer.current) clearTimeout(saveTimer.current);
          saveTimer.current = setTimeout(() => {
            const latest = dataRef.current;
            if (latest) void persist(latest, true);
          }, AUTO_SAVE_IDLE_MS);
        }
      }
    },
    [apiPage, t, dateLocale]
  );

  const handleChange = useCallback(
    (next: Data) => {
      dataRef.current = next;
      if (!autoSaveRef.current) return;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      saveTimer.current = setTimeout(() => {
        const latest = dataRef.current;
        if (latest) void persist(latest, true);
      }, AUTO_SAVE_IDLE_MS);
    },
    [persist]
  );

  const handlePublish = useCallback(
    (next: Data) => {
      dataRef.current = next;
      if (saveTimer.current) clearTimeout(saveTimer.current);
      void persist(next, false);
    },
    [persist]
  );

  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Array.from(e.dataTransfer?.types || []).includes("Files");

    const cancelFileNav = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };

    window.addEventListener("dragover", cancelFileNav);
    window.addEventListener("drop", cancelFileNav);
    return () => {
      window.removeEventListener("dragover", cancelFileNav);
      window.removeEventListener("drop", cancelFileNav);
    };
  }, []);

  useEffect(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setData(null);
    dataRef.current = null;
    setPageMeta(null);
    setError("");
    setStatus("");
    fetch(apiPage)
      .then(async (r) => {
        const text = await r.text();
        try {
          return JSON.parse(text) as {
            success: boolean;
            message?: string;
            data: PagePayload & { data: Data };
          };
        } catch {
          throw new Error(
            r.ok ? t("builder.loadFailed") : `Load failed (${r.status})`
          );
        }
      })
      .then((json) => {
        if (!json.success) throw new Error(json.message || "Load failed");
        setPageMeta({
          title: json.data.title,
          menuLabel: json.data.menuLabel,
          enabled: json.data.enabled,
          updatedAt: json.data.updatedAt,
          publicPath: json.data.publicPath,
        });
        dataRef.current = json.data.data;
        setData(json.data.data);
        setMenuLabel(json.data.menuLabel);
        setEnabled(json.data.enabled);
      })
      .catch((err: Error) => setError(err.message));
  }, [slug, apiPage, t]);

  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  const publicPath = pageMeta?.publicPath || `/w/${siteSlug}/p/${slug}`;

  if (error && !data) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8">
        <p className="text-red-500">{error}</p>
      </div>
    );
  }

  if (!data || !pageMeta) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8 text-slate-500">
        {t("builder.loading")}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[100] flex flex-col bg-white">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-slate-200 bg-white px-4">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href={pagesHref}
            className="text-sm font-medium text-slate-600 hover:text-primary-600"
          >
            {t("builder.pages")}
          </Link>
          <span className="truncate text-sm font-bold text-slate-900">
            {t("builder.edit", { title: pageMeta.title || slug })}
          </span>
          {status && (
            <span className="truncate text-xs text-green-600">{status}</span>
          )}
          {error && (
            <span className="truncate text-xs text-red-500">{error}</span>
          )}
          {saving && (
            <span className="text-xs text-slate-400">{t("builder.saving")}</span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <LocaleSwitcher className="text-[11px]" />
          <Link
            href="/admin/media"
            className="rounded-full bg-pink-50 px-3 py-1.5 text-sm font-semibold text-pink-700 hover:bg-pink-100"
          >
            {t("builder.media")}
          </Link>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={autoSave}
              onChange={(e) => setAutoSave(e.target.checked)}
              className="accent-primary-500"
            />
            {t("builder.autoSave")}
          </label>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="accent-primary-500"
            />
            {t("builder.enabled")}
          </label>
          <Input
            value={menuLabel}
            onChange={(e) => setMenuLabel(e.target.value)}
            className="!w-36 !py-1.5 !text-xs"
            placeholder={t("builder.menuLabel")}
          />
          <Link href={`/admin/preview/${slug}?${siteQ}`} target="_blank">
            <Button type="button" variant="outline" size="sm">
              {t("common.preview")}
            </Button>
          </Link>
          <Link href={publicPath} target="_blank">
            <Button type="button" variant="outline" size="sm">
              {t("common.live")}
            </Button>
          </Link>
          <a href={`${exportBase}&format=json`}>
            <Button type="button" variant="outline" size="sm">
              {t("common.json")}
            </Button>
          </a>
          <a href={`${exportBase}&format=html`}>
            <Button type="button" size="sm">
              {t("common.html")}
            </Button>
          </a>
        </div>
      </div>

      <BuilderCanvas
        siteSlug={siteSlug}
        slug={slug}
        data={data}
        title={pageMeta.title || slug}
        publicPath={publicPath}
        onChange={handleChange}
        onPublish={handlePublish}
      />
    </div>
  );
}

function BuilderFallback() {
  const t = useTranslations();
  return (
    <div className="flex min-h-screen items-center justify-center text-slate-500">
      {t("builder.loading")}
    </div>
  );
}

export default function AdminBuilderPage() {
  return (
    <Suspense fallback={<BuilderFallback />}>
      <BuilderInner />
    </Suspense>
  );
}
