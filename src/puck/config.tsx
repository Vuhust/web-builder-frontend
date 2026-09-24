"use client";

import type { Config } from "@puckeditor/core";
import { DropZone } from "@puckeditor/core";
import type { ReactNode } from "react";
import Link from "next/link";
import { imageUploadField } from "@/puck/ImageUploadField";
import { CanvasMediaDrop } from "@/puck/CanvasMediaDrop";
import { pageLinkField } from "@/puck/PageLinkField";
import { sitesBlockComponents, type SitesBlockProps } from "@/puck/sitesBlocks";
import {
  customModuleComponents,
  type CustomModuleProps,
} from "@/puck/customModules";

/** With contentEditable, Puck passes ReactNode in the editor preview. */
type Editable = string | ReactNode;

type Props = {
  Hero: {
    title: Editable;
    subtitle: Editable;
    description: Editable;
    align: "left" | "center";
    ctaLabel: Editable;
    ctaHref: string;
    imageUrl: string;
    padding: string;
  };
  Heading: {
    text: Editable;
    level: "h1" | "h2" | "h3";
    align: "left" | "center";
    padding: string;
  };
  Text: {
    text: Editable;
    size: "s" | "m" | "l";
    align: "left" | "center";
    padding: string;
  };
  Button: {
    label: Editable;
    href: string;
    variant: "primary" | "outline";
    align: "left" | "center";
    padding: string;
  };
  Card: {
    title: Editable;
    description: Editable;
    imageUrl: string;
    href: string;
    padding: string;
  };
  Stats: {
    items: { label: string; value: string }[];
    padding: string;
  };
  Space: {
    size: string;
  };
  Grid: {
    columns: string;
    gap: string;
    padding: string;
  };
  Flex: {
    justify: string;
    gap: string;
    padding: string;
  };
  CTA: {
    title: Editable;
    description: Editable;
    buttonLabel: Editable;
    buttonHref: string;
    padding: string;
  };
  MediaImage: {
    imageUrl: string;
    alt: Editable;
    align: "left" | "center" | "right";
    width: "full" | "large" | "medium" | "small";
    padding: string;
  };
  MediaVideo: {
    videoUrl: string;
    padding: string;
  };
} & SitesBlockProps & CustomModuleProps;

export type PuckUserConfig = Config<Props>;

