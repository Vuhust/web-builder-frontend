"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/helpers";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import {
  ImageIcon,
  LayoutTemplate,
  Home,
  Globe,
} from "lucide-react";

export function AdminNav() {
  const pathname = usePathname();
  const t = useTranslations();

  const hideChrome =
    pathname?.startsWith("/admin/builder") ||
    pathname?.startsWith("/admin/preview") ||
    pathname?.startsWith("/admin/export");

  if (hideChrome) return null;

  const links = [
    { href: "/admin/sites", label: t("nav.sites"), icon: Globe },
    { href: "/admin/media", label: t("nav.media"), icon: ImageIcon },
    { href: "/admin", label: t("nav.overview"), icon: Home },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/admin/sites" className="flex items-center gap-2">
          <LayoutTemplate className="h-5 w-5 text-pink-600" />
          <span className="font-bold text-slate-900">{t("app.name")}</span>
        </Link>
        <div className="flex items-center gap-3">
          <nav className="flex items-center gap-1">
            {links.map(({ href, label, icon: Icon }) => {
              const active =
                href === "/admin"
                  ? pathname === "/admin"
                  : pathname === href || pathname?.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium",
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <LocaleSwitcher />
        </div>
      </div>
    </header>
  );
}
