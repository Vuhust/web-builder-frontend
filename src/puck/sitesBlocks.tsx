"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { DropZone, registerOverlayPortal, usePuck } from "@puckeditor/core";
import { imageUploadField } from "@/puck/ImageUploadField";
import { OrderFormBlock } from "@/features/checkout/components/OrderFormBlock";

/** With contentEditable, Puck passes ReactNode in the editor preview. */
type Editable = string | ReactNode;

const EMBED_ALLOW = [
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "www.google.com",
  "maps.google.com",
  "www.google.com/maps",
  "docs.google.com",
  "drive.google.com",
  "www.figma.com",
  "figma.com",
];

function isAllowedEmbed(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.protocol !== "https:") return false;
    return EMBED_ALLOW.some(
      (host) => u.hostname === host || u.hostname.endsWith(`.${host}`)
    );
  } catch {
    return false;
  }
}

/** Extract a single HTTPS iframe src from pasted embed HTML (XSS-safe). */
function extractSafeIframeSrc(code: string): string | null {
  const trimmed = (code || "").trim();
  if (!trimmed) return null;
  // Allow paste of bare URL
  if (/^https:\/\//i.test(trimmed) && !trimmed.includes("<")) {
    return isAllowedEmbed(trimmed) ? trimmed : null;
  }
  const match = trimmed.match(/<iframe\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/i);
  if (!match?.[1]) return null;
  const src = match[1].trim();
  return isAllowedEmbed(src) ? src : null;
}

function CollapseToggle({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => registerOverlayPortal(ref.current, { disableDrag: true }), []);
  return (
    <summary
      ref={(el) => {
        ref.current = el;
      }}
    >
      {children}
    </summary>
  );
}

function headingLabel(text: unknown, fallback: string) {
  return typeof text === "string" && text.trim() ? text.trim() : fallback;
}

