"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { registerOverlayPortal, useGetPuck } from "@puckeditor/core";
import { useTranslations } from "next-intl";
import { Loader2, Upload } from "lucide-react";
import { apiFetch } from "@/lib/apiBase";

async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await apiFetch("/api/upload", { method: "POST", body });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Upload failed");
  return json.data.url as string;
}

type CanvasMediaDropProps = {
  componentId: string;
  propName: string;
  accept?: "image" | "video" | "media";
  className?: string;
  emptyLabel?: string;
  children?: ReactNode;
};

function matchesAccept(file: File, accept: CanvasMediaDropProps["accept"]) {
  if (accept === "video") return file.type.startsWith("video/");
  if (accept === "image") return file.type.startsWith("image/");
  return file.type.startsWith("image/") || file.type.startsWith("video/");
}

/**
 * Drop zone that lives ON the canvas preview (not the sidebar).
 * Uses registerOverlayPortal so Puck's overlay does not swallow the drop.
 */
export function CanvasMediaDrop({
  componentId,
  propName,
  accept = "image",
  className = "",
  emptyLabel,
  children,
}: CanvasMediaDropProps) {
  const t = useTranslations();
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const getPuck = useGetPuck();
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const hasContent = Boolean(children);
  const resolvedEmpty =
    emptyLabel ||
    (accept === "video" ? t("canvas.dropVideoEmpty") : t("canvas.dropEmpty"));

  const acceptAttr =
    accept === "video"
      ? "video/mp4,video/webm,video/*"
      : accept === "media"
        ? "image/*,video/mp4,video/webm"
        : "image/*";

  // Only portal when empty so file drops reach the zone. When an image is
  // present, skip the portal — otherwise pointerdown stopPropagation blocks
  // Puck selection and Delete/Backspace never remove the block.
  useEffect(() => {
    if (hasContent) return;
    return registerOverlayPortal(ref.current, { disableDrag: true });
  }, [hasContent]);

  const applyFile = async (file: File) => {
    if (!matchesAccept(file, accept)) {
      setError(
        accept === "video"
          ? t("canvas.dropVideo")
          : accept === "image"
            ? t("canvas.dropImage")
            : t("canvas.dropMedia")
      );
      return;
    }

    setLoading(true);
    setError("");
    try {
      const url = await uploadFile(file);
      const { dispatch, getSelectorForId, getItemById } = getPuck();
      const selector = getSelectorForId(componentId);
      const item = getItemById(componentId);
      if (!selector || !item) throw new Error("Block not found");

      dispatch({
        type: "replace",
        destinationIndex: selector.index,
        destinationZone: selector.zone,
        data: {
          ...item,
          props: { ...item.props, [propName]: url },
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : t("canvas.uploadFailed"));
    } finally {
      setLoading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  const openFilePicker = () => {
    if (loading) return;
    inputRef.current?.click();
  };

  return (
    <div
      ref={ref}
      data-canvas-media-drop
      {...(!hasContent ? { "data-canvas-media-empty": "" } : {})}
      onDragEnter={(e) => {
        if (![...e.dataTransfer.types].includes("Files")) return;
        e.preventDefault();
        e.stopPropagation();
        setDragging(true);
      }}
      onDragOver={(e) => {
        if (![...e.dataTransfer.types].includes("Files")) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "copy";
        setDragging(true);
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!ref.current?.contains(e.relatedTarget as Node)) {
          setDragging(false);
        }
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files?.length) return;
        e.preventDefault();
        e.stopPropagation();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file) void applyFile(file);
      }}
      className={`relative ${className} ${
        dragging ? "ring-2 ring-pink-500 ring-offset-2" : ""
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={acceptAttr}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void applyFile(file);
        }}
      />

      {hasContent ? (
        children
      ) : (
        <button
          type="button"
          disabled={loading}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openFilePicker();
          }}
          className="flex aspect-video w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-slate-500 transition hover:border-pink-400 hover:bg-pink-50/50 disabled:cursor-wait"
        >
          {loading ? (
            <Loader2 className="h-8 w-8 animate-spin text-pink-600" />
          ) : (
            <Upload className="h-8 w-8 text-slate-400" />
          )}
          <p className="text-sm font-semibold text-slate-700">
            {loading ? t("canvas.uploading") : resolvedEmpty}
          </p>
          <p className="text-xs text-slate-400">{t("canvas.clickOrDrop")}</p>
        </button>
      )}

      {hasContent && (dragging || loading) && (
        <div className="absolute inset-0 z-10 flex items-center justify-center rounded-xl bg-pink-500/25 backdrop-blur-[1px]">
          <p className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-900 shadow">
            {loading ? t("canvas.uploading") : t("canvas.dropReplace")}
          </p>
        </div>
      )}

      {hasContent && !loading ? (
        <button
          type="button"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            openFilePicker();
          }}
          className="absolute bottom-2 right-2 z-10 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow ring-1 ring-slate-200 hover:bg-pink-50 hover:text-pink-700"
        >
          {t("common.replace")}
        </button>
      ) : null}

      {error ? (
        <p className="mt-2 text-center text-xs text-red-500">{error}</p>
      ) : null}
    </div>
  );
}
