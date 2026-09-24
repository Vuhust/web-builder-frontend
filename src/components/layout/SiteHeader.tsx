"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { apiUrl } from "@/lib/apiBase";

type NavNode = {
  slug: string;
  menuLabel: string;
  publicPath: string | null;
  isSection: boolean;
  isHomeSection?: boolean;
  children: NavNode[];
};

function NavLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: React.ReactNode;
}) {
  const hashIdx = href.indexOf("#");
  if (hashIdx >= 0) {
    return (
      <a
        href={href}
        className={className}
        onClick={(e) => {
          const path = href.slice(0, hashIdx) || "/";
          const id = href.slice(hashIdx + 1);
          if (
            typeof window !== "undefined" &&
            window.location.pathname.replace(/\/$/, "") ===
              path.replace(/\/$/, "")
          ) {
            e.preventDefault();
            const el = document.getElementById(id);
            if (el) {
              window.history.pushState(null, "", href);
              el.scrollIntoView({ behavior: "smooth", block: "start" });
            }
          }
        }}
      >
        {children}
      </a>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

function NestedChildList({
  nodes,
  nested,
}: {
  nodes: NavNode[];
  nested?: boolean;
}) {
  return (
    <div
      className={
        nested
          ? "absolute left-full top-0 z-50 min-w-[160px] pl-1"
          : "absolute left-0 top-full z-50 min-w-[160px] pt-2"
      }
    >
      <div className="rounded-xl border border-slate-100 bg-white py-1 shadow-lg">
        {nodes.map((child) =>
          child.children.length ? (
            <NavSubmenu key={child.slug} node={child} />
          ) : child.publicPath ? (
            <NavLink
              key={child.slug}
              href={child.publicPath}
              className="block px-4 py-2 text-sm text-slate-600 hover:bg-pink-50 hover:text-pink-600"
            >
              {child.menuLabel}
            </NavLink>
          ) : (
            <span
              key={child.slug}
              className="block px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-400"
            >
              {child.menuLabel}
            </span>
          )
        )}
      </div>
    </div>
  );
}

function NavSubmenu({ node }: { node: NavNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <div className="flex items-center justify-between gap-1 px-4 py-2 text-sm text-slate-600 hover:bg-pink-50 hover:text-pink-600">
        {node.publicPath ? (
          <NavLink href={node.publicPath} className="min-w-0 flex-1 truncate">
            {node.menuLabel}
          </NavLink>
        ) : (
          <span className="min-w-0 flex-1 truncate">{node.menuLabel}</span>
        )}
        <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
      </div>
      {open ? <NestedChildList nodes={node.children} nested /> : null}
    </div>
  );
}

function NavDropdown({ node }: { node: NavNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div
      className="relative"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      {node.publicPath ? (
        <NavLink
          href={node.publicPath}
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-700 hover:text-pink-600"
        >
          {node.menuLabel}
          <ChevronDown className="h-3.5 w-3.5 opacity-50" />
        </NavLink>
      ) : (
        <button
          type="button"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-700"
        >
          {node.menuLabel}
          <ChevronDown className="h-3.5 w-3.5 opacity-50" />
        </button>
      )}
      {open ? <NestedChildList nodes={node.children} /> : null}
    </div>
  );
}

/** Public site chrome for /w/[site] live pages */
export function SiteHeader({ siteSlug }: { siteSlug: string }) {
  const t = useTranslations();
  const { data: tree } = useQuery({
    queryKey: ["pages-nav", siteSlug],
    queryFn: async () => {
      const res = await fetch(
        apiUrl(`/api/pages?site=${encodeURIComponent(siteSlug)}`)
      );
      const json = await res.json();
      if (!json.success) return [] as NavNode[];
      return (json.navTree || []) as NavNode[];
    },
    enabled: Boolean(siteSlug),
  });

  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
        <Link
          href={`/w/${siteSlug}`}
          className="text-sm font-bold text-slate-900"
        >
          {t("app.name")}
        </Link>
        <nav className="flex flex-wrap items-center gap-5">
          {(tree || []).map((node) =>
            node.children.length ? (
              <NavDropdown key={node.slug} node={node} />
            ) : node.publicPath ? (
              <NavLink
                key={node.slug}
                href={node.publicPath}
                className="text-sm font-medium text-slate-700 hover:text-pink-600"
              >
                {node.menuLabel}
              </NavLink>
            ) : (
              <span
                key={node.slug}
                className="text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                {node.menuLabel}
              </span>
            )
          )}
        </nav>
      </div>
    </header>
  );
}
