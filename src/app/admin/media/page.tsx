"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Button } from "@/components/common/Button";
import { Loading } from "@/components/common/Loading";
import { ArrowLeft, Trash2, Upload, ImageIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { apiFetch } from "@/lib/apiBase";

type MediaItem = {
  name: string;
  url: string;
  size: number;
  updatedAt: string;
  type: "image" | "video";
};

export default function AdminMediaPage() {
  const t = useTranslations();
  const queryClient = useQueryClient();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["media-uploads"],
    queryFn: async () => {
      const res = await apiFetch("/api/upload");
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Load failed");
      return json.data as MediaItem[];
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const body = new FormData();
      body.append("file", file);
      const res = await apiFetch("/api/upload", { method: "POST", body });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Upload failed");
      return json.data;
    },
    onSuccess: () => {
      setError("");
      void queryClient.invalidateQueries({ queryKey: ["media-uploads"] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (name: string) => {
      const res = await apiFetch(
        `/api/upload?name=${encodeURIComponent(name)}`,
        {
          method: "DELETE",
        }
      );
      const json = await res.json();
      if (!json.success) throw new Error(json.message || "Delete failed");
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["media-uploads"] });
    },
  });

  const handleFiles = useCallback(
    (files: FileList | null) => {
      if (!files?.length) return;
      Array.from(files).forEach((file) => {
        if (file.type.startsWith("image/") || file.type.startsWith("video/")) {
          uploadMutation.mutate(file);
        }
      });
    },
    [uploadMutation]
  );

  // Stop browser opening file:// tabs when dropping screenshots
  useEffect(() => {
    const onDragOver = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
      setDragging(true);
    };
    const onDragLeave = (e: DragEvent) => {
      if (e.relatedTarget === null) setDragging(false);
    };
    const onDrop = (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragging(false);
      handleFiles(e.dataTransfer?.files || null);
    };
    window.addEventListener("dragover", onDragOver, true);
    window.addEventListener("dragleave", onDragLeave, true);
    window.addEventListener("drop", onDrop, true);
    return () => {
      window.removeEventListener("dragover", onDragOver, true);
      window.removeEventListener("dragleave", onDragLeave, true);
      window.removeEventListener("drop", onDrop, true);
    };
  }, [handleFiles]);

  return (
    <div className="relative mx-auto min-h-screen max-w-6xl px-4 py-10 sm:px-6">
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-pink-500/15">
          <div className="rounded-2xl bg-white px-8 py-6 shadow-xl ring-2 ring-pink-400">
            <p className="text-lg font-bold text-slate-900">{t("media.dropUpload")}</p>
          </div>
        </div>
      )}

      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href="/admin"
            className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-primary-600"
          >
            <ArrowLeft className="h-4 w-4" /> {t("media.backAdmin")}
          </Link>
          <h1 className="text-3xl font-bold text-slate-900">{t("media.title")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("media.subtitle")}{" "}
            <code className="rounded bg-slate-100 px-1">public/uploads</code>
          </p>
        </div>
        <Link href="/admin/pages">
          <Button variant="outline">{t("media.openBuilder")}</Button>
        </Link>
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        className={`mb-8 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition ${
          dragging
            ? "border-primary-400 bg-primary-50"
            : "border-slate-200 bg-white hover:border-primary-300"
        }`}
      >
        <Upload className="h-10 w-10 text-primary-500" />
        <p className="mt-4 text-lg font-semibold text-slate-900">{t("media.drop")}</p>
        <p className="mt-1 text-sm text-slate-500">{t("media.dropHint")}</p>
        <Button
          type="button"
          className="mt-6"
          loading={uploadMutation.isPending}
          onClick={(e) => {
            e.stopPropagation();
            inputRef.current?.click();
          }}
        >
          {uploadMutation.isPending ? t("media.uploading") : t("media.choose")}
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*,video/mp4,video/webm"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
      </div>

      {isLoading ? (
        <Loading className="py-16" text={t("common.loading")} />
      ) : !data?.length ? (
        <div className="rounded-2xl bg-slate-50 py-16 text-center text-slate-500">
          <ImageIcon className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3">{t("media.empty")}</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data.map((item) => (
            <div
              key={item.name}
              className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-100"
            >
              <div className="relative aspect-video bg-slate-100">
                {item.type === "video" ? (
                  <video src={item.url} className="h-full w-full object-cover" controls />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={item.url} alt={item.name} className="h-full w-full object-cover" />
                )}
              </div>
              <div className="p-3">
                <p className="truncate text-xs font-medium text-slate-700">{item.name}</p>
                <p className="mt-1 truncate text-[11px] text-slate-400">{item.url}</p>
                <div className="mt-3 flex items-center justify-between">
                  <button
                    type="button"
                    className="text-xs font-medium text-primary-600 hover:underline"
                    onClick={() => navigator.clipboard.writeText(item.url)}
                  >
                    {t("media.copyUrl")}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteMutation.mutate(item.name)}
                    className="rounded-full p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
