"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/helpers";
import { Button } from "@/components/common/Button";
import { LocaleSwitcher } from "@/components/layout/LocaleSwitcher";
import { useAuth } from "@/features/auth/AuthProvider";

type NavItem = { href: string; label: string };

/**
 * Single app navbar (marketing + workspace).
 * Published customer sites keep SiteHeader for their own page menu.
 */
export function AppNav({ trailing }: { trailing?: ReactNode } = {}) {  const t = useTranslations();
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useAuth();

  const hideChrome =
    pathname?.startsWith("/admin/builder") ||
    pathname?.startsWith("/admin/preview");
  if (hideChrome) return null;

  const inWorkspace = Boolean(pathname?.startsWith("/admin"));

  const items: NavItem[] = [
    { href: "/#templates", label: t("nav.templates") },
    ...(user ? [{ href: "/admin/sites", label: t("nav.mySites") }] : []),
    ...(inWorkspace && user
      ? [
          { href: "/admin/pages", label: t("nav.pages") },
          { href: "/admin/media", label: t("nav.media") },
        ]
      : []),
  ];

  const isActive = (item: NavItem) => {
    if (item.href.startsWith("/#")) {
      return pathname === "/" || Boolean(pathname?.startsWith("/templates"));
    }
    if (item.href === "/admin/sites") {
      return (
        pathname === "/admin" ||
        pathname === "/admin/sites" ||
        Boolean(pathname?.startsWith("/admin/sites"))
      );
    }
    return (
      pathname === item.href || Boolean(pathname?.startsWith(`${item.href}/`))
    );
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <Link href="/" className="shrink-0 text-lg font-bold text-slate-900">
            {t("app.name")}
          </Link>
          <nav className="flex flex-wrap items-center gap-0.5">
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-2.5 py-1.5 text-sm font-medium",
                  isActive(item)
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {trailing}
          <LocaleSwitcher />
          {!loading && user ? (
            <>
              <span className="hidden max-w-[120px] truncate text-xs text-slate-500 sm:inline">
                {user.name}
              </span>
              <button
                type="button"
                onClick={() => {
                  logout();
                  router.push("/");
                }}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                title={t("nav.logout")}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{t("nav.logout")}</span>
              </button>
            </>
          ) : (
            <Link href={`/login?next=${encodeURIComponent(pathname || "/")}`}>
              <Button size="sm">{t("home.signIn")}</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
