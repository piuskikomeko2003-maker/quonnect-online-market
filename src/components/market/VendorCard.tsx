"use client";

import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, MapPin, Store } from "lucide-react";
import { Vendor } from "@/types/market";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Stars } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export function VendorCard({ vendor, productCount }: { vendor: Vendor; productCount: number }) {
  const router = useRouter();
  const { following, toggleFollow } = useMarket();
  const isFollowing = following.includes(vendor.id);

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-line bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(32,36,58,0.3)]">
      <button onClick={() => router.push(`/stall/${vendor.slug}`)} className="block h-24 w-full" aria-label={`Visit ${vendor.name}`}>
        <span className="block h-full w-full" style={{ background: vendor.banner }} />
      </button>
      <div className="relative px-4 pb-4">
        <button
          onClick={() => router.push(`/stall/${vendor.slug}`)}
          className="absolute -top-7 left-4 flex h-14 w-14 items-center justify-center rounded-2xl border-[3px] border-white text-sm font-bold text-white shadow-md"
          style={{ backgroundColor: vendor.avatarBg }}
        >
          {vendor.initials}
        </button>
        <div className="flex items-start justify-between gap-2 pt-9">
          <div className="min-w-0">
            <button
              onClick={() => router.push(`/stall/${vendor.slug}`)}
              className="flex items-center gap-1 text-left font-display text-[15px] font-bold leading-tight text-navy group-hover:text-brand-dark"
            >
              <span className="truncate">{vendor.name}</span>
              {vendor.verified && <BadgeCheck className="h-4 w-4 shrink-0 text-brand" />}
            </button>
            <p className="mt-1 flex items-center gap-1 text-[11px] text-muted">
              <MapPin className="h-3 w-3" /> {vendor.city} · {productCount} items
            </p>
          </div>
          <button
            onClick={() => toggleFollow(vendor.id)}
            className={cn(
              "shrink-0 rounded-full border px-3 py-1.5 text-[10.5px] font-semibold transition",
              isFollowing
                ? "border-brand-soft bg-brand-soft text-brand-dark"
                : "border-line text-navy hover:border-brand hover:text-brand-dark"
            )}
          >
            {isFollowing ? "Following" : "+ Follow"}
          </button>
        </div>

        <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-muted">{vendor.tagline}</p>

        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <Stars rating={vendor.rating} count={vendor.reviewCount} size={11} />
          <span className="text-[10px] font-medium text-muted">
            {(vendor.followers + (isFollowing ? 1 : 0)).toLocaleString()} followers
          </span>
        </div>

        <button
          onClick={() => router.push(`/stall/${vendor.slug}`)}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-surface py-2.5 text-[11px] font-semibold text-brand-dark transition hover:bg-brand hover:text-white"
        >
          <Store className="h-3.5 w-3.5" /> Visit stall <ArrowRight className="h-3 w-3" />
        </button>
      </div>
    </article>
  );
}
