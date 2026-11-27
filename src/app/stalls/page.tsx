"use client";
/* eslint-disable @next/next/no-img-element */

import { useMemo, useState } from "react";
import Link from "next/link";
import { BadgeCheck, ArrowRight, MapPin, Search, Store, X } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { useSiteContent } from "@/components/providers/SiteContentProvider";
import { resolveCta } from "@/data/site-defaults";
import { VendorCard } from "@/components/market/VendorCard";
import { Button, EmptyState } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import { CATEGORY_OPTIONS } from "@/lib/market-categories";

export default function StallsPage() {
  const { allVendors, allProducts, hydrated } = useMarket();
  const { content } = useSiteContent();
  const banner = content.stallsBanner;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [city, setCity] = useState("all");

  const vendors = useMemo(() => Object.values(allVendors), [allVendors]);
  const cities = useMemo(() => Array.from(new Set(vendors.map((v) => v.city))).sort(), [vendors]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return vendors
      .filter((v) => {
        const matchesQuery = !q || v.name.toLowerCase().includes(q) || v.tagline.toLowerCase().includes(q) || v.city.toLowerCase().includes(q);
        const matchesCategory = category === "all" || v.categories.includes(category as never);
        const matchesCity = city === "all" || v.city === city;
        return matchesQuery && matchesCategory && matchesCity;
      })
      .sort((a, b) => b.followers - a.followers);
  }, [vendors, query, category, city]);

  return (
    <div>
      <section
        className={cn(
          "relative overflow-hidden border-b border-line",
          banner.enabled
            ? "bg-[linear-gradient(120deg,#000000_0%,#171717_58%,#404040_100%)]"
            : "bg-[linear-gradient(180deg,#F7FAFB_0%,#F0F5F7_100%)]"
        )}
      >
        {banner.enabled && banner.image && (
          <img
            src={banner.image}
            alt={banner.heading}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        {banner.enabled && banner.image && <div className="absolute inset-0 bg-navy/65" />}
        <div
          className={cn(
            "pointer-events-none absolute -right-16 -top-20 h-72 w-72 rounded-full blur-3xl",
            banner.enabled ? "bg-white/10" : "bg-teal-100/60"
          )}
        />
        <div className="relative mx-auto max-w-7xl px-4 py-12 sm:px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold shadow-sm",
                banner.enabled
                  ? "border-white/25 bg-white/15 text-white backdrop-blur"
                  : "border-brand/15 bg-white text-brand-dark"
              )}
            >
              <Store className="h-3 w-3" /> {vendors.length} independent stalls
            </span>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-medium",
                banner.enabled ? "bg-white/10 text-white/80" : "bg-white/70 text-muted"
              )}
            >
              <MapPin className="h-3 w-3" /> Kampala · Jinja · Mbarara · Mbale · Moroto
            </span>
          </div>

          {banner.enabled ? (
            <>
              {banner.eyebrow && (
                <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.2em] text-teal-100">
                  {banner.eyebrow}
                </p>
              )}
              <h1 className="mt-2 max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] text-white sm:text-5xl">
                {banner.heading}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
                {banner.description}
              </p>
              <Link
                href={resolveCta(banner.cta)}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-[12.5px] font-semibold text-brand-dark transition hover:bg-teal-50"
              >
                {banner.ctaText} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </>
          ) : (
            <>
              <h1 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-[-0.03em] text-navy sm:text-5xl">
                Every stall in the market, in one directory.
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted">
                Meet the vendors behind the products. Follow a stall to see new drops, or step inside to
                browse their full range and read verified reviews.
              </p>
            </>
          )}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-wrap items-center gap-2">
          <div className="flex w-full items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 sm:w-72">
            <Search className="h-4 w-4 text-muted" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stalls, cities, makers…"
              className="min-w-0 flex-1 bg-transparent text-sm outline-none"
              aria-label="Search stalls"
            />
            {query && <button onClick={() => setQuery("")} aria-label="Clear"><X className="h-3.5 w-3.5 text-muted" /></button>}
          </div>
          <select value={city} onChange={(e) => setCity(e.target.value)} className="rounded-xl border border-line bg-white px-3 py-2.5 text-xs font-semibold text-ink outline-none" aria-label="Filter by city">
            <option value="all">All cities</option>
            {cities.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <div className="no-scrollbar flex w-full items-center gap-1.5 overflow-x-auto sm:w-auto">
            <button
              onClick={() => setCategory("all")}
              className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold", category === "all" ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand")}
            >
              All categories
            </button>
            {CATEGORY_OPTIONS.map((c) => (
              <button
                key={c.id}
                onClick={() => setCategory(c.id)}
                className={cn("whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-bold", category === c.id ? "border-brand bg-brand text-white" : "border-line bg-white text-ink hover:border-brand")}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        <div className="mb-4 flex items-center justify-between">
          <p className="text-xs text-muted">{hydrated ? filtered.length : 0} stalls found</p>
          <span className="flex items-center gap-1 text-[10.5px] font-semibold text-teal-700"><BadgeCheck className="h-3.5 w-3.5" /> Verified vendors highlighted</span>
        </div>

        {!hydrated ? (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-sand-2" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Store className="h-6 w-6" />}
            title="No stalls match"
            body="Try a different city or category, or clear your search to see every vendor."
            action={<Button onClick={() => { setQuery(""); setCity("all"); setCategory("all"); }}>Clear filters</Button>}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {filtered.map((vendor) => (
              <VendorCard key={vendor.id} vendor={vendor} productCount={allProducts.filter((p) => p.vendorId === vendor.id).length} />
            ))}
          </div>
        )}

        <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-[#FFFFFF] p-5">
          <div>
            <h2 className="font-display text-xl font-semibold text-teal-950">Your stall could be here next Market Day.</h2>
            <p className="mt-1 text-xs text-muted">KYC takes one afternoon. Listings go live immediately after approval.</p>
          </div>
          <Button href="/sell" variant="lime" size="md">Open your stall</Button>
        </div>
      </div>
    </div>
  );
}
