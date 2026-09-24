"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { imageUploadField } from "@/puck/ImageUploadField";
import { pageLinkField } from "@/puck/PageLinkField";

/** With contentEditable, Puck passes ReactNode in the editor preview. */
type Editable = string | ReactNode;

export type CustomModuleProps = {
  FeatureGrid: {
    title: Editable;
    subtitle: Editable;
    items: { icon: string; title: string; description: string }[];
    columns: "2" | "3" | "4";
    padding: string;
  };
  FeatureSplit: {
    eyebrow: Editable;
    title: Editable;
    body: Editable;
    imageUrl: string;
    imageSide: "left" | "right";
    ctaLabel: Editable;
    ctaHref: string;
    padding: string;
  };
  LogoCloud: {
    title: Editable;
    logos: { name: string; imageUrl: string }[];
    padding: string;
  };
  Testimonials: {
    title: Editable;
    items: { quote: string; name: string; role: string; avatarUrl: string }[];
    padding: string;
  };
  Pricing: {
    title: Editable;
    subtitle: Editable;
    plans: {
      name: string;
      price: string;
      period: string;
      description: string;
      features: string;
      ctaLabel: string;
      ctaHref: string;
      highlighted: boolean | "yes" | "no";
    }[];
    padding: string;
  };
  FAQ: {
    title: Editable;
    items: { question: string; answer: string }[];
    padding: string;
  };
  Team: {
    title: Editable;
    subtitle: Editable;
    members: { name: string; role: string; bio: string; imageUrl: string }[];
    padding: string;
  };
  Steps: {
    title: Editable;
    subtitle: Editable;
    items: { title: string; description: string }[];
    padding: string;
  };
  Gallery: {
    title: Editable;
    images: { url: string; alt: string; caption: string }[];
    columns: "2" | "3" | "4";
    padding: string;
  };
  ContactBlock: {
    title: Editable;
    address: Editable;
    phone: Editable;
    email: Editable;
    hours: Editable;
    mapUrl: string;
    padding: string;
  };
  Newsletter: {
    title: Editable;
    description: Editable;
    placeholder: Editable;
    buttonLabel: Editable;
    padding: string;
  };
  Banner: {
    text: Editable;
    ctaLabel: Editable;
    ctaHref: string;
    tone: "brand" | "dark" | "soft";
    padding: string;
  };
  Quote: {
    quote: Editable;
    author: Editable;
    role: Editable;
    padding: string;
  };
  Timeline: {
    title: Editable;
    items: { year: string; title: string; description: string }[];
    padding: string;
  };
  IconList: {
    title: Editable;
    items: { text: string }[];
    padding: string;
  };
  ProsCons: {
    title: Editable;
    prosTitle: Editable;
    consTitle: Editable;
    pros: { text: string }[];
    cons: { text: string }[];
    padding: string;
  };
  ProductCards: {
    title: Editable;
    subtitle: Editable;
    products: {
      name: string;
      price: string;
      description: string;
      imageUrl: string;
      href: string;
    }[];
    padding: string;
  };
  SocialLinks: {
    title: Editable;
    links: { label: string; href: string }[];
    padding: string;
  };
  FooterSimple: {
    brand: Editable;
    blurb: Editable;
    links: { label: string; href: string }[];
    copyright: Editable;
    padding: string;
  };
  TrustBadges: {
    title: Editable;
    items: { label: string; value: string }[];
    padding: string;
  };
  ContactForm: {
    title: Editable;
    description: Editable;
    nameLabel: Editable;
    emailLabel: Editable;
    messageLabel: Editable;
    submitLabel: Editable;
    padding: string;
  };
};

function SectionShell({
  padding,
  className = "bg-white",
  children,
}: {
  padding: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section style={{ padding }} className={className}>
      <div className="mx-auto max-w-5xl px-4">{children}</div>
    </section>
  );
}