export const puckConfig: PuckUserConfig = {
  categories: {
    layout: {
      title: "Layout",
      components: ["Columns", "Grid", "Flex", "Space", "Divider", "Placeholder"],
    },
    typography: {
      title: "Typography",
      components: ["Heading", "Text", "TextBox", "Collapsible", "TableOfContents"],
    },
    interactive: {
      title: "Actions",
      components: ["Button", "CTA", "OrderForm"],
    },
    media: {
      title: "Media & embed",
      components: ["MediaImage", "MediaVideo", "Carousel", "EmbedUrl", "EmbedCode"],
    },
    content: {
      title: "Content",
      components: ["Hero", "Card", "Stats"],
    },
    customModule: {
      title: "Custom module",
      components: [
        "Banner",
        "FeatureGrid",
        "FeatureSplit",
        "LogoCloud",
        "Testimonials",
        "Quote",
        "Pricing",
        "ProductCards",
        "Steps",
        "FAQ",
        "Team",
        "Gallery",
        "Timeline",
        "IconList",
        "ProsCons",
        "TrustBadges",
        "ContactBlock",
        "ContactForm",
        "Newsletter",
        "SocialLinks",
        "FooterSimple",
      ],
    },
  },
  components: {
    ...sitesBlockComponents,
    ...customModuleComponents,
    Hero: {
      label: "Hero",
      fields: {
        title: { type: "text", contentEditable: true },
        subtitle: { type: "text", contentEditable: true },
        description: { type: "textarea", contentEditable: true },
        imageUrl: imageUploadField("field.heroImage"),
        align: {
          type: "radio",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
        ctaLabel: { type: "text", contentEditable: true },
        ctaHref: pageLinkField("field.ctaLink"),
        padding: { type: "text" },
      },
      defaultProps: {
        title: "Hero title",
        subtitle: "Subtitle",
        description: "Short description",
        imageUrl: "",
        align: "center",
        ctaLabel: "Bắt đầu",
        ctaHref: "/admin/pages",
        padding: "64px",
      },
      render: ({
        title,
        subtitle,
        description,
        align,
        ctaLabel,
        ctaHref,
        imageUrl,
        padding,
        id,
        puck,
      }) => (
        <section
          style={{ padding }}
          className={`relative overflow-hidden bg-white ${align === "center" ? "text-center" : "text-left"}`}
        >
          {imageUrl ? (
            <div className="pointer-events-none absolute inset-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={imageUrl} alt="" className="h-full w-full object-cover opacity-30" />
            </div>
          ) : puck.isEditing ? (
            <CanvasMediaDrop
              componentId={id}
              propName="imageUrl"
              accept="image"
              className="relative z-0 mb-6 px-4"
            />
          ) : null}
          <div className="relative z-10 mx-auto max-w-4xl px-4">
            <p className="text-sm font-medium uppercase tracking-wide text-primary-600">
              KILIG CHARM
            </p>
            <h1 className="mt-3 text-4xl font-bold text-slate-900 sm:text-5xl">{title}</h1>
            {subtitle ? <p className="mt-3 text-lg text-slate-500">{subtitle}</p> : null}
            {description ? (
              <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600">{description}</p>
            ) : null}
            {ctaLabel ? (
              <div className={`mt-8 ${align === "center" ? "flex justify-center" : ""}`}>
                <Link href={ctaHref || "#"} className="btn-primary inline-flex">
                  {ctaLabel}
                </Link>
              </div>
            ) : null}
          </div>
        </section>
      ),
    },
    Heading: {
      label: "Heading",
      fields: {
        text: { type: "text", contentEditable: true },
        level: {
          type: "select",
          options: [
            { label: "H1", value: "h1" },
            { label: "H2", value: "h2" },
            { label: "H3", value: "h3" },
          ],
        },
        align: {
          type: "radio",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
        padding: { type: "text" },
      },
      defaultProps: {
        text: "Heading",
        level: "h2",
        align: "center",
        padding: "24px",
      },
      render: ({ text, level, align, padding, id }) => {
        const Tag = level || "h2";
        const sizes = {
          h1: "text-4xl",
          h2: "text-2xl",
          h3: "text-xl",
        };
        return (
          <div style={{ padding }} className={align === "center" ? "text-center" : "text-left"}>
            <Tag id={id} className={`scroll-mt-24 font-bold text-slate-900 ${sizes[Tag]}`}>
              {text}
            </Tag>
          </div>
        );
      },
    },
    Text: {
      label: "Text",
      fields: {
        text: { type: "textarea", contentEditable: true },
        size: {
          type: "select",
          options: [
            { label: "S", value: "s" },
            { label: "M", value: "m" },
            { label: "L", value: "l" },
          ],
        },
        align: {
          type: "radio",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
        padding: { type: "text" },
      },
      defaultProps: {
        text: "Write your text here...",
        size: "m",
        align: "left",
        padding: "16px",
      },
      render: ({ text, size, align, padding }) => {
        const sizes = { s: "text-sm", m: "text-base", l: "text-lg" };
        return (
          <div style={{ padding }} className={align === "center" ? "text-center" : "text-left"}>
            <p className={`whitespace-pre-line text-slate-600 ${sizes[size]}`}>{text}</p>
          </div>
        );
      },
    },
    Button: {
      label: "Button",
      fields: {
        label: { type: "text", contentEditable: true },
        href: pageLinkField("field.link"),
        variant: {
          type: "radio",
          options: [
            { label: "Primary", value: "primary" },
            { label: "Outline", value: "outline" },
          ],
        },
        align: {
          type: "radio",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
          ],
        },
        padding: { type: "text" },
      },
      defaultProps: {
        label: "Button",
        href: "#",
        variant: "primary",
        align: "left",
        padding: "8px",
      },
      render: ({ label, href, variant, align, padding }) => (
        <div
          style={{ padding }}
          className={align === "center" ? "flex justify-center" : "flex justify-start"}
        >
          <Link
            href={href || "#"}
            className={variant === "outline" ? "btn-secondary inline-flex" : "btn-primary inline-flex"}
          >
            {label}
          </Link>
        </div>
      ),
    },
    Card: {
      label: "Card",
      fields: {
        title: { type: "text", contentEditable: true },
        description: { type: "textarea", contentEditable: true },
        imageUrl: imageUploadField("field.cardImage"),
        href: pageLinkField("field.cardLink"),
        padding: { type: "text" },
      },
      defaultProps: {
        title: "Card title",
        description: "Card description",
        imageUrl: "",
        href: "#",
        padding: "16px",
      },
      render: ({ title, description, imageUrl, href, padding, id, puck }) => {
        const media = puck.isEditing ? (
          <CanvasMediaDrop
            componentId={id}
            propName="imageUrl"
            accept="image"
            className="relative aspect-[4/3] bg-slate-100"
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={typeof title === "string" ? title : "Card"}
                className="h-full w-full object-cover"
              />
            ) : undefined}
          </CanvasMediaDrop>
        ) : (
          <div className="relative aspect-[4/3] bg-slate-100">
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt={typeof title === "string" ? title : "Card"}
                className="h-full w-full object-cover"
              />
            ) : null}
          </div>
        );

        return (
          <div style={{ padding }}>
            {puck.isEditing ? (
              <div className="overflow-hidden rounded-xl bg-white ring-1 ring-slate-200">
                {media}
                <div className="p-4">
                  <h3 className="font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{description}</p>
                </div>
              </div>
            ) : (
              <Link
                href={href || "#"}
                className="block overflow-hidden rounded-xl bg-white ring-1 ring-slate-200 transition hover:shadow-md"
              >
                {media}
                <div className="p-4">
                  <h3 className="font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{description}</p>
                </div>
              </Link>
            )}
          </div>
        );
      },
    },
    Stats: {
      label: "Stats",
      fields: {
        items: {
          type: "array",
          arrayFields: {
            label: { type: "text" },
            value: { type: "text" },
          },
          getItemSummary: (item) => item.label || "Stat",
        },
        padding: { type: "text" },
      },
      defaultProps: {
        items: [
          { label: "Products", value: "50+" },
          { label: "Happy customers", value: "1k+" },
          { label: "Since", value: "2021" },
        ],
        padding: "32px",
      },
      render: ({ items, padding }) => (
        <div style={{ padding }} className="bg-white">
          <div className="mx-auto grid max-w-4xl grid-cols-1 gap-6 px-4 sm:grid-cols-3">
            {(items || []).map((item, i) => (
              <div key={i} className="rounded-xl bg-slate-50 p-6 text-center ring-1 ring-slate-100">
                <p className="text-3xl font-bold text-primary-600">{item.value}</p>
                <p className="mt-1 text-sm text-slate-500">{item.label}</p>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    Space: {
      label: "Space",
      fields: {
        size: {
          type: "select",
          options: [
            { label: "8px", value: "8px" },
            { label: "16px", value: "16px" },
            { label: "24px", value: "24px" },
            { label: "48px", value: "48px" },
            { label: "64px", value: "64px" },
          ],
        },
      },
      defaultProps: { size: "24px" },
      render: ({ size }) => <div style={{ height: size }} />,
    },
    Grid: {
      label: "Grid",
      fields: {
        columns: {
          type: "select",
          options: [
            { label: "2", value: "2" },
            { label: "3", value: "3" },
            { label: "4", value: "4" },
          ],
        },
        gap: {
          type: "select",
          options: [
            { label: "8px", value: "8px" },
            { label: "16px", value: "16px" },
            { label: "24px", value: "24px" },
          ],
        },
        padding: { type: "text" },
      },
      defaultProps: {
        columns: "2",
        gap: "16px",
        padding: "16px",
      },
      render: ({ columns, gap, padding }) => (
        <div
          style={{
            padding,
            display: "grid",
            gap,
            gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
          }}
        >
          <DropZone zone="grid" />
        </div>
      ),
    },
    Flex: {
      label: "Flex",
      fields: {
        justify: {
          type: "select",
          options: [
            { label: "Start", value: "flex-start" },
            { label: "Center", value: "center" },
            { label: "Space between", value: "space-between" },
          ],
        },
        gap: {
          type: "select",
          options: [
            { label: "8px", value: "8px" },
            { label: "16px", value: "16px" },
            { label: "24px", value: "24px" },
          ],
        },
        padding: { type: "text" },
      },
      defaultProps: {
        justify: "flex-start",
        gap: "16px",
        padding: "16px",
      },
      render: ({ justify, gap, padding }) => (
        <div
          style={{
            padding,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: justify,
            gap,
          }}
        >
          <DropZone zone="flex" />
        </div>
      ),
    },
    CTA: {
      label: "CTA",
      fields: {
        title: { type: "text", contentEditable: true },
        description: { type: "textarea", contentEditable: true },
        buttonLabel: { type: "text", contentEditable: true },
        buttonHref: pageLinkField("field.buttonLink"),
        padding: { type: "text" },
      },
      defaultProps: {
        title: "Call to action",
        description: "Thêm mô tả ngắn cho CTA.",
        buttonLabel: "Tìm hiểu thêm",
        buttonHref: "#",
        padding: "48px",
      },
      render: ({ title, description, buttonLabel, buttonHref, padding }) => (
        <section style={{ padding }} className="bg-white text-center">
          <div className="mx-auto max-w-3xl px-4">
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            {description ? <p className="mt-3 text-slate-500">{description}</p> : null}
            <div className="mt-6">
              <Link href={buttonHref || "#"} className="btn-primary inline-flex">
                {buttonLabel}
              </Link>
            </div>
          </div>
        </section>
      ),
    },
    MediaImage: {
      label: "Image",
      fields: {
        imageUrl: imageUploadField("field.uploadImage"),
        alt: { type: "text", contentEditable: true },
        align: {
          type: "radio",
          options: [
            { label: "Left", value: "left" },
            { label: "Center", value: "center" },
            { label: "Right", value: "right" },
          ],
        },
        width: {
          type: "select",
          options: [
            { label: "Full", value: "full" },
            { label: "Large", value: "large" },
            { label: "Medium", value: "medium" },
            { label: "Small", value: "small" },
          ],
        },
        padding: { type: "text" },
      },
      defaultProps: {
        imageUrl: "",
        alt: "Image",
        align: "center",
        width: "full",
        padding: "16px",
      },
      render: ({ imageUrl, alt, align, width, padding, id, puck }) => {
        const maxW =
          width === "small"
            ? "max-w-sm"
            : width === "medium"
              ? "max-w-xl"
              : width === "large"
                ? "max-w-3xl"
                : "max-w-5xl";
        const alignCls =
          align === "left"
            ? "mr-auto"
            : align === "right"
              ? "ml-auto"
              : "mx-auto";
        const img = imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt={typeof alt === "string" ? alt : "Image"}
            className="w-full rounded-xl object-cover"
          />
        ) : undefined;

        return (
          <div style={{ padding }} className={`px-4 ${maxW} ${alignCls}`}>
            {puck.isEditing ? (
              <CanvasMediaDrop
                componentId={id}
                propName="imageUrl"
                accept="image"
                className="w-full"
              >
                {img}
              </CanvasMediaDrop>
            ) : (
              img || null
            )}
          </div>
        );
      },
    },
    MediaVideo: {
      label: "Video",
      fields: {
        videoUrl: imageUploadField("field.uploadVideo"),
        padding: { type: "text" },
      },
      defaultProps: {
        videoUrl: "",
        padding: "16px",
      },
      render: ({ videoUrl, padding, id, puck }) => {
        const videoEl =
          videoUrl &&
          (/\.(mp4|webm)$/i.test(videoUrl) || videoUrl.startsWith("/uploads/") ? (
            <video src={videoUrl} className="w-full rounded-xl" controls />
          ) : (
            <div className="aspect-video overflow-hidden rounded-xl bg-black">
              <iframe
                src={videoUrl}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title="Video"
              />
            </div>
          ));

        return (
          <div style={{ padding }} className="mx-auto max-w-5xl px-4">
            {puck.isEditing ? (
              <CanvasMediaDrop
                componentId={id}
                propName="videoUrl"
                accept="video"
                className="w-full"
              >
                {videoEl || undefined}
              </CanvasMediaDrop>
            ) : (
              videoEl
            )}
          </div>
        );
      },
    },
  },
};
