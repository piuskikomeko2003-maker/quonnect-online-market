import { CATEGORIES } from "@/lib/market-categories";
import type { CategoryId } from "@/types/market";
import type {
  MegaMenuConfig,
  NavItemConfig,
  SiteContent,
  SubcategoryLink,
} from "@/types/content";

function link(id: string, label: string, query?: string, category?: CategoryId): SubcategoryLink {
  return { id, label, query, category, enabled: true };
}

function mega(
  categoryId: CategoryId,
  config: Omit<MegaMenuConfig, "categoryId" | "enabled" | "cta">
): MegaMenuConfig {
  return {
    categoryId,
    enabled: true,
    cta: { type: "category", value: categoryId },
    ...config,
  };
}

const FRESH: MegaMenuConfig = mega("fresh-produce", {
  image: "/products/p1.jpg",
  eyebrow: "Farm direct",
  heading: "Today's freshest harvest",
  description:
    "Matooke, tomatoes and greens picked this morning from Mukono and Wakiso farms, delivered the same day in Kampala.",
  ctaText: "Explore Fresh produce",
  popular: [
    link("fresh-fruit", "Fresh fruit"),
    link("vegetables", "Vegetables", "tomatoes"),
    link("bananas-matooke", "Bananas & matooke", "matooke"),
    link("farm-eggs", "Farm eggs", "eggs"),
  ],
  more: [
    link("leafy-greens", "Leafy greens", "greens"),
    link("tomatoes-peppers", "Tomatoes & peppers", "tomatoes"),
    link("root-crops", "Root crops", "cassava"),
    link("organic-picks", "Organic picks", "organic"),
    link("same-day", "Same-day delivery", "same day"),
  ],
});

const FASHION: MegaMenuConfig = mega("fashion", {
  image: "/products/p12.jpg",
  eyebrow: "New season",
  heading: "Kitenge, leather & everyday wear",
  description:
    "Hand-finished pieces from Kampala's best stalls — sandals, totes and tailoring made to last the distance.",
  ctaText: "Explore Fashion",
  popular: [
    link("shirts", "Shirts", "shirt"),
    link("trousers", "Trousers", "trousers"),
    link("jeans", "Jeans", "jeans"),
    link("dresses", "Dresses", "dress"),
    link("shoes", "Shoes", "sandals"),
  ],
  more: [
    link("jackets", "Jackets", "jacket"),
    link("bags", "Bags", "tote", "accessories"),
    link("belts", "Belts", "belt", "accessories"),
    link("jewellery", "Jewellery", "necklace", "accessories"),
    link("fashion-accessories", "Accessories", undefined, "accessories"),
  ],
});

const BEAUTY: MegaMenuConfig = mega("beauty-care", {
  image: "/products/p3.jpg",
  eyebrow: "Small-batch glow",
  heading: "Shea, oils & natural care",
  description:
    "Handmade skincare whipped with cold-pressed northern Ugandan shea — gentle on skin, kind to the makers.",
  ctaText: "Explore Beauty & care",
  popular: [
    link("skincare", "Skincare", "body butter"),
    link("body-care", "Body care", "body"),
    link("haircare", "Haircare", "hair"),
    link("makeup", "Makeup", "lip"),
  ],
  more: [
    link("fragrances", "Fragrances", "fragrance"),
    link("face-oils", "Face oils", "face oil"),
    link("soaps", "Soaps & cleansers", "soap"),
    link("lip-care", "Lip care", "lip balm"),
    link("handmade", "Handmade & cruelty free", "handmade"),
  ],
});

const HOME: MegaMenuConfig = mega("home-craft", {
  image: "/products/p6.jpg",
  eyebrow: "Made by hand",
  heading: "Warm up your space",
  description:
    "Raffia baskets, woven wall art and barkcloth pieces from artisan cooperatives across western Uganda.",
  ctaText: "Explore Home & craft",
  popular: [
    link("furniture", "Furniture", "furniture"),
    link("kitchenware", "Kitchenware", "gourd"),
    link("lighting", "Lighting", "light"),
    link("bedding", "Bedding", "bedding"),
  ],
  more: [
    link("home-decor", "Home decor", "wall art"),
    link("baskets", "Baskets", "basket"),
    link("wall-art", "Wall art", "wall"),
    link("table-linen", "Table linen", "table runner"),
    link("woven-totes", "Woven totes", "tote"),
  ],
});