export const customModuleComponents = {
  FeatureGrid: {
    label: "Features",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      subtitle: { type: "textarea" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          icon: { type: "text" as const },
          title: { type: "text" as const },
          description: { type: "textarea" as const },
        },
        getItemSummary: (item: { title?: string }) => item.title || "Feature",
      },
      columns: {
        type: "select" as const,
        options: [
          { label: "2", value: "2" },
          { label: "3", value: "3" },
          { label: "4", value: "4" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Tính năng nổi bật",
      subtitle: "Những điểm giúp sản phẩm/dịch vụ của bạn khác biệt.",
      items: [
        {
          icon: "⚡",
          title: "Nhanh chóng",
          description: "Triển khai trong vài phút, không cần code phức tạp.",
        },
        {
          icon: "🎯",
          title: "Tập trung chuyển đổi",
          description: "Bố cục tối ưu cho CTA và hành trình khách hàng.",
        },
        {
          icon: "📱",
          title: "Mobile-first",
          description: "Hiển thị đẹp trên điện thoại và máy tính.",
        },
      ],
      columns: "3" as const,
      padding: "64px",
    },
    render: ({
      title,
      subtitle,
      items,
      columns,
      padding,
    }: CustomModuleProps["FeatureGrid"]) => (
      <SectionShell padding={padding}>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
          {subtitle ? <p className="mt-3 text-slate-500">{subtitle}</p> : null}
        </div>
        <div
          className="mt-10 grid gap-6"
          style={{
            gridTemplateColumns: `repeat(${columns || 3}, minmax(0, 1fr))`,
          }}
        >
          {(items || []).map((item, i) => (
            <div
              key={i}
              className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-100"
            >
              <div className="text-2xl">{item.icon || "•"}</div>
              <h3 className="mt-3 text-lg font-semibold text-slate-900">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-slate-600">{item.description}</p>
            </div>
          ))}
        </div>
      </SectionShell>
    ),
  },

  FeatureSplit: {
    label: "Feature split",
    fields: {
      eyebrow: { type: "text" as const, contentEditable: true },
      title: { type: "text" as const, contentEditable: true },
      body: { type: "textarea" as const, contentEditable: true },
      imageUrl: imageUploadField("field.featureImage"),
      imageSide: {
        type: "radio" as const,
        options: [
          { label: "Left", value: "left" },
          { label: "Right", value: "right" },
        ],
      },
      ctaLabel: { type: "text" as const, contentEditable: true },
      ctaHref: pageLinkField("field.ctaLink"),
      padding: { type: "text" as const },
    },
    defaultProps: {
      eyebrow: "Giải pháp",
      title: "Làm rõ giá trị chỉ trong một khung hình",
      body: "Mô tả ngắn lợi ích chính, kèm hình sản phẩm hoặc minh họa.",
      imageUrl: "",
      imageSide: "right" as const,
      ctaLabel: "Xem thêm",
      ctaHref: "#",
      padding: "64px",
    },
    render: ({
      eyebrow,
      title,
      body,
      imageUrl,
      imageSide,
      ctaLabel,
      ctaHref,
      padding,
    }: CustomModuleProps["FeatureSplit"]) => (
      <SectionShell padding={padding}>
        <div
          className={`grid items-center gap-10 md:grid-cols-2 ${
            imageSide === "left" ? "" : ""
          }`}
        >
          <div className={imageSide === "left" ? "md:order-2" : ""}>
            <p className="text-sm font-semibold uppercase tracking-wide text-primary-600">
              {eyebrow}
            </p>
            <h2 className="mt-2 text-3xl font-bold text-slate-900">{title}</h2>
            <p className="mt-4 whitespace-pre-line text-slate-600">{body}</p>
            {ctaLabel ? (
              <div className="mt-6">
                <Link href={ctaHref || "#"} className="btn-primary inline-flex">
                  {ctaLabel}
                </Link>
              </div>
            ) : null}
          </div>
          <div
            className={`overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200 ${
              imageSide === "left" ? "md:order-1" : ""
            }`}
          >
            {imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imageUrl}
                alt=""
                className="aspect-[4/3] w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[4/3] items-center justify-center text-sm text-slate-400">
                Thêm ảnh
              </div>
            )}
          </div>
        </div>
      </SectionShell>
    ),
  },

  LogoCloud: {
    label: "Logo cloud",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      logos: {
        type: "array" as const,
        arrayFields: {
          name: { type: "text" as const },
          imageUrl: imageUploadField("field.logoImage"),
        },
        getItemSummary: (item: { name?: string }) => item.name || "Logo",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Được tin dùng bởi",
      logos: [
        { name: "Brand A", imageUrl: "" },
        { name: "Brand B", imageUrl: "" },
        { name: "Brand C", imageUrl: "" },
        { name: "Brand D", imageUrl: "" },
      ],
      padding: "48px",
    },
    render: ({ title, logos, padding }: CustomModuleProps["LogoCloud"]) => (
      <SectionShell padding={padding} className="bg-slate-50">
        <p className="text-center text-sm font-medium text-slate-500">{title}</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-8">
          {(logos || []).map((logo, i) =>
            logo.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={i}
                src={logo.imageUrl}
                alt={logo.name || "Logo"}
                className="h-10 w-auto max-w-[140px] object-contain opacity-70 grayscale"
              />
            ) : (
              <span
                key={i}
                className="rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-400 ring-1 ring-slate-200"
              >
                {logo.name || "Logo"}
              </span>
            )
          )}
        </div>
      </SectionShell>
    ),
  },

  Testimonials: {
    label: "Testimonials",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          quote: { type: "textarea" as const },
          name: { type: "text" as const },
          role: { type: "text" as const },
          avatarUrl: imageUploadField("field.avatar"),
        },
        getItemSummary: (item: { name?: string }) => item.name || "Review",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Khách hàng nói gì",
      items: [
        {
          quote: "Dễ dùng, dựng landing nhanh và trông chuyên nghiệp.",
          name: "Minh Anh",
          role: "Founder",
          avatarUrl: "",
        },
        {
          quote: "Đội sales thích vì chỉnh nội dung không cần nhờ IT.",
          name: "Hoàng Long",
          role: "Marketing Lead",
          avatarUrl: "",
        },
      ],
      padding: "64px",
    },
    render: ({
      title,
      items,
      padding,
    }: CustomModuleProps["Testimonials"]) => (
      <SectionShell padding={padding}>
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">
          {title}
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {(items || []).map((item, i) => (
            <blockquote
              key={i}
              className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-100"
            >
              <p className="text-slate-700">&ldquo;{item.quote}&rdquo;</p>
              <footer className="mt-4 flex items-center gap-3">
                {item.avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.avatarUrl}
                    alt=""
                    className="h-10 w-10 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary-100 text-sm font-bold text-primary-700">
                    {(item.name || "?").slice(0, 1)}
                  </div>
                )}
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500">{item.role}</p>
                </div>
              </footer>
            </blockquote>
          ))}
        </div>
      </SectionShell>
    ),
  },

  Pricing: {
    label: "Pricing",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      subtitle: { type: "textarea" as const, contentEditable: true },
      plans: {
        type: "array" as const,
        arrayFields: {
          name: { type: "text" as const },
          price: { type: "text" as const },
          period: { type: "text" as const },
          description: { type: "textarea" as const },
          features: {
            type: "textarea" as const,
          },
          ctaLabel: { type: "text" as const },
          ctaHref: pageLinkField("field.planLink"),
          highlighted: {
            type: "select" as const,
            options: [
              { label: "Normal", value: "no" },
              { label: "Highlight", value: "yes" },
            ],
          },
        },
        getItemSummary: (item: { name?: string }) => item.name || "Plan",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Bảng giá",
      subtitle: "Chọn gói phù hợp với nhu cầu của bạn.",
      plans: [
        {
          name: "Starter",
          price: "0đ",
          period: "/tháng",
          description: "Dùng thử nhanh",
          features: "1 website\nTemplate cơ bản\nHỗ trợ email",
          ctaLabel: "Bắt đầu",
          ctaHref: "#",
          highlighted: "no" as const,
        },
        {
          name: "Pro",
          price: "299k",
          period: "/tháng",
          description: "Cho đội marketing",
          features: "Không giới hạn trang\nTheme tùy chỉnh\nƯu tiên hỗ trợ",
          ctaLabel: "Chọn Pro",
          ctaHref: "#",
          highlighted: "yes" as const,
        },
        {
          name: "Business",
          price: "Liên hệ",
          period: "",
          description: "Doanh nghiệp lớn",
          features: "Nhiều site\nSSO\nSLA riêng",
          ctaLabel: "Liên hệ",
          ctaHref: "#",
          highlighted: "no" as const,
        },
      ],
      padding: "64px",
    },
    render: ({
      title,
      subtitle,
      plans,
      padding,
    }: CustomModuleProps["Pricing"]) => (
      <SectionShell padding={padding} className="bg-slate-50">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
          {subtitle ? <p className="mt-3 text-slate-500">{subtitle}</p> : null}
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {(plans || []).map((plan, i) => {
            const highlighted =
              plan.highlighted === true || plan.highlighted === "yes";
            return (
            <div
              key={i}
              className={`flex flex-col rounded-2xl bg-white p-6 ring-1 ${
                highlighted
                  ? "ring-2 ring-primary-500 shadow-md"
                  : "ring-slate-200"
              }`}
            >
              <h3 className="text-lg font-bold text-slate-900">{plan.name}</h3>
              <p className="mt-1 text-sm text-slate-500">{plan.description}</p>
              <p className="mt-4">
                <span className="text-3xl font-bold text-slate-900">
                  {plan.price}
                </span>
                <span className="text-sm text-slate-500">{plan.period}</span>
              </p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-slate-600">
                {(plan.features || "")
                  .split("\n")
                  .map((f) => f.trim())
                  .filter(Boolean)
                  .map((f, fi) => (
                    <li key={fi} className="flex gap-2">
                      <span className="text-primary-600">✓</span>
                      <span>{f}</span>
                    </li>
                  ))}
              </ul>
              <Link
                href={plan.ctaHref || "#"}
                className={`mt-6 inline-flex justify-center ${
                  highlighted ? "btn-primary" : "btn-secondary"
                }`}
              >
                {plan.ctaLabel || "Chọn"}
              </Link>
            </div>
            );
          })}
        </div>
      </SectionShell>
    ),
  },

  FAQ: {
    label: "FAQ",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          question: { type: "text" as const },
          answer: { type: "textarea" as const },
        },
        getItemSummary: (item: { question?: string }) =>
          item.question || "Question",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Câu hỏi thường gặp",
      items: [
        {
          question: "Tôi có thể tự sửa nội dung không?",
          answer: "Có. Dùng Builder kéo-thả, lưu và xem live ngay.",
        },
        {
          question: "Có hỗ trợ one-page không?",
          answer: "Có. Tạo section gắn Home và menu sẽ trỏ #slug.",
        },
        {
          question: "Xuất website được chưa?",
          answer: "Export đang hoàn thiện; bạn vẫn preview và publish live.",
        },
      ],
      padding: "64px",
    },
    render: ({ title, items, padding }: CustomModuleProps["FAQ"]) => (
      <SectionShell padding={padding}>
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">
          {title}
        </h2>
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {(items || []).map((item, i) => (
            <details
              key={i}
              className="group rounded-xl bg-slate-50 p-4 ring-1 ring-slate-100 open:bg-white open:shadow-sm"
            >
              <summary className="cursor-pointer list-none font-semibold text-slate-900 marker:content-none">
                <span className="flex items-center justify-between gap-3">
                  {item.question}
                  <span className="text-slate-400 group-open:rotate-45">+</span>
                </span>
              </summary>
              <p className="mt-3 whitespace-pre-line text-sm text-slate-600">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </SectionShell>
    ),
  },

  Team: {
    label: "Team",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      subtitle: { type: "textarea" as const, contentEditable: true },
      members: {
        type: "array" as const,
        arrayFields: {
          name: { type: "text" as const },
          role: { type: "text" as const },
          bio: { type: "textarea" as const },
          imageUrl: imageUploadField("field.teamPhoto"),
        },
        getItemSummary: (item: { name?: string }) => item.name || "Member",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Đội ngũ",
      subtitle: "Những người đứng sau sản phẩm.",
      members: [
        {
          name: "Lan Phương",
          role: "CEO",
          bio: "10 năm xây sản phẩm digital.",
          imageUrl: "",
        },
        {
          name: "Quốc Bảo",
          role: "Design",
          bio: "Chuyên landing & brand system.",
          imageUrl: "",
        },
        {
          name: "Thu Hà",
          role: "Growth",
          bio: "Tối ưu chuyển đổi & nội dung.",
          imageUrl: "",
        },
      ],
      padding: "64px",
    },
    render: ({
      title,
      subtitle,
      members,
      padding,
    }: CustomModuleProps["Team"]) => (
      <SectionShell padding={padding}>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
          {subtitle ? <p className="mt-3 text-slate-500">{subtitle}</p> : null}
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {(members || []).map((m, i) => (
            <div key={i} className="text-center">
              <div className="mx-auto aspect-square w-32 overflow-hidden rounded-full bg-slate-100 ring-1 ring-slate-200">
                {m.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.imageUrl}
                    alt={m.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-2xl font-bold text-slate-300">
                    {(m.name || "?").slice(0, 1)}
                  </div>
                )}
              </div>
              <h3 className="mt-4 font-semibold text-slate-900">{m.name}</h3>
              <p className="text-sm text-primary-600">{m.role}</p>
              {m.bio ? (
                <p className="mt-2 text-sm text-slate-500">{m.bio}</p>
              ) : null}
            </div>
          ))}
        </div>
      </SectionShell>
    ),
  },

  Steps: {
    label: "Steps / Process",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      subtitle: { type: "textarea" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          title: { type: "text" as const },
          description: { type: "textarea" as const },
        },
        getItemSummary: (item: { title?: string }) => item.title || "Step",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Cách hoạt động",
      subtitle: "Ba bước đơn giản để lên website.",
      items: [
        {
          title: "Chọn mẫu",
          description: "Duyệt gallery và xem trước template.",
        },
        {
          title: "Tùy chỉnh",
          description: "Sửa nội dung, màu, section one-page.",
        },
        {
          title: "Publish",
          description: "Mở live /w/{site} và chia sẻ link.",
        },
      ],
      padding: "64px",
    },
    render: ({
      title,
      subtitle,
      items,
      padding,
    }: CustomModuleProps["Steps"]) => (
      <SectionShell padding={padding}>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
          {subtitle ? <p className="mt-3 text-slate-500">{subtitle}</p> : null}
        </div>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {(items || []).map((item, i) => (
            <li key={i} className="relative rounded-2xl bg-slate-50 p-6">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary-600 text-sm font-bold text-white">
                {i + 1}
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{item.description}</p>
            </li>
          ))}
        </ol>
      </SectionShell>
    ),
  },

  Gallery: {
    label: "Gallery",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      images: {
        type: "array" as const,
        arrayFields: {
          url: imageUploadField("field.galleryImage"),
          alt: { type: "text" as const },
          caption: { type: "text" as const },
        },
        getItemSummary: (item: { alt?: string; caption?: string }) =>
          item.caption || item.alt || "Image",
      },
      columns: {
        type: "select" as const,
        options: [
          { label: "2", value: "2" },
          { label: "3", value: "3" },
          { label: "4", value: "4" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Thư viện ảnh",
      images: [
        { url: "", alt: "Photo 1", caption: "" },
        { url: "", alt: "Photo 2", caption: "" },
        { url: "", alt: "Photo 3", caption: "" },
      ],
      columns: "3" as const,
      padding: "48px",
    },
    render: ({
      title,
      images,
      columns,
      padding,
    }: CustomModuleProps["Gallery"]) => (
      <SectionShell padding={padding}>
        {title ? (
          <h2 className="mb-8 text-center text-2xl font-bold text-slate-900">
            {title}
          </h2>
        ) : null}
        <div
          className="grid gap-4"
          style={{
            gridTemplateColumns: `repeat(${columns || 3}, minmax(0, 1fr))`,
          }}
        >
          {(images || []).map((img, i) => (
            <figure
              key={i}
              className="overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200"
            >
              {img.url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={img.url}
                  alt={img.alt || ""}
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-xs text-slate-400">
                  Ảnh
                </div>
              )}
              {img.caption ? (
                <figcaption className="px-3 py-2 text-xs text-slate-500">
                  {img.caption}
                </figcaption>
              ) : null}
            </figure>
          ))}
        </div>
      </SectionShell>
    ),
  },

  ContactBlock: {
    label: "Contact info",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      address: { type: "textarea" as const, contentEditable: true },
      phone: { type: "text" as const, contentEditable: true },
      email: { type: "text" as const, contentEditable: true },
      hours: { type: "textarea" as const, contentEditable: true },
      mapUrl: { type: "text" as const },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Liên hệ",
      address: "123 Nguyễn Huệ, Quận 1, TP.HCM",
      phone: "0900 000 000",
      email: "hello@example.com",
      hours: "T2–T6: 9:00–18:00\nT7: 9:00–12:00",
      mapUrl: "",
      padding: "64px",
    },
    render: ({
      title,
      address,
      phone,
      email,
      hours,
      mapUrl,
      padding,
    }: CustomModuleProps["ContactBlock"]) => (
      <SectionShell padding={padding}>
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
            <dl className="mt-6 space-y-4 text-sm text-slate-600">
              {address ? (
                <div>
                  <dt className="font-semibold text-slate-900">Địa chỉ</dt>
                  <dd className="mt-1 whitespace-pre-line">{address}</dd>
                </div>
              ) : null}
              {phone ? (
                <div>
                  <dt className="font-semibold text-slate-900">Điện thoại</dt>
                  <dd className="mt-1">
                    <a href={`tel:${String(phone).replace(/\s/g, "")}`} className="hover:text-primary-600">
                      {phone}
                    </a>
                  </dd>
                </div>
              ) : null}
              {email ? (
                <div>
                  <dt className="font-semibold text-slate-900">Email</dt>
                  <dd className="mt-1">
                    <a href={`mailto:${email}`} className="hover:text-primary-600">
                      {email}
                    </a>
                  </dd>
                </div>
              ) : null}
              {hours ? (
                <div>
                  <dt className="font-semibold text-slate-900">Giờ làm việc</dt>
                  <dd className="mt-1 whitespace-pre-line">{hours}</dd>
                </div>
              ) : null}
            </dl>
          </div>
          <div className="overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200">
            {mapUrl ? (
              <iframe
                src={mapUrl}
                className="h-72 w-full md:h-full min-h-[280px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                title="Map"
              />
            ) : (
              <div className="flex h-72 items-center justify-center px-4 text-center text-sm text-slate-400 md:h-full">
                Dán Google Maps embed URL vào field mapUrl
              </div>
            )}
          </div>
        </div>
      </SectionShell>
    ),
  },

  Newsletter: {
    label: "Newsletter",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      description: { type: "textarea" as const, contentEditable: true },
      placeholder: { type: "text" as const, contentEditable: true },
      buttonLabel: { type: "text" as const, contentEditable: true },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Nhận tin mới",
      description: "Đăng ký để nhận ưu đãi và cập nhật sản phẩm.",
      placeholder: "Email của bạn",
      buttonLabel: "Đăng ký",
      padding: "48px",
    },
    render: ({
      title,
      description,
      placeholder,
      buttonLabel,
      padding,
    }: CustomModuleProps["Newsletter"]) => (
      <SectionShell padding={padding} className="bg-slate-900 text-white">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-2xl font-bold">{title}</h2>
          {description ? (
            <p className="mt-2 text-slate-300">{description}</p>
          ) : null}
          <form
            className="mt-6 flex flex-col gap-2 sm:flex-row"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              type="email"
              placeholder={
                typeof placeholder === "string" ? placeholder : "Email"
              }
              className="min-w-0 flex-1 rounded-xl border-0 bg-white px-4 py-3 text-sm text-slate-900"
              readOnly
            />
            <button type="submit" className="btn-primary shrink-0">
              {buttonLabel}
            </button>
          </form>
          <p className="mt-2 text-[11px] text-slate-400">
            Form demo — nối API email sau nếu cần.
          </p>
        </div>
      </SectionShell>
    ),
  },

  Banner: {
    label: "Promo banner",
    fields: {
      text: { type: "text" as const, contentEditable: true },
      ctaLabel: { type: "text" as const, contentEditable: true },
      ctaHref: pageLinkField("field.bannerLink"),
      tone: {
        type: "select" as const,
        options: [
          { label: "Brand", value: "brand" },
          { label: "Dark", value: "dark" },
          { label: "Soft", value: "soft" },
        ],
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      text: "Ưu đãi khai trương — giảm 20% tuần này",
      ctaLabel: "Nhận ngay",
      ctaHref: "#",
      tone: "brand" as const,
      padding: "12px",
    },
    render: ({
      text,
      ctaLabel,
      ctaHref,
      tone,
      padding,
    }: CustomModuleProps["Banner"]) => {
      const toneCls =
        tone === "dark"
          ? "bg-slate-900 text-white"
          : tone === "soft"
            ? "bg-slate-100 text-slate-800"
            : "bg-primary-600 text-white";
      return (
        <div style={{ padding }} className={`${toneCls} text-center text-sm`}>
          <span className="font-medium">{text}</span>
          {ctaLabel ? (
            <>
              {" · "}
              <Link href={ctaHref || "#"} className="underline underline-offset-2">
                {ctaLabel}
              </Link>
            </>
          ) : null}
        </div>
      );
    },
  },

  Quote: {
    label: "Quote",
    fields: {
      quote: { type: "textarea" as const, contentEditable: true },
      author: { type: "text" as const, contentEditable: true },
      role: { type: "text" as const, contentEditable: true },
      padding: { type: "text" as const },
    },
    defaultProps: {
      quote: "Một câu nói truyền cảm hứng hoặc social proof mạnh.",
      author: "Tên người",
      role: "Chức danh",
      padding: "64px",
    },
    render: ({ quote, author, role, padding }: CustomModuleProps["Quote"]) => (
      <SectionShell padding={padding} className="bg-slate-50">
        <figure className="mx-auto max-w-3xl text-center">
          <blockquote className="text-2xl font-medium leading-relaxed text-slate-800 sm:text-3xl">
            &ldquo;{quote}&rdquo;
          </blockquote>
          <figcaption className="mt-6 text-sm text-slate-500">
            <span className="font-semibold text-slate-800">{author}</span>
            {role ? ` — ${role}` : null}
          </figcaption>
        </figure>
      </SectionShell>
    ),
  },

  Timeline: {
    label: "Timeline",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          year: { type: "text" as const },
          title: { type: "text" as const },
          description: { type: "textarea" as const },
        },
        getItemSummary: (item: { year?: string; title?: string }) =>
          `${item.year || ""} ${item.title || "Event"}`.trim(),
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Hành trình",
      items: [
        {
          year: "2021",
          title: "Khởi đầu",
          description: "Ra mắt phiên bản đầu tiên.",
        },
        {
          year: "2023",
          title: "Mở rộng",
          description: "Phục vụ hàng nghìn khách hàng.",
        },
        {
          year: "2026",
          title: "Site builder",
          description: "Template + one-page + theme.",
        },
      ],
      padding: "64px",
    },
    render: ({ title, items, padding }: CustomModuleProps["Timeline"]) => (
      <SectionShell padding={padding}>
        <h2 className="text-center text-2xl font-bold text-slate-900 sm:text-3xl">
          {title}
        </h2>
        <ol className="relative mx-auto mt-10 max-w-2xl space-y-8 border-l border-slate-200 pl-6">
          {(items || []).map((item, i) => (
            <li key={i} className="relative">
              <span className="absolute -left-[1.55rem] top-1 h-3 w-3 rounded-full bg-primary-600 ring-4 ring-white" />
              <p className="text-xs font-bold uppercase tracking-wide text-primary-600">
                {item.year}
              </p>
              <h3 className="mt-1 font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-1 text-sm text-slate-600">{item.description}</p>
            </li>
          ))}
        </ol>
      </SectionShell>
    ),
  },

  IconList: {
    label: "Checklist",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          text: { type: "text" as const },
        },
        getItemSummary: (item: { text?: string }) => item.text || "Item",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Bạn nhận được gì",
      items: [
        { text: "Template sẵn dùng" },
        { text: "Chỉnh màu & font" },
        { text: "Section one-page" },
        { text: "Xuất bản live nhanh" },
      ],
      padding: "48px",
    },
    render: ({ title, items, padding }: CustomModuleProps["IconList"]) => (
      <SectionShell padding={padding}>
        <h2 className="text-xl font-bold text-slate-900">{title}</h2>
        <ul className="mt-4 space-y-3">
          {(items || []).map((item, i) => (
            <li key={i} className="flex items-start gap-3 text-slate-700">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-100 text-xs text-primary-700">
                ✓
              </span>
              <span>{item.text}</span>
            </li>
          ))}
        </ul>
      </SectionShell>
    ),
  },

  ProsCons: {
    label: "Pros / Cons",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      prosTitle: { type: "text" as const, contentEditable: true },
      consTitle: { type: "text" as const, contentEditable: true },
      pros: {
        type: "array" as const,
        arrayFields: { text: { type: "text" as const } },
        getItemSummary: (item: { text?: string }) => item.text || "Pro",
      },
      cons: {
        type: "array" as const,
        arrayFields: { text: { type: "text" as const } },
        getItemSummary: (item: { text?: string }) => item.text || "Con",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "So sánh nhanh",
      prosTitle: "Ưu điểm",
      consTitle: "Nhược điểm",
      pros: [
        { text: "Dựng nhanh" },
        { text: "Không cần code" },
        { text: "Theme theo trang" },
      ],
      cons: [
        { text: "Export ZIP chưa sẵn" },
        { text: "Cần backend chạy local" },
      ],
      padding: "48px",
    },
    render: ({
      title,
      prosTitle,
      consTitle,
      pros,
      cons,
      padding,
    }: CustomModuleProps["ProsCons"]) => (
      <SectionShell padding={padding}>
        <h2 className="mb-8 text-center text-2xl font-bold text-slate-900">
          {title}
        </h2>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50 p-6 ring-1 ring-emerald-100">
            <h3 className="font-bold text-emerald-900">{prosTitle}</h3>
            <ul className="mt-3 space-y-2 text-sm text-emerald-900/80">
              {(pros || []).map((p, i) => (
                <li key={i}>+ {p.text}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl bg-rose-50 p-6 ring-1 ring-rose-100">
            <h3 className="font-bold text-rose-900">{consTitle}</h3>
            <ul className="mt-3 space-y-2 text-sm text-rose-900/80">
              {(cons || []).map((c, i) => (
                <li key={i}>− {c.text}</li>
              ))}
            </ul>
          </div>
        </div>
      </SectionShell>
    ),
  },

  ProductCards: {
    label: "Products",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      subtitle: { type: "textarea" as const, contentEditable: true },
      products: {
        type: "array" as const,
        arrayFields: {
          name: { type: "text" as const },
          price: { type: "text" as const },
          description: { type: "textarea" as const },
          imageUrl: imageUploadField("field.productImage"),
          href: pageLinkField("field.productLink"),
        },
        getItemSummary: (item: { name?: string }) => item.name || "Product",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Sản phẩm",
      subtitle: "Gợi ý bán chạy.",
      products: [
        {
          name: "Gói cơ bản",
          price: "199.000đ",
          description: "Phù hợp cửa hàng nhỏ.",
          imageUrl: "",
          href: "#",
        },
        {
          name: "Gói nâng cao",
          price: "499.000đ",
          description: "Nhiều trang & theme.",
          imageUrl: "",
          href: "#",
        },
        {
          name: "Gói doanh nghiệp",
          price: "Liên hệ",
          description: "Tùy chỉnh theo nhu cầu.",
          imageUrl: "",
          href: "#",
        },
      ],
      padding: "64px",
    },
    render: ({
      title,
      subtitle,
      products,
      padding,
    }: CustomModuleProps["ProductCards"]) => (
      <SectionShell padding={padding}>
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h2>
          {subtitle ? <p className="mt-3 text-slate-500">{subtitle}</p> : null}
        </div>
        <div className="mt-10 grid gap-6 sm:grid-cols-2 md:grid-cols-3">
          {(products || []).map((p, i) => (
            <Link
              key={i}
              href={p.href || "#"}
              className="overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200 transition hover:shadow-md"
            >
              <div className="aspect-[4/3] bg-slate-100">
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={p.imageUrl}
                    alt={p.name}
                    className="h-full w-full object-cover"
                  />
                ) : null}
              </div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{p.name}</h3>
                  <span className="shrink-0 text-sm font-bold text-primary-600">
                    {p.price}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">{p.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </SectionShell>
    ),
  },

  SocialLinks: {
    label: "Social links",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      links: {
        type: "array" as const,
        arrayFields: {
          label: { type: "text" as const },
          href: { type: "text" as const },
        },
        getItemSummary: (item: { label?: string }) => item.label || "Link",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Theo dõi chúng tôi",
      links: [
        { label: "Facebook", href: "https://facebook.com" },
        { label: "Instagram", href: "https://instagram.com" },
        { label: "YouTube", href: "https://youtube.com" },
        { label: "Zalo", href: "#" },
      ],
      padding: "32px",
    },
    render: ({ title, links, padding }: CustomModuleProps["SocialLinks"]) => (
      <SectionShell padding={padding}>
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-between">
          <p className="font-semibold text-slate-900">{title}</p>
          <div className="flex flex-wrap justify-center gap-3">
            {(links || []).map((l, i) => (
              <a
                key={i}
                href={l.href || "#"}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full bg-slate-100 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-primary-50 hover:text-primary-700"
              >
                {l.label}
              </a>
            ))}
          </div>
        </div>
      </SectionShell>
    ),
  },

  FooterSimple: {
    label: "Footer",
    fields: {
      brand: { type: "text" as const, contentEditable: true },
      blurb: { type: "textarea" as const, contentEditable: true },
      links: {
        type: "array" as const,
        arrayFields: {
          label: { type: "text" as const },
          href: pageLinkField("field.footerLink"),
        },
        getItemSummary: (item: { label?: string }) => item.label || "Link",
      },
      copyright: { type: "text" as const, contentEditable: true },
      padding: { type: "text" as const },
    },
    defaultProps: {
      brand: "Site Builder",
      blurb: "Xây website từ template — chỉnh sửa — publish.",
      links: [
        { label: "Trang chủ", href: "#" },
        { label: "Liên hệ", href: "#" },
        { label: "Chính sách", href: "#" },
      ],
      copyright: "© 2026 All rights reserved.",
      padding: "48px",
    },
    render: ({
      brand,
      blurb,
      links,
      copyright,
      padding,
    }: CustomModuleProps["FooterSimple"]) => (
      <footer style={{ padding }} className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 sm:flex-row sm:justify-between">
          <div className="max-w-sm">
            <p className="text-lg font-bold text-slate-900">{brand}</p>
            {blurb ? <p className="mt-2 text-sm text-slate-500">{blurb}</p> : null}
          </div>
          <nav className="flex flex-wrap gap-4 text-sm">
            {(links || []).map((l, i) => (
              <Link
                key={i}
                href={l.href || "#"}
                className="text-slate-600 hover:text-primary-600"
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mx-auto mt-8 max-w-5xl px-4 text-xs text-slate-400">
          {copyright}
        </p>
      </footer>
    ),
  },

  TrustBadges: {
    label: "Trust badges",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      items: {
        type: "array" as const,
        arrayFields: {
          label: { type: "text" as const },
          value: { type: "text" as const },
        },
        getItemSummary: (item: { label?: string }) => item.label || "Badge",
      },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Cam kết",
      items: [
        { label: "Bảo hành", value: "12 tháng" },
        { label: "Đổi trả", value: "7 ngày" },
        { label: "Thanh toán", value: "COD / CK" },
        { label: "Hỗ trợ", value: "24/7" },
      ],
      padding: "32px",
    },
    render: ({ title, items, padding }: CustomModuleProps["TrustBadges"]) => (
      <SectionShell padding={padding}>
        {title ? (
          <p className="mb-4 text-center text-sm font-medium text-slate-500">
            {title}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {(items || []).map((item, i) => (
            <div
              key={i}
              className="rounded-xl bg-slate-50 px-3 py-4 text-center ring-1 ring-slate-100"
            >
              <p className="text-sm font-bold text-slate-900">{item.value}</p>
              <p className="mt-1 text-xs text-slate-500">{item.label}</p>
            </div>
          ))}
        </div>
      </SectionShell>
    ),
  },

  ContactForm: {
    label: "Contact form",
    fields: {
      title: { type: "text" as const, contentEditable: true },
      description: { type: "textarea" as const, contentEditable: true },
      nameLabel: { type: "text" as const },
      emailLabel: { type: "text" as const },
      messageLabel: { type: "text" as const },
      submitLabel: { type: "text" as const },
      padding: { type: "text" as const },
    },
    defaultProps: {
      title: "Gửi tin nhắn",
      description: "Chúng tôi sẽ phản hồi sớm nhất có thể.",
      nameLabel: "Họ tên",
      emailLabel: "Email",
      messageLabel: "Nội dung",
      submitLabel: "Gửi",
      padding: "64px",
    },
    render: ({
      title,
      description,
      nameLabel,
      emailLabel,
      messageLabel,
      submitLabel,
      padding,
    }: CustomModuleProps["ContactForm"]) => (
      <SectionShell padding={padding}>
        <div className="mx-auto max-w-lg">
          <h2 className="text-2xl font-bold text-slate-900">{title}</h2>
          {description ? (
            <p className="mt-2 text-slate-500">{description}</p>
          ) : null}
          <form
            className="mt-6 space-y-4"
            onSubmit={(e) => e.preventDefault()}
          >
            <label className="block text-sm">
              <span className="font-medium text-slate-700">{nameLabel}</span>
              <input
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                readOnly
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">{emailLabel}</span>
              <input
                type="email"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                readOnly
              />
            </label>
            <label className="block text-sm">
              <span className="font-medium text-slate-700">{messageLabel}</span>
              <textarea
                rows={4}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2"
                readOnly
              />
            </label>
            <button type="submit" className="btn-primary">
              {submitLabel}
            </button>
            <p className="text-[11px] text-slate-400">
              Form demo UI — nối API gửi mail sau.
            </p>
          </form>
        </div>
      </SectionShell>
    ),
  },
};
