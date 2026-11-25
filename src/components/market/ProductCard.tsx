"use client";

import { useRouter } from "next/navigation";
import { BadgeCheck, Gavel, Heart, MapPin, Plus, ShoppingBag, Sparkles, Truck } from "lucide-react";
import { Product } from "@/types/market";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { formatUGX } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { Badge, Stars } from "@/components/ui/primitives";
import { Countdown } from "./Countdown";
import { ProductArt } from "./ProductArt";

export function ProductCard({
  product,
  compact = false,
}: {
  product: Product;
  compact?: boolean;
}) {
  const router = useRouter();
  const { getVendor, watchlist, toggleWatch, addToCart, currentBid, allVendors } = useMarket();
  const vendor = getVendor(product.vendorId);
  const watching = watchlist.includes(product.id);
  const bid = currentBid(product);
  const isAuction = Boolean(product.auction);
  const compareAt = product.dealPercent
    ? Math.round(product.priceNum / (1 - product.dealPercent / 100) / 500) * 500
    : 0;

  return (
    <article
      onClick={() => router.push(`/product/${product.id}`)}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-line bg-white transition-all duration-300 hover:-translate-y-1 hover:border-line hover:shadow-[0_24px_50px_-30px_rgba(32,36,58,0.3)]"
    >
      <div
        className="relative flex aspect-square items-center justify-center overflow-hidden"
        style={{ backgroundColor: product.bg }}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-white/30 via-transparent to-black/[0.04]" />
        <div
          className={cn(
            "relative flex h-full w-full items-center justify-center overflow-hidden transition-transform duration-500 group-hover:scale-105",
            compact ? "text-4xl" : "text-5xl sm:text-6xl"
          )}
        >
          <ProductArt name={product.name} image={product.image} />
        </div>

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {isAuction ? (
            <Badge tone="amber" className="border-transparent bg-white/95 shadow-sm backdrop-blur">
              <Gavel className="h-3 w-3" /> Live auction
            </Badge>
          ) : product.dealPercent ? (
            <span className="inline-flex items-center rounded-full bg-promo px-2 py-1 text-[10px] font-bold leading-none text-white shadow-sm">
              −{product.dealPercent}%
            </span>
          ) : product.featured ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-navy px-2 py-1 text-[10px] font-semibold leading-none text-white shadow-sm">
              <Sparkles className="h-2.5 w-2.5" /> Featured
            </span>
          ) : product.trending ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold leading-none text-brand-dark shadow-sm backdrop-blur">
              Trending
            </span>
          ) : null}
          {product.stock <= 10 && (
            <span className="inline-flex items-center rounded-full bg-white/90 px-2 py-1 text-[10px] font-semibold leading-none text-promo shadow-sm backdrop-blur">
              Only {product.stock} left
            </span>
          )}
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            toggleWatch(product.id);
          }}
          className={cn(
            "absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full border border-white/60 bg-white/85 shadow-sm backdrop-blur transition hover:scale-110",
            watching ? "text-promo" : "text-muted hover:text-promo"
          )}
          aria-label={watching ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={cn("h-4 w-4", watching && "fill-promo")} />
        </button>

        {isAuction ? (
          <div className="absolute inset-x-3 bottom-3 flex items-center justify-between rounded-xl bg-navy/95 px-3 py-2 text-[10px] font-semibold text-white backdrop-blur">
            <span>
              Bid <span className="text-teal-300">{formatUGX(bid)}</span>
            </span>
            <Countdown endsAt={product.auction!.endsAt} className="text-white/80" compact />
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              addToCart(product, {
                size: product.sizes?.[0],
                color: product.colors?.[0]?.n,
              });
            }}
            className="absolute inset-x-3 bottom-3 flex translate-y-0 items-center justify-center gap-1.5 rounded-xl bg-white/95 py-2.5 text-[11.5px] font-semibold text-brand-dark opacity-100 shadow-sm backdrop-blur transition-all duration-300 hover:bg-brand hover:text-white sm:translate-y-2 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100"
          >
            <ShoppingBag className="h-3.5 w-3.5" /> Add to cart
          </button>
        )}
      </div>

      <div className={cn("flex flex-1 flex-col p-4", compact && "p-3.5")}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            router.push(`/stall/${vendor?.slug ?? ""}`);
          }}
          className="mb-1 flex min-w-0 items-center gap-1 text-left text-[10px] font-semibold uppercase tracking-[0.08em] text-brand-dark hover:underline"
        >
          {allVendors[product.vendorId]?.verified && (
            <BadgeCheck className="h-3 w-3 shrink-0 text-brand" aria-label="Verified vendor" />
          )}
          <span className="truncate">{vendor?.name ?? "Local stall"}</span>
        </button>
        <h3 className="line-clamp-2 min-h-[2.75em] text-[14.5px] font-semibold leading-snug text-navy transition group-hover:text-brand-dark">
          {product.name}
        </h3>
        <div className="mt-1.5 flex items-center gap-1.5">
          <Stars rating={product.rating} size={11} />
          <span className="text-[10px] text-muted">{product.sold.toLocaleString()} sold</span>
        </div>

        <div className="mt-auto flex min-h-[46px] items-end justify-between gap-2 pt-3">
          <div className="min-h-[34px] min-w-0 flex-1">
            {isAuction ? (
              <>
                <p className="text-[10px] font-medium text-muted">Current bid</p>
                <p className="text-[17px] font-extrabold leading-tight text-navy">{formatUGX(bid)}</p>
              </>
            ) : (
              <div className="flex flex-wrap items-baseline gap-x-1.5">
                <p className="text-[17px] font-extrabold leading-tight text-navy">
                  {formatUGX(product.priceNum)}
                </p>
                {compareAt > product.priceNum && (
                  <p className="text-[11px] font-medium text-muted line-through">{formatUGX(compareAt)}</p>
                )}
              </div>
            )}
            <div className="mt-0.5 flex items-center gap-1.5">
              {product.delivery.pickup && (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-medium text-brand-dark">
                  <MapPin className="h-2.5 w-2.5" /> Pickup
                </span>
              )}
              {(product.delivery.shipping ?? 0) > 0 && (
                <span className="inline-flex items-center gap-0.5 text-[9px] font-medium text-muted">
                  <Truck className="h-2.5 w-2.5" /> National
                </span>
              )}
            </div>
          </div>
          {!isAuction && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                addToCart(product, {
                  size: product.sizes?.[0],
                  color: product.colors?.[0]?.n,
                });
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-brand-dark transition hover:border-brand hover:bg-brand hover:text-white"
              aria-label={`Add ${product.name} to cart`}
            >
              <Plus className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductRow({ products }: { products: Product[] }) {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-4 xl:grid-cols-5">
      {products.map((p) => (
        <div key={p.id} className="w-[46vw] shrink-0 snap-start sm:w-auto">
          <ProductCard product={p} compact />
        </div>
      ))}
    </div>
  );
}
