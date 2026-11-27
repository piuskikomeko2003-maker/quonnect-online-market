"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, Sparkles } from "lucide-react";
import { CategoryGlyph } from "@/components/market/CategoryGlyph";
import { useSiteContent } from "@/components/providers/SiteContentProvider";
import { categoryName, subcategoryHref } from "@/data/site-defaults";
import {
  CATEGORY_BANNER_FALLBACK_IMAGE,
  CATEGORY_BANNER_IMAGES,
} from "@/lib/category-banners";

/**
 * Full-width banner shown on a category landing page (e.g. /search?category=fashion)
 * before the shopper has picked a subcategory. It pairs one of the bundled
 * banner photos with the category copy and quick subcategory links.
 */
export function CategoryBanner({
  categoryId,
  productCount,
}: {
  categoryId: string;
  productCount?: number;
}) {
  const { content } = useSiteContent();
  const config = content.megaMenus[categoryId];
  const name = categoryName(categoryId);
  const image = CATEGORY_BANNER_IMAGES[categoryId] ?? config?.image ?? CATEGORY_BANNER_FALLBACK_IMAGE;
  const eyebrow = config?.eyebrow ?? "Shop the market";
  const heading = config?.heading ?? `Shop ${name}`;
  const description =
    config?.description ??
    `Browse verified stalls and fresh listings in ${name.toLowerCase()}, delivered across Uganda.`;
  const links = config
    ? [...config.popular, ...config.more].filter((link) => link.enabled !== false)
    : [];

  return (
    <section
      aria-label={`${name} category banner`}
      className="relative overflow-hidden border-b border-line bg-navy"
    >
      <div className="relative mx-auto max-w-7xl">
        <div className="relative h-[330px] sm:h-[380px] lg:h-[420px]">
          <Image
            src={image}
            alt={heading}
            fill
            priority
            className="object-cover object-right"
            sizes="100vw"
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,38,34,0.97)_0%,rgba(5,38,34,0.9)_38%,rgba(5,38,34,0.45)_68%,rgba(5,38,34,0.06)_100%)]" />
          <div className="absolute inset-0 bg-navy/45 sm:bg-transparent" />
          <div className="relative z-10 flex h-full max-w-2xl flex-col justify-center gap-3 px-5 sm:px-8 lg:px-10">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[9.5px] font-bold uppercase tracking-[0.16em] text-teal-100 backdrop-blur">
              <CategoryGlyph id={categoryId} className="h-3 w-3" />
              {eyebrow} · {name}
            </span>
            <h1 className="max-w-[18ch] font-display text-[30px] font-extrabold leading-[1.03] text-white sm:text-[36px] lg:text-[44px]">
              {heading}
            </h1>
            <p className="max-w-[46ch] text-[12.5px] leading-relaxed text-white/80 sm:text-[13.5px]">
              {description}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2.5">
              <a
                href="#category-products"
                className="inline-flex items-center gap-1.5 rounded-full bg-cta-dark px-4 py-2.5 text-[11.5px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(194,65,12,0.9)] transition hover:bg-cta-dark-hover active:scale-[0.98]"
              >
                Shop {productCount ? `${productCount} ` : ""}
                {productCount === 1 ? "item" : "items"}
                <ArrowDown className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/search"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-2.5 text-[11.5px] font-semibold text-white transition hover:bg-white/10"
              >
                All categories <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>

        {links.length > 0 && (
          <div className="relative z-10 border-t border-white/10 bg-navy/95 px-5 py-3 sm:px-8 lg:px-10">
            <div className="no-scrollbar flex items-center gap-2 overflow-x-auto">
              <span className="flex shrink-0 items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white/50">
                <Sparkles className="h-3 w-3 text-teal-200" /> Popular
              </span>
              {links.map((link) => (
                <Link
                  key={link.id}
                  href={subcategoryHref(categoryId, link)}
                  className="whitespace-nowrap rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[10.5px] font-semibold text-white/80 transition hover:border-white/40 hover:bg-white hover:text-navy"
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
