/**
 * Category landing-page banners.
 *
 * The wide banner photos live in `public/banners` and are used whenever a
 * shopper opens a top-level category without narrowing to a subcategory.
 * Categories without a dedicated photo fall back to the category image that
 * is already configured in the mega menu (or a bundled product photo).
 */
export const CATEGORY_BANNER_IMAGES: Record<string, string> = {
  fashion: "/banners/fashion-display.png",
  electronics: "/banners/tech-books.png",
  accessories: "/banners/travel-essentials.png",
};

export const CATEGORY_BANNER_FALLBACK_IMAGE = "/products/p25.jpg";
