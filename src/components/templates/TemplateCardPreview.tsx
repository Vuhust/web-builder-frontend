"use client";

import { Render, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import { SiteThemeScope } from "@/components/theme/SiteThemeScope";
import { puckConfig } from "@/puck/config";
import { normalizeTheme, type SiteTheme } from "@/lib/siteTheme";

type Props = {
  data: Data | null | undefined;
  theme?: Partial<SiteTheme> | null;
  className?: string;
};

/** Scaled Puck render for gallery cards (1280px canvas → card width). */
export function TemplateCardPreview({ data, theme, className }: Props) {
  if (!data?.content?.length) {
    return (
      <div
        className={`flex aspect-[16/10] items-center justify-center bg-slate-100 text-xs text-slate-400 ${className || ""}`}
      >
        —
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[16/10] overflow-hidden bg-white ${className || ""}`}
      aria-hidden
    >
      <div className="pointer-events-none absolute left-0 top-0 h-[400%] w-[400%] origin-top-left scale-[0.25] select-none">
        <SiteThemeScope theme={normalizeTheme(theme)} className="min-h-[1600px] bg-white">
          <Render config={puckConfig} data={data} />
        </SiteThemeScope>
      </div>
    </div>
  );
}
