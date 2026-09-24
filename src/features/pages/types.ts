export type PageItem = {
  slug: string;
  title: string;
  menuLabel: string;
  enabled: boolean;
  showInNav?: boolean;
  sortOrder?: number;
  parentSlug?: string | null;
  isSection?: boolean;
  isHomeSection?: boolean;
  isHome?: boolean;
  updatedAt: string;
  publicPath: string | null;
  editPath: string | null;
  previewPath: string | null;
  kind?: "site" | "section" | "homeSection";
};

export type TemplateOpt = { id: string; label: string; description: string };

export type ParentOption = { slug: string; label: string };

export type OrderedRow = { page: PageItem; depth: number };
