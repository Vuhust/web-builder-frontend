"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  normalizeTheme,
  themeToCssVars,
  type SiteTheme,
} from "@/lib/siteTheme";

export function SiteThemeScope({
  theme,
  className,
  children,
}: {
  theme?: Partial<SiteTheme> | null;
  className?: string;
  children: ReactNode;
}) {
  const vars = themeToCssVars(normalizeTheme(theme)) as CSSProperties;
  return (
    <div className={className} style={vars}>
      {children}
    </div>
  );
}
