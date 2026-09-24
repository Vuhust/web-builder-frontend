"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  DEFAULT_SITE_THEME,
  normalizeTheme,
  type SiteTheme,
} from "@/lib/siteTheme";
import { SiteThemeScope } from "@/components/theme/SiteThemeScope";

type PageThemeContextValue = {
  theme: SiteTheme;
  setTheme: (theme: Partial<SiteTheme> | null | undefined) => void;
};

const PageThemeContext = createContext<PageThemeContextValue | null>(null);

export function PageThemeProvider({
  initialTheme,
  children,
}: {
  initialTheme?: Partial<SiteTheme> | null;
  children: ReactNode;
}) {
  const [theme, setThemeState] = useState<SiteTheme>(() =>
    normalizeTheme(initialTheme)
  );

  const setTheme = useCallback((next: Partial<SiteTheme> | null | undefined) => {
    setThemeState(normalizeTheme(next ?? DEFAULT_SITE_THEME));
  }, []);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);

  return (
    <PageThemeContext.Provider value={value}>
      <SiteThemeScope theme={theme} className="min-h-screen bg-[#f8f9fa]">
        {children}
      </SiteThemeScope>
    </PageThemeContext.Provider>
  );
}

export function usePageTheme() {
  const ctx = useContext(PageThemeContext);
  if (!ctx) {
    throw new Error("usePageTheme must be used within PageThemeProvider");
  }
  return ctx;
}
