import { CATEGORIES } from "@/lib/market-categories";
import { buildDefaultSiteContent } from "@/data/site-defaults";
import type {
  CtaConfig,
  CtaType,
  HeroBanner,
  MegaMenuConfig,
  NavItemConfig,
  SiteContent,
  StallsBanner,
  SubcategoryLink,
} from "@/types/content";

const CATEGORY_IDS = new Set<string>(
  CATEGORIES.filter((c) => c.id !== "all").map((c) => c.id as string)
);
const CTA_TYPES = new Set<CtaType>(["category", "product", "deals", "custom"]);

function text(value: unknown, fallback: string, max = 240): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max) || fallback;
}

function optionalText(value: unknown, fallback = "", max = 600): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, max);
}

function id(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const clean = value.trim().replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  return clean || fallback;
}

function imageUrl(value: unknown): string {
  if (typeof value !== "string") return "";
  const url = value.trim().slice(0, 1000);
  if (!url) return "";
  if (url.startsWith("//")) return "";
  if (url.startsWith("/")) return url;
  if (/^https:\/\//i.test(url)) return url;
  return "";
}

function cta(value: unknown, fallback: CtaConfig): CtaConfig {
  if (!value || typeof value !== "object") return { ...fallback };
  const raw = value as { type?: unknown; value?: unknown };
  const type = CTA_TYPES.has(raw.type as CtaType) ? (raw.type as CtaType) : fallback.type;
  let ctaValue = typeof raw.value === "string" ? raw.value.trim().slice(0, 500) : fallback.value;
  if (type === "category" && !CATEGORY_IDS.has(ctaValue)) {
    ctaValue = fallback.type === "category" ? fallback.value : "";
  }
  if (type === "product") ctaValue = ctaValue.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  if (type === "custom" && ctaValue && !ctaValue.startsWith("/") && !/^https?:\/\//i.test(ctaValue)) {
    ctaValue = "";
  }
  if (type === "deals") ctaValue = "";
  return { type, value: ctaValue };
}

function heroBanner(value: unknown, index: number): HeroBanner | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  return {
    id: id(raw.id, `hero-${index + 1}`),
    image: imageUrl(raw.image),
    eyebrow: optionalText(raw.eyebrow, "Market Day edit", 80),
    heading: text(raw.heading, "Fresh picks, fair prices.", 120),
    subtitle: optionalText(raw.subtitle, "Hand-picked offers from verified stalls.", 260),
    ctaText: text(raw.ctaText, "Shop deals", 40),
    cta: cta(raw.cta, { type: "deals", value: "" }),
    enabled: raw.enabled !== false,
  };
}

function subcategory(value: unknown, fallbackId: string): SubcategoryLink | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const query = optionalText(raw.query, "", 120);
  const category =
    typeof raw.category === "string" && CATEGORY_IDS.has(raw.category as never)
      ? (raw.category as SubcategoryLink["category"])
      : undefined;
  return {
    id: id(raw.id, fallbackId),
    label: text(raw.label, "Category", 60),
    ...(query ? { query } : {}),
    ...(category ? { category } : {}),
    enabled: raw.enabled !== false,
  };
}

function megaMenu(value: unknown, categoryId: string, fallback: MegaMenuConfig): MegaMenuConfig {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const mapLinks = (input: unknown, fallbackLinks: SubcategoryLink[]) => {
    if (!Array.isArray(input)) return fallbackLinks.map((link) => ({ ...link }));
    return input
      .slice(0, 30)
      .map((link, i) => subcategory(link, `${categoryId}-link-${i + 1}`))
      .filter((link): link is SubcategoryLink => Boolean(link));
  };
  return {
    categoryId: categoryId as MegaMenuConfig["categoryId"],
    enabled: raw.enabled !== false,
    image: imageUrl(raw.image) || fallback.image,
    eyebrow: optionalText(raw.eyebrow, fallback.eyebrow, 60),
    heading: text(raw.heading, fallback.heading, 120),
    description: optionalText(raw.description, fallback.description, 400),
    ctaText: text(raw.ctaText, fallback.ctaText, 40),
    cta: cta(raw.cta, fallback.cta),
    popular: mapLinks(raw.popular, fallback.popular),
    more: mapLinks(raw.more, fallback.more),
  };
}

