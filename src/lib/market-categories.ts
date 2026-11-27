import type { Category, CategoryId } from "@/types/market";

/**
 * Static category taxonomy used for navigation defaults and form validation.
 * The catalogue itself lives in the shared `categories` table; the Online
 * Market always renders names from the database when it has loaded.
 */
export const MARKET_CATEGORIES: Category[] = [
  { id: "all", name: "All categories" },
  { id: "fresh-produce", name: "Fresh produce", blurb: "Farm-direct fruit & veg" },
  { id: "fashion", name: "Fashion", blurb: "Kitenge, shoes & wear" },
  { id: "beauty-care", name: "Beauty & care", blurb: "Handmade skincare" },
  { id: "home-craft", name: "Home & craft", blurb: "Baskets, décor, art" },
  { id: "foods-snacks", name: "Food & pantry", blurb: "Coffee, honey, snacks" },
  { id: "accessories", name: "Accessories", blurb: "Bags & leather goods" },
  { id: "textiles", name: "Textiles", blurb: "Barkcloth & weaving" },
  { id: "electronics", name: "Electronics", blurb: "Phones & solar" },
];

export const CATEGORY_OPTIONS = MARKET_CATEGORIES.filter((category) => category.id !== "all");
export const CATEGORIES = MARKET_CATEGORIES;
export const MARKET_CATEGORY_IDS = new Set<CategoryId>(
  CATEGORY_OPTIONS.map((category) => category.id as CategoryId)
);
