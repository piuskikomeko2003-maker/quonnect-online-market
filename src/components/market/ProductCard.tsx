"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  BadgeCheck,
  Gavel,
  Heart,
  MapPin,
  Plus,
  ShoppingBag,
  Sparkles,
  Truck,
} from "lucide-react";
import { Product } from "@/types/market";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { formatUGX } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { Badge, Stars } from "@/components/ui/primitives";
import { CategoryGlyph } from "./CategoryGlyph";
import { Countdown } from "./Countdown";

export function ProductCard({
  product,
  compact = false,
  showStock = false,
}: {
  product: Product;
  compact?: boolean;
  showStock?: boolean;
}) {
  const router = useRouter();
  const { getVendor, watchlist, toggleWatch, addToCart, currentBid, allVendors } = useMarket();
  const vendor = getVendor(product.vendorId);
  const watching = watchlist.includes(product.id);
  const bid = currentBid(product);
  const isAuction = Boolean(product.auction);
  const [heartPulse, setHeartPulse] = useState(0);
  const compareAt = product.dealPercent
    ? Math.round(product.priceNum / (1 - product.dealPercent / 100) / 500) * 500
    : 0;

  const gallery = product.images?.length ? product.images : product.image ? [product.image] : [];
  const primaryImage = product.image ?? gallery[0];
  const secondaryImage = gallery[1];
  const totalStock = Math.max(product.stock + product.sold, product.stock, 1);
  const remaining = Math.max(
    4,
    Math.min(100, Math.round((product.stock / totalStock) * 100))
  );

  const add = (event: React.MouseEvent) => {
    event.stopPropagation();
    addToCart(product, {
      size: product.sizes?.[0],
      color: product.colors?.[0]?.n,
    });
  };

  return (
    <article
      onClick={() => router.push(`/product/${product.id}`)}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-26px_rgba(32,36,58,0.32)]"
    >
      <div className="relative aspect-square overflow-hidden bg-[#F3F0E9]">
        {primaryImage ? (
          <Image
            src={primaryImage}
            alt={product.name}
            width={768}
            height={768}
            loading="lazy"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 20vw"
            className={cn(
              "h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]",
              secondaryImage && "group-hover:opacity-0"
            )}
          />
        ) : (
          <span
            className="flex h-full w-full items-center justify-center"
            style={{ backgroundColor: product.bg }}
            aria-label={product.name}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/50 text-navy/35 shadow-sm backdrop-blur">
              <CategoryGlyph id={product.category} className="h-6 w-6" />
            </span>
          </span>
        )}

        {secondaryImage && (
          <Image
            src={secondaryImage}
            alt={`${product.name} — alternate view`}
            width={768}
            height={768}
            loading="lazy"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-500 group-hover:scale-[1.04] group-hover:opacity-100"
          />
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy/20 via-transparent to-white/10" />

        <div className="absolute left-2.5 top-2.5 flex flex-col items-start gap-1.5">
          {isAuction ? (
            <Badge tone="amber" className="border-transparent bg-white/95 shadow-sm backdrop-blur">
              <Gavel className="h-3 w-3" /> Live auction
            </Badge>
          ) : product.featured ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-promo px-2 py-1 text-[9.5px] font-bold leading-none text-white shadow-sm">
              <Sparkles className="h-2.5 w-2.5" /> Market Day
            </span>
          ) : product.trending ? (
            <span className="inline-flex items-center rounded-full bg-white/90 px-2 py-1 text-[9.5px] font-semibold leading-none text-brand-dark shadow-sm backdrop-blur">
              Trending
            </span>
          ) : null}
          {product.stock <= 10 && !isAuction && (
            <span className="inline-flex items-center rounded-full bg-sale px-2 py-1 text-[9.5px] font-bold leading-none text-white shadow-sm">
              Only {product.stock} left
            </span>
          )}
        </div>

        <button
          onClick={(event) => {
            event.stopPropagation();
            toggleWatch(product.id);
            setHeartPulse((value) => value + 1);
          }}
          className={cn(
            "absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/90 shadow-sm backdrop-blur transition hover:scale-110",
            watching ? "text-sale" : "text-navy/55 hover:text-sale"
          )}
          aria-label={watching ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart
            key={heartPulse}
            className={cn(
              "h-4 w-4",
              watching && "fill-sale text-sale",
              heartPulse > 0 && "animate-heart-pop"
            )}
          />
        </button>

        {isAuction ? (
          <div className="absolute inset-x-2.5 bottom-2.5 flex items-center justify-between rounded-xl bg-navy/95 px-3 py-2 text-[10px] font-semibold text-white backdrop-blur">
            <span>
              Bid <span className="text-teal-300">{formatUGX(bid)}</span>
            </span>
            <Countdown endsAt={product.auction!.endsAt} className="text-white/80" compact />
          </div>
        ) : (
          <button
            onClick={add}
            className="absolute bottom-2.5 right-2.5 flex translate-y-2 items-center gap-1 rounded-full bg-cta-dark px-3 py-2 text-[10.5px] font-bold text-white opacity-0 shadow-lg transition-all duration-300 hover:bg-cta-dark-hover focus-visible:translate-y-0 focus-visible:opacity-100 group-hover:translate-y-0 group-hover:opacity-100 sm:flex"
            aria-label={`Quick add ${product.name} to cart`}
          >
            <Plus className="h-3.5 w-3.5" /> Quick add
          </button>
        )}
      </div>

      {showStock && (
        <div className="border-b border-sale/10 bg-sale-soft px-3 py-2">
          <div className="flex items-center justify-between text-[9.5px] font-bold uppercase tracking-wide text-sale">
            <span>{product.stock > 0 ? `${product.stock} items left` : "Sold out"}</span>
            <span>{remaining}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-sale/15">
            <div
              className="h-full rounded-full bg-sale transition-all duration-500"
              style={{ width: `${remaining}%` }}
            />
          </div>
        </div>
      )}

      <div className={cn("flex flex-1 flex-col p-3 sm:p-3.5", compact && "p-3")}>
        <button
          onClick={(event) => {
            event.stopPropagation();
            router.push(`/stall/${vendor?.slug ?? ""}`);
          }}
          className="mb-1 flex min-w-0 items-center gap-1 text-left text-[9.5px] font-bold uppercase tracking-[0.08em] text-brand-dark hover:underline"
        >
          {allVendors[product.vendorId]?.verified && (
            <BadgeCheck className="h-3 w-3 shrink-0 text-brand" aria-label="Verified vendor" />
          )}
          <span className="truncate">{vendor?.name ?? "Local stall"}</span>
        </button>

        <h3 className="line-clamp-2 min-h-[2.7em] text-[13.5px] font-semibold leading-snug text-navy transition group-hover:text-brand-dark sm:text-[14px]">
          {product.name}
        </h3>

        <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
          <Stars rating={product.rating} size={10} />
          <span className="text-[9.5px] text-muted">{product.sold.toLocaleString()} sold</span>
        </div>

        <div className="mt-2 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
          {isAuction ? (
            <>
              <p className="text-[17px] font-extrabold leading-none text-navy">{formatUGX(bid)}</p>
              <span className="text-[9.5px] text-muted">current bid</span>
            </>
          ) : (
            <>
              <p className="text-[17px] font-extrabold leading-none text-navy sm:text-[18px]">
                {formatUGX(product.priceNum)}
              </p>
              {compareAt > product.priceNum && (
                <>
                  <p className="text-[10.5px] font-medium text-muted line-through">
                    {formatUGX(compareAt)}
                  </p>
                  <span className="inline-flex rounded-md bg-discount px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-white">
                    −{product.dealPercent}%
                  </span>
                </>
              )}
            </>
          )}
        </div>

        <div className="mt-1 flex items-center gap-2">
          {product.delivery.pickup && (
            <span className="inline-flex items-center gap-0.5 text-[8.5px] font-medium text-brand-dark">
              <MapPin className="h-2.5 w-2.5" /> Pickup
            </span>
          )}
          {(product.delivery.shipping ?? 0) > 0 && (
            <span className="inline-flex items-center gap-0.5 text-[8.5px] font-medium text-muted">
              <Truck className="h-2.5 w-2.5" /> National
            </span>
          )}
        </div>

        {!isAuction ? (
          <button
            onClick={add}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-cta-dark py-2.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover active:scale-[0.98]"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Add to cart
          </button>
        ) : (
          <button
            onClick={(event) => {
              event.stopPropagation();
              router.push(`/product/${product.id}`);
            }}
            className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-xl bg-cta-dark py-2.5 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover active:scale-[0.98]"
            aria-label={`Place a bid on ${product.name}`}
          >
            <Gavel className="h-3.5 w-3.5" /> Place bid
          </button>
        )}
      </div>
    </article>
  );
}

export function ProductRow({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5 xl:grid-cols-6">
      {products.map((p) => (
        <div key={p.id} className="w-[46vw] shrink-0 snap-start sm:w-auto">
          <ProductCard product={p} compact />
        </div>
      ))}
    </div>
  );
}

export function ProductSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-6">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="overflow-hidden rounded-2xl border border-line bg-white">
          <div className="skeleton aspect-square" />
          <div className="space-y-2 p-3">
            <div className="skeleton h-2 w-16 rounded-full" />
            <div className="skeleton h-3 w-full rounded-full" />
            <div className="skeleton h-3 w-3/4 rounded-full" />
            <div className="skeleton h-4 w-20 rounded-full" />
            <div className="skeleton h-9 w-full rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}
