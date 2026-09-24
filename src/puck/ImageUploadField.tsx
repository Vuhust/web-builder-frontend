"use client";

import { useCallback, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Loader2, Trash2, Upload } from "lucide-react";
import { apiFetch } from "@/lib/apiBase";

type ImageUploadFieldProps = {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  readOnly?: boolean;
  label?: string;
  /** next-intl key, e.g. field.heroImage */
  labelKey?: string;
  accept?: string;
};

async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await apiFetch("/api/upload", { method: "POST", body });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Upload failed");
  return json.data.url as string;
}

export function ImageUploadField({
  id,
  value,
  onChange,
  readOnly,
  label,
  labelKey,
  accept = "image/*,video/mp4,video/webm",
}: ImageUploadFieldProps) {
  const t = useTranslations();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fieldLabel =
    label || (labelKey ? t(labelKey) : t("upload.image"));

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file || readOnly) return;
      setLoading(true);
      setError("");
      try {
        const url = await uploadFile(file);
        onChange(url);
      } catch (err) {
        setError(err instanceof Error ? err.message : t("upload.failed"));
      } finally {
        setLoading(false);
      }
    },
    [onChange, readOnly, t]
  );

  return (
    <div className="space-y-2" data-puck-upload-field>
      <p className="text-xs font-medium text-slate-700">{fieldLabel}</p>

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!readOnly) setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!readOnly) setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!readOnly) inputRef.current?.click();
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-3 py-5 text-center transition ${
          dragging
            ? "border-pink-500 bg-pink-50"
            : "border-slate-300 bg-white hover:border-pink-400 hover:bg-pink-50/40"
        } ${readOnly ? "pointer-events-none opacity-60" : ""}`}
      >
        {loading ? (
          <Loader2 className="h-6 w-6 animate-spin text-pink-600" />
        ) : (
          <Upload className="h-6 w-6 text-slate-400" />
        )}
        <p className="mt-2 text-xs font-semibold text-slate-700">
          {loading ? t("canvas.uploading") : t("upload.dragDrop")}
        </p>
        <p className="mt-1 text-[10px] text-slate-400">{t("upload.orClick")}</p>
        <input
          id={id}
          ref={inputRef}
          type="file"
          accept={accept}
          className="hidden"
          disabled={readOnly || loading}
          onChange={(e) => {
            e.stopPropagation();
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {value ? (
        <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
          {/\.(mp4|webm)$/i.test(value) ? (
            <video src={value} className="max-h-40 w-full object-cover" controls />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="max-h-40 w-full object-cover" />
          )}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 px-2 py-1.5">
            <p className="truncate text-[10px] text-slate-500">{value}</p>
            {!readOnly && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onChange("");
                }}
                className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      ) : null}

      <input
        type="text"
        value={value || ""}
        readOnly={readOnly}
        placeholder={t("upload.pasteUrl")}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-md border border-slate-200 px-2 py-1.5 text-xs"
      />

      {error ? <p className="text-[11px] text-red-500">{error}</p> : null}
    </div>
  );
}

export function imageUploadField(labelKey = "upload.image") {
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
      <ImageUploadField
        id={id}
        value={typeof value === "string" ? value : ""}
        onChange={onChange}
        readOnly={readOnly}
        labelKey={labelKey}
      />
    ),
  };
}