const PANTRY: MegaMenuConfig = mega("foods-snacks", {
  image: "/products/p9.jpg",
  eyebrow: "Roasted weekly",
  heading: "Coffee & pantry staples",
  description:
    "Single-origin Mount Elgon coffee, raw forest honey and snacks with nothing added — straight from the source.",
  ctaText: "Explore Coffee & pantry",
  popular: [
    link("coffee", "Coffee", "coffee"),
    link("honey", "Honey", "honey"),
    link("snacks", "Snacks", "mango"),
    link("pantry-staples", "Pantry staples", "groundnut butter"),
  ],
  more: [
    link("single-origin", "Single-origin beans", "arabica"),
    link("cold-brew", "Cold brew", "cold brew"),
    link("nut-butters", "Nut butters", "butter"),
    link("dried-fruit", "Dried fruit", "dried"),
    link("gift-boxes", "Gift boxes", "gift"),
  ],
});

const ACCESSORIES: MegaMenuConfig = mega("accessories", {
  image: "/products/p21.jpg",
  eyebrow: "Everyday carry",
  heading: "Leather, beads & small goods",
  description:
    "Hand-cut leather and hand-beaded pieces from Ugandan makers — built for daily use and made to be kept.",
  ctaText: "Explore Accessories",
  popular: [
    link("bags-totes", "Bags & totes", "tote"),
    link("belts", "Belts", "belt"),
    link("jewellery", "Jewellery", "necklace"),
    link("wallets", "Wallets & card holders", "card holder"),
  ],
  more: [
    link("leather", "Leather goods", "leather"),
    link("beaded", "Beaded pieces", "beaded"),
    link("sandals", "Sandals", "sandals", "fashion"),
    link("gifts", "Gift picks", "gift"),
  ],
});

const TEXTILES: MegaMenuConfig = mega("textiles", {
  image: "/products/p7.jpg",
  eyebrow: "Woven in Uganda",
  heading: "Barkcloth & handwoven textiles",
  description:
    "Naturally harvested barkcloth, sisal and raffia pieces made by artisan cooperatives across the country.",
  ctaText: "Explore Textiles",
  popular: [
    link("barkcloth", "Barkcloth", "barkcloth"),
    link("table-linen", "Table linen", "table runner"),
    link("woven-decor", "Woven decor", "woven"),
    link("natural-dyes", "Natural dyes", "natural"),
  ],
  more: [
    link("wall-art", "Wall art", "wall art", "home-craft"),
    link("baskets", "Baskets", "basket", "home-craft"),
    link("market-totes", "Market totes", "tote"),
    link("handwoven", "Handwoven pieces", "handwoven"),
  ],
});

const ELECTRONICS: MegaMenuConfig = mega("electronics", {
  image: "/products/p18.jpg",
  eyebrow: "Verified tech",
  heading: "Phones, solar & smart gear",
  description:
    "Refurbished devices with a six-month warranty, plus solar kits built for load-shedding days.",
  ctaText: "Explore Electronics",
  popular: [
    link("smartphones", "Smartphones", "iphone"),
    link("laptops", "Laptops", "laptop"),
    link("tablets", "Tablets", "tablet"),
    link("cameras", "Cameras", "camera"),
  ],
  more: [
    link("headphones", "Headphones", "headphones"),
    link("gaming", "Gaming", "gaming"),
    link("solar-power", "Solar & power", "solar"),
    link("chargers", "Chargers & cables", "charger"),
    link("refurbished", "Verified refurbished", "refurbished"),
  ],
});

export const DEFAULT_MEGA_MENUS: Record<string, MegaMenuConfig> = {
  "fresh-produce": FRESH,
  fashion: FASHION,
  "beauty-care": BEAUTY,
  "home-craft": HOME,
  "foods-snacks": PANTRY,
  accessories: ACCESSORIES,
  textiles: TEXTILES,
  electronics: ELECTRONICS,
};

