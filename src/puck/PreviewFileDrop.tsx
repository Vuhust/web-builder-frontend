"use client";

import { useRef, useState, type ReactNode } from "react";
import { useGetPuck } from "@puckeditor/core";
import { useTranslations } from "next-intl";
import { generateId } from "@/lib/helpers";
import { apiFetch } from "@/lib/apiBase";

async function uploadFile(file: File): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await apiFetch("/api/upload", { method: "POST", body });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Upload failed");
  return json.data.url as string;
}

type InsertPos = {
  zone: string;
  index: number;
  /** Line position relative to preview wrapper */
  top: number;
  left: number;
  width: number;
};

function isOverEmptyMediaDrop(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(target.closest("[data-canvas-media-drop][data-canvas-media-empty]"))
  );
}

function isOverFilledMediaDrop(target: EventTarget | null) {
  return (
    target instanceof Element &&
    Boolean(
      target.closest(
        "[data-canvas-media-drop]:not([data-canvas-media-empty])"
      )
    )
  );
}

/**
 * Resolve insert index from mouse Y against Puck canvas components.
 * Top half of a block → insert before; bottom half → insert after.
 */
function resolveInsertPosition(
  clientX: number,
  clientY: number,
  previewEl: HTMLElement,
  getSelectorForId: (id: string) => { index: number; zone: string } | undefined
): InsertPos {
  const previewRect = previewEl.getBoundingClientRect();
  const under = document.elementFromPoint(clientX, clientY);
  const componentEl = under?.closest?.(
    "[data-puck-component]"
  ) as HTMLElement | null;
  const dropzoneEl = (under?.closest?.("[data-puck-dropzone]") ||
    previewEl.querySelector("[data-puck-dropzone]")) as HTMLElement | null;

  if (componentEl) {
    const id = componentEl.getAttribute("data-puck-component");
    const selector = id ? getSelectorForId(id) : undefined;
    if (selector) {
      const rect = componentEl.getBoundingClientRect();
      const after = clientY > rect.top + rect.height / 2;
      return {
        zone: selector.zone,
        index: after ? selector.index + 1 : selector.index,
        top: (after ? rect.bottom : rect.top) - previewRect.top,
        left: rect.left - previewRect.left,
        width: rect.width,
      };
    }
  }

  const zone =
    dropzoneEl?.getAttribute("data-puck-dropzone") || "root:default-zone";

  // Direct children of this dropzone (same zone siblings)
  const siblings = dropzoneEl
    ? Array.from(
        dropzoneEl.querySelectorAll<HTMLElement>(":scope > [data-puck-component]")
      )
    : [];

  for (let i = 0; i < siblings.length; i++) {
    const rect = siblings[i].getBoundingClientRect();
    if (clientY < rect.top + rect.height / 2) {
      return {
        zone,
        index: i,
        top: rect.top - previewRect.top,
        left: rect.left - previewRect.left,
        width: rect.width,
      };
    }
  }

  const last = siblings[siblings.length - 1];
  const dzRect = dropzoneEl?.getBoundingClientRect();
  return {
    zone,
    index: siblings.length,
    top: last
      ? last.getBoundingClientRect().bottom - previewRect.top
      : (dzRect?.top ?? clientY) - previewRect.top,
    left: (dzRect?.left ?? clientX) - previewRect.left,
    width: dzRect?.width ?? Math.max(200, previewRect.width - 32),
  };
}

/**
 * Preview wrapper: drop files at the mouse position on the canvas.
 * Empty Image/Card/Hero placeholders are filled by CanvasMediaDrop instead.
 */
