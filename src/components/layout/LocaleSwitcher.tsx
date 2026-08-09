"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setUserLocale } from "@/i18n/actions";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/helpers";

export function LocaleSwitcher({ className }: { className?: string }) {
  const t = useTranslations("nav.lang");
  const locale = useLocale();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const switchTo = (next: Locale) => {
    startTransition(async () => {
      await setUserLocale(next);
      router.refresh();
    });
  };

  return (
    <div
      className={cn(
        "flex overflow-hidden rounded-lg border border-slate-200 text-xs font-semibold",
        pending && "opacity-60",
        className
      )}
    >
      <button
        type="button"
        disabled={pending}
        onClick={() => switchTo("en")}
        className={cn(
          "px-2.5 py-1.5",
          locale === "en"
            ? "bg-slate-900 text-white"
            : "bg-white text-slate-600 hover:bg-slate-50"
        )}
      >
        {t("en")}
      </button>
      <button
        type="button"
        disabled={pending}
        onClick={() => switchTo("vi")}
        className={cn(
          "px-2.5 py-1.5",
          locale === "vi"
            ? "bg-slate-900 text-white"
            : "bg-white text-slate-600 hover:bg-slate-50"
        )}
      >
        {t("vi")}
      </button>
    </div>
  );
}
