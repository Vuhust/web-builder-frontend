export type ProductCategory = "necklace" | "bracelet" | "ring" | "earring";

export interface Product {
  id: string;
  slug: string;
  code: string;
  name: string;
  category: ProductCategory;
  price: number;
  originalPrice?: number;
  material: string;
  size?: string;
  description: string;
  shortDescription: string;
  image: string;
  images: string[];
  tags: string[];
  inStock: boolean;
  freeShipping: boolean;
}

export interface Category {
  id: ProductCategory;
  name: string;
  nameVi: string;
  slug: string;
  emoji: string;
  description: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface Province {
  code: string;
  name: string;
  type?: string;
}

export interface District {
  code: string;
  name: string;
  provinceCode: string;
}

export interface Ward {
  code: string;
  name: string;
  provinceCode: string;
  type?: string;
}

export interface Address {
  id?: string;
  fullName: string;
  phone: string;
  provinceCode: string;
  provinceName: string;
  districtCode?: string;
  districtName?: string;
  wardCode: string;
  wardName: string;
  street: string;
  note?: string;
  lat?: number;
  lng?: number;
  isDefault?: boolean;
}

/** COD lead order (no product line items). */
export type OrderStatus = "pending" | "confirmed" | "cancelled";

export interface Order {
  id: string;
  fullName: string;
  phone: string;
  provinceCode: string;
  provinceName: string;
  wardCode: string;
  wardName: string;
  street: string;
  note: string;
  lat: number | null;
  lng: number | null;
  paymentMethod: "cod";
  status: OrderStatus;
  createdAt: string;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string;
  avatar?: string;
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface Review {
  id: string;
  productId: string;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface SitePageSection {
  id: string;
  title: string;
  body: string;
}

export type PageBlockType = "hero" | "products" | "text" | "cta";

export interface HeroBlock {
  id: string;
  type: "hero";
  title: string;
  subtitle: string;
  body: string;
  ctaLabel: string;
}

export interface ProductsBlock {
  id: string;
  type: "products";
  title: string;
  productIds: string[];
  columns: 1 | 2 | 3;
}

export interface TextBlock {
  id: string;
  type: "text";
  title: string;
  body: string;
}

export interface CtaBlock {
  id: string;
  type: "cta";
  title: string;
  body: string;
  buttonLabel: string;
}

export type PageBlock = HeroBlock | ProductsBlock | TextBlock | CtaBlock;

export interface SiteSettings {
  pageEnabled: boolean;
  menuLabel: string;
  blocks: PageBlock[];
  /** @deprecated kept for older payloads */
  pageTitle?: string;
  pageSubtitle?: string;
  introText?: string;
  featuredProductIds?: string[];
  sections?: SitePageSection[];
  ctaLabel?: string;
  updatedAt?: string;
}
