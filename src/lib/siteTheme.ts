export type SiteTheme = {
  primary: string;
  accent: string;
  font: string;
};

export const DEFAULT_SITE_THEME: SiteTheme = {
  primary: "#ec4899",
  accent: "#2563eb",
  font: "inter",
};

export const SITE_FONT_OPTIONS = [
  { id: "inter", label: "Inter", css: "var(--font-inter), ui-sans-serif, system-ui, sans-serif" },
  {
    id: "be-vietnam",
    label: "Be Vietnam Pro",
    css: "var(--font-be-vietnam), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "space-grotesk",
    label: "Space Grotesk",
    css: "var(--font-space-grotesk), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "dm-sans",
    label: "DM Sans",
    css: "var(--font-dm-sans), ui-sans-serif, system-ui, sans-serif",
  },
  {
    id: "merriweather",
    label: "Merriweather",
    css: "var(--font-merriweather), ui-serif, Georgia, serif",
  },
  {
    id: "playfair",
    label: "Playfair Display",
    css: "var(--font-playfair), ui-serif, Georgia, serif",
  },
] as const;

export function fontCss(fontId: string): string {
  return (
    SITE_FONT_OPTIONS.find((f) => f.id === fontId)?.css ||
    SITE_FONT_OPTIONS[0].css
  );
}

/** Mix hex toward black/white for shade tokens used by Tailwind primary/accent. */
function mix(hex: string, toward: "white" | "black", amount: number): string {
  const raw = hex.replace("#", "");
  if (raw.length !== 6) return hex;
  const r = parseInt(raw.slice(0, 2), 16);
  const g = parseInt(raw.slice(2, 4), 16);
  const b = parseInt(raw.slice(4, 6), 16);
  const t = toward === "white" ? 255 : 0;
  const mixCh = (c: number) =>
    Math.round(c + (t - c) * amount)
      .toString(16)
      .padStart(2, "0");
  return `#${mixCh(r)}${mixCh(g)}${mixCh(b)}`;
}

export function themeToCssVars(theme: SiteTheme): Record<string, string> {
  const primary = theme.primary || DEFAULT_SITE_THEME.primary;
  const accent = theme.accent || DEFAULT_SITE_THEME.accent;
  return {
    "--color-primary-50": mix(primary, "white", 0.92),
    "--color-primary-100": mix(primary, "white", 0.85),
    "--color-primary-200": mix(primary, "white", 0.7),
    "--color-primary-300": mix(primary, "white", 0.5),
    "--color-primary-400": mix(primary, "white", 0.25),
    "--color-primary-500": primary,
    "--color-primary-600": mix(primary, "black", 0.12),
    "--color-primary-700": mix(primary, "black", 0.25),
    "--color-accent-50": mix(accent, "white", 0.92),
    "--color-accent-100": mix(accent, "white", 0.85),
    "--color-accent-500": accent,
    "--color-accent-600": mix(accent, "black", 0.12),
    "--color-accent-700": mix(accent, "black", 0.25),
    "--font-sans": fontCss(theme.font || DEFAULT_SITE_THEME.font),
    fontFamily: fontCss(theme.font || DEFAULT_SITE_THEME.font),
  };
}

export function normalizeTheme(raw?: Partial<SiteTheme> | null): SiteTheme {
  return {
    primary: raw?.primary || DEFAULT_SITE_THEME.primary,
    accent: raw?.accent || DEFAULT_SITE_THEME.accent,
    font: raw?.font || DEFAULT_SITE_THEME.font,
  };
}