function TocList({
  title,
  mode,
  links,
  padding,
}: {
  title: Editable;
  mode: "auto" | "manual";
  links: { label: string; href: string }[];
  padding: string;
}) {
  const { appState } = usePuck();
  let items = (links || []).filter((l) => l.label && l.href);
  if (mode === "auto") {
    const content = appState?.data?.content || [];
    items = content
      .filter((c) => c.type === "Heading")
      .map((c) => {
        const id = String((c.props as { id?: string }).id || "");
        const text = (c.props as { text?: unknown }).text;
        return {
          label: headingLabel(text, "Heading"),
          href: id ? `#${id}` : "",
        };
      })
      .filter((l) => l.href);
  }

  return (
    <nav
      style={{ padding }}
      className="mx-auto max-w-3xl rounded-xl border border-slate-200 bg-slate-50 px-5 py-4"
      aria-label="Table of contents"
    >
      <p className="text-sm font-semibold text-slate-900">{title}</p>
      {items.length ? (
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-600">
          {items.map((item, i) => (
            <li key={`${item.href}-${i}`}>
              <a href={item.href} className="hover:text-pink-600 hover:underline">
                {item.label}
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-2 text-xs text-slate-400">
          {mode === "auto"
            ? "Chưa có Heading trên trang — thêm Heading để tự tạo mục lục."
            : "Thêm link trong panel phải."}
        </p>
      )}
    </nav>
  );
}

export type SitesBlockProps = {
  Columns: {
    columns: "1" | "2" | "3";
    gap: string;
    padding: string;
  };
  Divider: {
    style: "solid" | "dashed";
    padding: string;
  };
  Placeholder: {
    label: string;
    height: string;
  };
  Collapsible: {
    title: Editable;
    body: Editable;
    padding: string;
  };
  TextBox: {
    html: Editable;
    padding: string;
  };
  TableOfContents: {
    title: Editable;
    mode: "auto" | "manual";
    links: { label: string; href: string }[];
    padding: string;
  };
  Carousel: {
    images: { url: string; alt: string }[];
    height: string;
    padding: string;
  };
  EmbedUrl: {
    url: string;
    height: string;
    padding: string;
  };
  EmbedCode: {
    code: string;
    height: string;
    padding: string;
  };
  OrderForm: {
    title: string;
    description: string;
    submitLabel: string;
    successMessage: string;
    padding: string;
  };
};

export const sitesBlockComponents = {
  Columns: {
    label: "Columns (1–3)",
    fields: {
      columns: {
        type: "radio" as const,
        options: [
          { label: "1 cột", value: "1" },
          { label: "2 cột", value: "2" },
          { label: "3 cột", value: "3" },
        ],
      },
      gap: {
        type: "select" as const,
        options: [
          { label: "8px", value: "8px" },
          { label: "16px", value: "16px" },
          { label: "24px", value: "24px" },
          { label: "32px", value: "32px" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      columns: "2" as const,
      gap: "16px",
      padding: "16px",
    },
    render: ({
      columns,
      gap,
      padding,
    }: {
      columns: string;
      gap: string;
      padding: string;
    }) => {
      const n = Math.min(3, Math.max(1, Number(columns) || 1));
      return (
        <div
          style={{
            padding,
            display: "grid",
            gap,
            gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))`,
          }}
          className="mx-auto max-w-5xl"
        >
          {Array.from({ length: n }).map((_, i) => (
            <DropZone key={i} zone={`col-${i}`} />
          ))}
        </div>
      );
    },
  },
  Divider: {
    label: "Divider",
    fields: {
      style: {
        type: "radio" as const,
        options: [
          { label: "Solid", value: "solid" },
          { label: "Dashed", value: "dashed" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: { style: "solid" as const, padding: "16px" },
    render: ({ style, padding }: { style: string; padding: string }) => (
      <div style={{ padding }} className="mx-auto max-w-5xl">
        <hr
          className="border-slate-200"
          style={{ borderStyle: style === "dashed" ? "dashed" : "solid" }}
        />
      </div>
    ),
  },
  Placeholder: {
    label: "Placeholder",
    fields: {
      label: { type: "text" as const },
      height: {
        type: "select" as const,
        options: [
          { label: "80px", value: "80px" },
          { label: "120px", value: "120px" },
          { label: "200px", value: "200px" },
        ],
      },
    },
    defaultProps: { label: "Nội dung sắp tới", height: "120px" },
    render: ({
      label,
      height,
      puck,
    }: {
      label: string;
      height: string;
      puck: { isEditing: boolean };
    }) =>
      puck.isEditing ? (
        <div
          style={{ height }}
          className="mx-auto flex max-w-5xl items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 text-sm text-slate-400"
        >
          {label || "Placeholder"}
        </div>
      ) : (
        <div aria-hidden className="hidden" />
      ),
  },
  Collapsible: {
    label: "Collapsible text",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      body: { type: "textarea" as const, contentEditable: true },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Tiêu đề mở rộng",
      body: "Nội dung ẩn — click để mở.",
      padding: "16px",
    },
    render: ({
      title,
      body,
      padding,
    }: {
      title: Editable;
      body: Editable;
      padding: string;
    }) => (
      <div style={{ padding }} className="mx-auto max-w-3xl">
        <details className="rounded-xl border border-slate-200 bg-white px-4 py-2">
          <CollapseToggle>
            <span className="cursor-pointer font-semibold text-slate-900">{title}</span>
          </CollapseToggle>
          <div className="mt-2 whitespace-pre-line pb-3 text-sm text-slate-600">{body}</div>
        </details>
      </div>
    ),
  },
  TextBox: {
    label: "Text box (rich)",
    fields: {
      html: {
        type: "richtext" as const,
        contentEditable: true,
        label: "Content",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      html: "<p>Viết nội dung — <strong>bold</strong>, list, link…</p>",
      padding: "16px",
    },
    render: ({ html, padding }: { html: Editable; padding: string }) => (
      <div style={{ padding }} className="mx-auto max-w-3xl">
        <div className="text-base leading-relaxed text-slate-700 [&_a]:text-pink-600 [&_a]:underline [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-2 [&_strong]:font-semibold [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5">
          {html}
        </div>
      </div>
    ),
  },
  TableOfContents: {
    label: "Table of contents",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      mode: {
        type: "radio" as const,
        options: [
          { label: "Auto (Heading)", value: "auto" },
          { label: "Thủ công", value: "manual" },
        ],
      },
      links: {
        type: "array" as const,
        arrayFields: {
          label: { type: "text" as const },
          href: { type: "text" as const },
        },
        getItemSummary: (item: { label?: string; href?: string }) =>
          item.label || item.href || "Link",
        defaultItemProps: { label: "Mục", href: "#heading" },
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Mục lục",
      mode: "auto" as const,
      links: [{ label: "Giới thiệu", href: "#intro" }],
      padding: "16px",
    },
    render: ({
      title,
      mode,
      links,
      padding,
    }: {
      title: Editable;
      mode: "auto" | "manual";
      links: { label: string; href: string }[];
      padding: string;
    }) => (
      <TocList title={title} mode={mode} links={links} padding={padding} />
    ),
  },
  Carousel: {
    label: "Image carousel",
    fields: {
      images: {
        type: "array" as const,
        arrayFields: {
          url: imageUploadField("field.carouselImage"),
          alt: { type: "text" as const },
        },
        getItemSummary: (item: { alt?: string; url?: string }) =>
          item.alt || item.url || "Image",
        defaultItemProps: { url: "", alt: "" },
      },
      height: {
        type: "select" as const,
        options: [
          { label: "240px", value: "240px" },
          { label: "320px", value: "320px" },
          { label: "400px", value: "400px" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      images: [{ url: "", alt: "Slide 1" }],
      height: "320px",
      padding: "16px",
    },
    render: ({
      images,
      height,
      padding,
    }: {
      images: { url: string; alt: string }[];
      height: string;
      padding: string;
    }) => {
      const slides = (images || []).filter((i) => i.url);
      return (
        <div style={{ padding }} className="mx-auto max-w-5xl">
          {slides.length ? (
            <div
              className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2"
              style={{ height }}
            >
              {slides.map((slide, i) => (
                <div
                  key={`${slide.url}-${i}`}
                  className="relative h-full min-w-[85%] shrink-0 snap-center overflow-hidden rounded-xl bg-slate-100 sm:min-w-[70%]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slide.url}
                    alt={slide.alt || `Slide ${i + 1}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{ height }}
              className="flex items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-400"
            >
              Thêm ảnh trong panel phải
            </div>
          )}
        </div>
      );
    },
  },
  EmbedUrl: {
    label: "Embed URL",
    fields: {
      url: { type: "text" as const },
      height: {
        type: "select" as const,
        options: [
          { label: "240px", value: "240px" },
          { label: "360px", value: "360px" },
          { label: "480px", value: "480px" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      url: "https://www.youtube.com/embed/dQw4w9WgXcQ",
      height: "360px",
      padding: "16px",
    },
    render: ({
      url,
      height,
      padding,
    }: {
      url: string;
      height: string;
      padding: string;
    }) => {
      const ok = url && isAllowedEmbed(url);
      return (
        <div style={{ padding }} className="mx-auto max-w-5xl">
          {ok ? (
            <iframe
              src={url}
              title="Embed"
              className="w-full rounded-xl border border-slate-200"
              style={{ height }}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div
              style={{ height }}
              className="flex items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50 px-4 text-center text-sm text-amber-800"
            >
              URL không hợp lệ hoặc domain chưa được phép (YouTube, Vimeo, Google Maps/Docs,
              Figma).
            </div>
          )}
        </div>
      );
    },
  },
  EmbedCode: {
    label: "Embed code (iframe)",
    fields: {
      code: {
        type: "textarea" as const,
        label: "Dán thẻ iframe (chỉ lấy src HTTPS allowlist)",
      },
      height: {
        type: "select" as const,
        options: [
          { label: "240px", value: "240px" },
          { label: "360px", value: "360px" },
          { label: "480px", value: "480px" },
          { label: "560px", value: "560px" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      code: '<iframe src="https://www.youtube.com/embed/dQw4w9WgXcQ"></iframe>',
      height: "360px",
      padding: "16px",
    },
    render: ({
      code,
      height,
      padding,
    }: {
      code: string;
      height: string;
      padding: string;
    }) => {
      const src = extractSafeIframeSrc(code);
      return (
        <div style={{ padding }} className="mx-auto max-w-5xl">
          {src ? (
            <iframe
              src={src}
              title="Embed"
              className="w-full rounded-xl border border-slate-200"
              style={{ height }}
              sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <div
              style={{ height }}
              className="flex items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50 px-4 text-center text-sm text-amber-800"
            >
              Chỉ chấp nhận 1 thẻ iframe HTTPS từ domain allowlist (YouTube, Vimeo, Maps,
              Docs, Figma). Script/HTML khác bị bỏ.
            </div>
          )}
        </div>
      );
    },
  },
  OrderForm: {
    label: "Đặt hàng (COD)",
    fields: {
      title: { type: "text" as const },
      description: { type: "textarea" as const },
      submitLabel: { type: "text" as const },
      successMessage: { type: "text" as const },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Đặt hàng",
      description: "Nhập thông tin giao hàng. Thanh toán khi nhận hàng (COD).",
      submitLabel: "Gửi đơn hàng",
      successMessage: "",
      padding: "32px",
    },
    render: ({
      title,
      description,
      submitLabel,
      successMessage,
      padding,
      puck,
    }: {
      title: string;
      description: string;
      submitLabel: string;
      successMessage: string;
      padding: string;
      puck: { isEditing: boolean };
    }) => (
      <OrderFormBlock
        title={title}
        description={description}
        submitLabel={submitLabel}
        successMessage={successMessage || undefined}
        padding={padding}
        isEditing={puck.isEditing}
      />
    ),
  },
};
