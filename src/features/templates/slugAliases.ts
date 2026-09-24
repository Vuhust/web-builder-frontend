/** Retired template slugs → canonical slug (keep in sync with TemplateSlugAliases.java). */
const ALIASES: Record<string, string> = {
  "landing-studio": "agency-creative",
  "saas-hr": "saas-b2b",
  "fintech-wallet": "saas-b2b",
  "coworking-space": "saas-b2b",
  "cleaning-service": "saas-b2b",
  "insurance-agency": "saas-b2b",
  "shop-gadget": "two-column-shop",
  "shop-kids": "two-column-shop",
  "shop-organic": "two-column-shop",
  "pet-care": "two-column-shop",
  "bakery-shop": "two-column-shop",
  "shop-jewelry": "shop-beauty",
  "shop-coffee": "shop-beauty",
  "architecture-studio": "business-corp",
  "consulting-biz": "business-corp",
  "realestate-agency": "business-corp",
  "education-school": "business-corp",
  "construction-build": "business-corp",
  "accounting-firm": "agency-marketing",
  "logistics-freight": "agency-marketing",
  "interior-design": "portfolio-designer",
  "music-artist": "portfolio-designer",
  "clinic-medical": "clinic-dental",
  "yoga-studio": "fitness-gym",
  "salon-hair": "spa-wellness",
};

export function resolveTemplateSlug(slug: string): string {
  const key = slug.trim();
  return ALIASES[key] ?? key;
}

export function isRetiredTemplateSlug(slug: string): boolean {
  return Object.prototype.hasOwnProperty.call(ALIASES, slug.trim());
}