export function PreviewFileDrop({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const getPuck = useGetPuck();
  const rootRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const [insertPos, setInsertPos] = useState<InsertPos | null>(null);
  const [status, setStatus] = useState("");
  const dragDepth = useRef(0);

  const hasFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types || []).includes("Files");

  const updateIndicator = (e: React.DragEvent) => {
    const root = rootRef.current;
    if (!root) return;
    const under = document.elementFromPoint(e.clientX, e.clientY);
    // Skip indicator when over a media drop target (fill/replace that block)
    if (isOverEmptyMediaDrop(under) || isOverFilledMediaDrop(under)) {
      setInsertPos(null);
      return;
    }
    const { getSelectorForId } = getPuck();
    setInsertPos(
      resolveInsertPosition(e.clientX, e.clientY, root, getSelectorForId)
    );
  };

  const insertMedia = async (files: FileList, pos: InsertPos) => {
    const list = Array.from(files).filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (!list.length) {
      setStatus(t("drop.needMedia"));
      return;
    }

    setStatus(t("canvas.uploading"));
    try {
      const { dispatch } = getPuck();
      let index = pos.index;

      for (const file of list) {
        const url = await uploadFile(file);
        const isVideo = file.type.startsWith("video/");
        const id = generateId();
        const type = isVideo ? "MediaVideo" : "MediaImage";
        const props = isVideo
          ? { id, videoUrl: url, padding: "16px" }
          : {
              id,
              imageUrl: url,
              alt: file.name.replace(/\.[^.]+$/, "") || t("upload.image"),
              padding: "16px",
            };

        dispatch({
          type: "insert",
          componentType: type,
          destinationIndex: index,
          destinationZone: pos.zone,
          id,
        });
        dispatch({
          type: "replace",
          destinationIndex: index,
          destinationZone: pos.zone,
          data: { type, props },
        });
        index += 1;
      }

      setStatus(t("drop.inserted", { count: list.length }));
      setTimeout(() => setStatus(""), 2000);
    } catch (err) {
      setStatus(err instanceof Error ? err.message : t("upload.failed"));
    }
  };

  return (
    <div
      ref={rootRef}
      data-preview-file-drop
      className="relative h-full min-h-full"
      onDragEnter={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        dragDepth.current += 1;
        setDragging(true);
        updateIndicator(e);
      }}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        e.dataTransfer.dropEffect = "copy";
        setDragging(true);
        updateIndicator(e);
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.stopPropagation();
        dragDepth.current = Math.max(0, dragDepth.current - 1);
        if (dragDepth.current === 0) {
          setDragging(false);
          setInsertPos(null);
        }
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files?.length) return;
        e.preventDefault();
        e.stopPropagation();
        dragDepth.current = 0;
        setDragging(false);

        const under = document.elementFromPoint(e.clientX, e.clientY);
        // Empty / filled media portals handle fill/replace themselves
        if (isOverEmptyMediaDrop(under) || isOverFilledMediaDrop(under)) {
          setInsertPos(null);
          return;
        }

        const root = rootRef.current;
        if (!root) return;
        const { getSelectorForId } = getPuck();
        const pos =
          insertPos ||
          resolveInsertPosition(e.clientX, e.clientY, root, getSelectorForId);
        setInsertPos(null);
        void insertMedia(e.dataTransfer.files, pos);
      }}
    >
      {children}

      {dragging && insertPos && (
        <div
          className="pointer-events-none absolute z-[60] h-1 -translate-y-1/2 rounded-full bg-pink-500 shadow-[0_0_0_3px_rgba(236,72,153,0.25)]"
          style={{
            top: insertPos.top,
            left: insertPos.left,
            width: insertPos.width,
          }}
        />
      )}

      {dragging && !insertPos && (
        <div className="pointer-events-none absolute inset-x-4 top-4 z-[50] rounded-lg bg-pink-500/10 px-3 py-2 text-center text-xs font-medium text-pink-700 ring-1 ring-pink-300">
          {t("drop.hint")}
        </div>
      )}

      {status ? (
        <div className="pointer-events-none absolute bottom-4 left-1/2 z-[50] -translate-x-1/2 rounded-full bg-slate-900 px-4 py-2 text-xs text-white shadow">
          {status}
        </div>
      ) : null}
    </div>
  );
}
