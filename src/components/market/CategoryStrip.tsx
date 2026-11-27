import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

const CATEGORY_TILES = [
  { id: "fresh-produce", label: "Fresh produce", image: "/products/p1.jpg", tint: "#E7F6EC" },
  { id: "foods-snacks", label: "Coffee", image: "/products/p9.jpg", tint: "#F6EDE2" },
  { id: "fashion", label: "Fashion", image: "/products/p12.jpg", tint: "#F8EDE4" },
  { id: "beauty-care", label: "Beauty", image: "/products/p3.jpg", tint: "#F9EFEA" },
  { id: "home-craft", label: "Home & craft", image: "/products/p6.jpg", tint: "#FBF4E4" },
  { id: "accessories", label: "Accessories", image: "/products/p25.jpg", tint: "#F1EFE7" },
  { id: "textiles", label: "Textiles", image: "/products/p7.jpg", tint: "#F6F1E8" },
  { id: "electronics", label: "Electronics", image: "/products/p18.jpg", tint: "#EDF1F4" },
];

/**
 * Round-image category rail that sits directly under the site header.
 * Photos are the real stall product shots already bundled with the market.
 */
export function CategoryStrip() {
  return (
    <section aria-label="Shop by category" className="border-b border-line bg-white">
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand-dark">
            Shop the market
          </p>
          <Link
            href="/search"
            className="inline-flex items-center gap-1 rounded-full bg-cta-dark px-3 py-1.5 text-[10px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover"
          >
            See all <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="no-scrollbar -mx-3 flex snap-x gap-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:justify-between sm:gap-2 sm:px-0">
          {CATEGORY_TILES.map((tile) => (
            <Link
              key={tile.id}
              href={`/search?category=${tile.id}`}
              className="group flex w-[68px] shrink-0 snap-start flex-col items-center gap-1.5 text-center sm:w-auto sm:flex-1"
            >
              <span
                className="relative flex h-[58px] w-[58px] items-center justify-center overflow-hidden rounded-full ring-2 ring-transparent transition duration-200 group-hover:-translate-y-0.5 group-hover:ring-cta sm:h-16 sm:w-16"
                style={{ backgroundColor: tile.tint }}
              >
                <Image
                  src={tile.image}
                  alt=""
                  width={128}
                  height={128}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-110"
                  sizes="64px"
                />
                <span className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-navy/10" />
              </span>
              <span className="w-full text-[9.5px] font-semibold leading-[1.15] text-navy transition group-hover:text-cta-dark sm:text-[11px]">
                {tile.label}
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
