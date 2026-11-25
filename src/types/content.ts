import type { CategoryId } from "@/types/market";

export type CtaType = "category" | "product" | "deals" | "custom";

export interface CtaConfig {
  type: CtaType;
  /** Category id, product id, or a custom URL/relative path. Unused for deals. */
  value: string;
}

export interface HeroBanner {
  id: string;
  /** Uploaded media URL/path. Empty falls back to a branded placeholder. */
  image: string;
  eyebrow: string;
  heading: string;
  subtitle: string;
  ctaText: string;
  cta: CtaConfig;
  enabled: boolean;
}

export interface HeroSettings {
  /** Automatic slide duration in milliseconds. */
  autoplayMs: number;
  banners: HeroBanner[];
}

export interface SubcategoryLink {
  id: string;
  label: string;
  query?: string;
  /** Optional category override, e.g. Fashion → Bags lives in Accessories. */
  category?: CategoryId;
  enabled: boolean;
}

export interface MegaMenuConfig {
  categoryId: CategoryId;
  enabled: boolean;
  image: string;
  eyebrow: string;
  heading: string;
  description: string;
  ctaText: string;
  cta: CtaConfig;
  popular: SubcategoryLink[];
  more: SubcategoryLink[];
}

export type NavItemKind = "category" | "link";

export interface NavItemConfig {
  id: string;
  kind: NavItemKind;
  /** Present when kind === "category". */
  categoryId?: CategoryId;
  label: string;
  /** Present when kind === "link". */
  href?: string;
  accent?: boolean;
  enabled: boolean;
}

export interface StallsBanner {
  enabled: boolean;
  image: string;
  eyebrow: string;
  heading: string;
  description: string;
  ctaText: string;
  cta: CtaConfig;
}

export interface SiteContent {
  hero: HeroSettings;
  navigation: NavItemConfig[];
  megaMenus: Record<string, MegaMenuConfig>;
  stallsBanner: StallsBanner;
  updatedAt?: number;
  publishedAt?: number;
}

export interface MediaRecord {
  id: string;
  url: string;
  filename: string;
  mime: string;
  size: number;
  createdAt: number;
}