export const DEFAULT_NAVIGATION: NavItemConfig[] = [
  { id: "nav-deals", kind: "link", label: "Market Day deals", href: "/search?deal=market-day", accent: true, enabled: true },
  { id: "nav-fresh", kind: "category", categoryId: "fresh-produce", label: "Fresh produce", enabled: true },
  { id: "nav-fashion", kind: "category", categoryId: "fashion", label: "Fashion", enabled: true },
  { id: "nav-beauty", kind: "category", categoryId: "beauty-care", label: "Beauty", enabled: true },
  { id: "nav-home", kind: "category", categoryId: "home-craft", label: "Home & craft", enabled: true },
  { id: "nav-pantry", kind: "category", categoryId: "foods-snacks", label: "Coffee & pantry", enabled: true },
  { id: "nav-electronics", kind: "category", categoryId: "electronics", label: "Electronics", enabled: true },
  { id: "nav-auctions", kind: "link", label: "Auctions", href: "/search?format=auction", enabled: true },
  { id: "nav-stalls", kind: "link", label: "All stalls", href: "/stalls", enabled: true },
];

export function buildDefaultSiteContent(): SiteContent {
  return {
    hero: {
      autoplayMs: 5500,
      banners: [
        {
          id: "hero-travel",
          image: "/banners/travel-essentials.png",
          eyebrow: "Travel edit",
          heading: "Travel essentials, ready for market day.",
          subtitle: "Backpacks, bottles and everyday carry from local stalls.",
          ctaText: "Shop travel",
          cta: { type: "category", value: "accessories" },
          enabled: true,
        },
        {
          id: "hero-fashion",
          image: "/banners/fashion-display.png",
          eyebrow: "New season",
          heading: "Fresh styles from local makers.",
          subtitle: "Kitenge, leather and handcrafted pieces made in Uganda.",
          ctaText: "Shop fashion",
          cta: { type: "category", value: "fashion" },
          enabled: true,
        },
        {
          id: "hero-tech",
          image: "/banners/tech-books.png",
          eyebrow: "Tech & reads",
          heading: "Tech, books & everyday finds.",
          subtitle: "Verified devices and page-turners from trusted stalls.",
          ctaText: "Shop electronics",
          cta: { type: "category", value: "electronics" },
          enabled: true,
        },
      ],
    },
    navigation: DEFAULT_NAVIGATION.map((item) => ({ ...item })),
    megaMenus: Object.fromEntries(
      Object.entries(DEFAULT_MEGA_MENUS).map(([key, value]) => [key, structuredClone(value)])
    ),
    stallsBanner: {
      enabled: false,
      image: "",
      eyebrow: "The stall directory",
      heading: "Every stall in the market, in one directory.",
      description:
        "Meet the vendors behind the products. Follow a stall to see new drops, or step inside to browse their full range and read verified reviews.",
      ctaText: "Open your stall",
      cta: { type: "custom", value: "/sell" },
    },
  };
}

export const DEFAULT_SITE_CONTENT = buildDefaultSiteContent();

export function categoryName(id: string | undefined): string {
  return CATEGORIES.find((category) => category.id === id)?.name ?? id ?? "Category";
}

export function categoryOptions() {
  return CATEGORIES.filter((category) => category.id !== "all").map((category) => ({
    id: category.id as CategoryId,
    name: category.name,
    blurb: category.blurb,
  }));
}

/** Resolves a CTA config into a customer-facing href. */
export function resolveCta(cta: { type: string; value: string } | undefined): string {
  if (!cta) return "/search";
  switch (cta.type) {
    case "category":
      return cta.value ? `/search?category=${encodeURIComponent(cta.value)}` : "/search";
    case "product":
      return cta.value ? `/product/${encodeURIComponent(cta.value)}` : "/search";
    case "deals":
      return "/search?deal=market-day";
    case "custom": {
      const value = cta.value.trim();
      if (!value) return "/search";
      if (value.startsWith("/") || /^https?:\/\//i.test(value)) return value;
      return "/search";
    }
    default:
      return "/search";
  }
}

export function subcategoryHref(megaCategoryId: string, link: SubcategoryLink): string {
  const category = link.category ?? megaCategoryId;
  const params = new URLSearchParams({ category });
  if (link.query) params.set("q", link.query);
  return `/search?${params.toString()}`;
}

export function navItemHref(item: NavItemConfig): string {
  if (item.kind === "category" && item.categoryId) {
    return `/search?category=${encodeURIComponent(item.categoryId)}`;
  }
  return item.href || "/search";
}