function navItem(value: unknown, index: number): NavItemConfig | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const kind = raw.kind === "link" ? "link" : "category";
  const categoryId =
    typeof raw.categoryId === "string" && CATEGORY_IDS.has(raw.categoryId as never)
      ? (raw.categoryId as NavItemConfig["categoryId"])
      : undefined;
  if (kind === "category" && !categoryId) return null;
  const href = optionalText(raw.href, "/search", 500);
  return {
    id: id(raw.id, `nav-${index + 1}`),
    kind,
    ...(categoryId ? { categoryId } : {}),
    label: text(raw.label, categoryId ?? "Link", 40),
    ...(kind === "link" ? { href: href.startsWith("/") || /^https?:\/\//i.test(href) ? href : "/search" } : {}),
    ...(raw.accent === true ? { accent: true } : {}),
    enabled: raw.enabled !== false,
  };
}

function stallsBanner(value: unknown, fallback: StallsBanner): StallsBanner {
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    enabled: raw.enabled !== false,
    image: imageUrl(raw.image),
    eyebrow: optionalText(raw.eyebrow, fallback.eyebrow, 60),
    heading: text(raw.heading, fallback.heading, 140),
    description: optionalText(raw.description, fallback.description, 400),
    ctaText: text(raw.ctaText, fallback.ctaText, 40),
    cta: cta(raw.cta, fallback.cta),
  };
}

/** Defensive normalisation for all content written through the admin API. */
export function normalizeSiteContent(value: unknown): SiteContent {
  const fallback = buildDefaultSiteContent();
  const raw = value && typeof value === "object" ? (value as Record<string, unknown>) : {};

  const rawHero = raw.hero && typeof raw.hero === "object" ? (raw.hero as Record<string, unknown>) : {};
  const heroBanners = Array.isArray(rawHero.banners)
    ? rawHero.banners
        .slice(0, 12)
        .map(heroBanner)
        .filter((banner): banner is HeroBanner => Boolean(banner))
    : fallback.hero.banners;

  const navigation = Array.isArray(raw.navigation)
    ? raw.navigation
        .slice(0, 40)
        .map(navItem)
        .filter((item): item is NavItemConfig => Boolean(item))
    : fallback.navigation;

  const rawMenus = raw.megaMenus && typeof raw.megaMenus === "object" ? (raw.megaMenus as Record<string, unknown>) : {};
  const megaMenus: Record<string, MegaMenuConfig> = {};
  for (const [categoryId, defaultMenu] of Object.entries(fallback.megaMenus)) {
    megaMenus[categoryId] = megaMenu(rawMenus[categoryId], categoryId, defaultMenu);
  }

  const autoplay = Number(rawHero.autoplayMs);
  return {
    hero: {
      autoplayMs: Number.isFinite(autoplay) ? Math.min(20000, Math.max(2000, Math.round(autoplay))) : fallback.hero.autoplayMs,
      banners: heroBanners,
    },
    navigation,
    megaMenus,
    stallsBanner: stallsBanner(raw.stallsBanner, fallback.stallsBanner),
  };
}

/** Only enabled content is served publicly. Disabled mega menus are kept but flagged. */
export function contentForPublic(value: SiteContent): SiteContent {
  return {
    ...value,
    hero: {
      ...value.hero,
      banners: value.hero.banners.filter((banner) => banner.enabled),
    },
    navigation: value.navigation.filter((item) => item.enabled),
    megaMenus: Object.fromEntries(
      Object.entries(value.megaMenus).map(([key, menu]) => [
        key,
        {
          ...menu,
          popular: menu.popular.filter((link) => link.enabled),
          more: menu.more.filter((link) => link.enabled),
        },
      ])
    ),
    stallsBanner: value.stallsBanner,
  };
}
