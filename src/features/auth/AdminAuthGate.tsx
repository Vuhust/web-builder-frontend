"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/features/auth/AuthProvider";
import { Loading } from "@/components/common/Loading";
import { useTranslations } from "next-intl";

export function AdminAuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const t = useTranslations();

  useEffect(() => {
    if (loading) return;
    if (!user) {
      const next = encodeURIComponent(pathname || "/admin/sites");
      router.replace(`/login?next=${next}`);
    }
  }, [loading, user, router, pathname]);

  if (loading) {
    return <Loading className="py-32" text={t("common.loading")} />;
  }
  if (!user) {
    return <Loading className="py-32" text={t("login.required")} />;
  }
  return <>{children}</>;
}
