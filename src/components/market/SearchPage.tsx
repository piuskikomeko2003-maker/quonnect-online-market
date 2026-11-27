"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUpDown,
  BadgeCheck,
  Check,
  ChevronDown,
  Fish,
  Gavel,
  HandCoins,
  LayoutGrid,
  List,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
  Zap,
} from "lucide-react";
import { CATEGORIES, CATEGORY_OPTIONS } from "@/lib/market-categories";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { ProductCard, ProductSkeleton } from "@/components/market/ProductCard";
import { ProductArt } from "@/components/market/ProductArt";
import { CategoryBanner } from "@/components/market/CategoryBanner";
import { Badge, Button, EmptyState, Stars, inputClass } from "@/components/ui/primitives";
import { formatUGX } from "@/lib/cart";
import { cn } from "@/lib/utils";
import { Product } from "@/types/market";

type Sort = "relevance" | "price-asc" | "price-desc" | "rating" | "ending" | "newest";

const PRICE_FLOOR = 5000;
const PRICE_CEILING = 2000000;

function clampMaxPrice(raw: string | null) {
  const value = Number(raw);
  if (!raw || !Number.isFinite(value) || value <= 0) return PRICE_CEILING;
  return Math.min(Math.max(value, PRICE_FLOOR), PRICE_CEILING);
}

const FORMATS = [
  { id: "all", label: "All formats", icon: Sparkles },
  { id: "buy-now", label: "Buy It Now", icon: Zap },
  { id: "offer", label: "Accepts offers", icon: HandCoins },
  { id: "auction", label: "Live auction", icon: Gavel },
];

export function SearchPage() {
  const params = useSearchParams();
  const router = useRouter();
  const { allProducts, allVendors, hydrated } = useMarket();

  const initialCategory = params.get("category") ?? "all";
  const initialQuery = params.get("q") ?? "";
  const initialFormat = params.get("format") ?? "all";
  const dealOnly = params.get("deal") === "market-day";
  const flashOnly = params.get("deal") === "flash";

  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [format, setFormat] = useState(initialFormat);
  const [maxPrice, setMaxPrice] = useState(() => clampMaxPrice(params.get("max")));
  const [city, setCity] = useState("all");
  const [minRating, setMinRating] = useState(0);
  const [condition, setCondition] = useState("all");
  const [pickupOnly, setPickupOnly] = useState(false);
  const [offersOnly, setOffersOnly] = useState(false);
  const [inStock, setInStock] = useState(false);
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [sort, setSort] = useState<Sort>(dealOnly ? "ending" : "relevance");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCategory(params.get("category") ?? "all");
      setQuery(params.get("q") ?? "");
      setFormat(params.get("format") ?? "all");
      setMaxPrice(clampMaxPrice(params.get("max")));
    }, 0);
    return () => clearTimeout(timer);
  }, [params]);

  const cities = useMemo(
    () => Array.from(new Set(Object.values(allVendors).map((v) => v.city))).sort(),
    [allVendors]
  );

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = allProducts.filter((product) => {
      const vendor = allVendors[product.vendorId];
      const matchesQuery =
        !q ||
        product.name.toLowerCase().includes(q) ||
        product.desc.toLowerCase().includes(q) ||
        product.category.includes(q) ||
        vendor?.name.toLowerCase().includes(q) ||
        vendor?.city.toLowerCase().includes(q);
      const matchesCategory = category === "all" || product.category === category;
      const matchesFormat =
        format === "all" ||
        (format === "buy-now") ||
        (format === "offer" && product.acceptsOffers) ||
        (format === "auction" && product.auction);
      const matchesDeal = !dealOnly || product.featured || product.trending;
      const matchesFlash = !flashOnly || Boolean(product.dealPercent);
      const matchesPrice = product.priceNum <= maxPrice;
      const matchesCity = city === "all" || vendor?.city === city;
      const matchesRating = product.rating >= minRating;
      const matchesCondition = condition === "all" || product.condition === condition;
      const matchesPickup = !pickupOnly || product.delivery.pickup;
      const matchesOffer = !offersOnly || product.acceptsOffers;
      const matchesStock = !inStock || product.stock > 0;
      const matchesVerified = !verifiedOnly || vendor?.verified;
      return (
        matchesQuery &&
        matchesCategory &&
        matchesFormat &&
        matchesDeal &&
        matchesFlash &&
        matchesPrice &&
        matchesCity &&
        matchesRating &&
        matchesCondition &&
        matchesPickup &&
        matchesOffer &&
        matchesStock &&
        matchesVerified
      );
    });

    list = [...list].sort((a, b) => {
      switch (sort) {
        case "price-asc":
          return a.priceNum - b.priceNum;
        case "price-desc":
          return b.priceNum - a.priceNum;
        case "rating":
          return b.rating - a.rating;
        case "ending":
          return (a.auction?.endsAt ?? Infinity) - (b.auction?.endsAt ?? Infinity);
        case "newest":
          return Number(b.id.replace(/\D/g, "")) - Number(a.id.replace(/\D/g, ""));
        default:
          return Number(Boolean(b.featured)) - Number(Boolean(a.featured)) || b.sold - a.sold;
      }
    });
    return list;
  }, [allProducts, allVendors, query, category, format, dealOnly, flashOnly, maxPrice, city, minRating, condition, pickupOnly, offersOnly, inStock, verifiedOnly, sort]);

  const activeCategory = CATEGORIES.find((c) => c.id === category);
  const activeFormat = FORMATS.find((f) => f.id === format);
  const activeFilters = [
    category !== "all" && { label: activeCategory?.name ?? category, clear: () => setCategory("all") },
    format !== "all" && { label: activeFormat?.label ?? format, clear: () => setFormat("all") },
    maxPrice < 2000000 && { label: `Under ${formatUGX(maxPrice)}`, clear: () => setMaxPrice(2000000) },
    city !== "all" && { label: city, clear: () => setCity("all") },
    minRating > 0 && { label: `${minRating} stars & up`, clear: () => setMinRating(0) },
    condition !== "all" && { label: condition, clear: () => setCondition("all") },
    pickupOnly && { label: "Pickup available", clear: () => setPickupOnly(false) },
    offersOnly && { label: "Accepts offers", clear: () => setOffersOnly(false) },
    verifiedOnly && { label: "Verified stalls", clear: () => setVerifiedOnly(false) },
  ].filter(Boolean) as { label: string; clear: () => void }[];

  function resetAll() {
    setCategory("all");
    setFormat("all");
    setMaxPrice(2000000);
    setCity("all");
    setMinRating(0);
    setCondition("all");
    setPickupOnly(false);
    setOffersOnly(false);
    setInStock(false);
    setVerifiedOnly(false);
    setQuery("");
    router.push("/search");
  }

  const heading = flashOnly
    ? "Flash sales"
    : dealOnly
    ? "Market Day deals"
    : activeCategory && category !== "all"
    ? activeCategory.name
    : query
    ? `Results for “${query}”`
    : "All stalls, all items";

  // A category landing page: the shopper opened a top-level category without
  // picking a subcategory (subcategories add a `q` filter).
  const showCategoryBanner =
    category !== "all" && !query.trim() && !dealOnly && !flashOnly;

  return (
    <div>
      {showCategoryBanner && (
        <CategoryBanner
          categoryId={category}
          productCount={hydrated ? results.length : undefined}
        />
      )}

      <div className="border-b border-line bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <nav className="mb-2 flex items-center gap-1.5 text-[11px] text-muted">
            <Link href="/" className="hover:text-teal-900">Home</Link>
            <span>/</span>
            <span className="font-semibold text-ink">Search</span>
            {category !== "all" && (
              <>
                <span>/</span>
                <span className="font-semibold text-ink">{activeCategory?.name}</span>
              </>
            )}
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className={cn("font-display text-[26px] font-extrabold tracking-tight text-navy sm:text-[30px]", showCategoryBanner && "sr-only")}>{heading}</h1>
              <p className="mt-1 flex items-center gap-2 text-xs text-muted">
                {hydrated ? results.length : 0} items across{" "}
                {new Set(results.map((p) => p.vendorId)).size}{" "}
                {new Set(results.map((p) => p.vendorId)).size === 1 ? "stall" : "stalls"}
                {dealOnly && <Badge tone="danger">Ends Sunday</Badge>}
                {flashOnly && <Badge tone="danger">Limited time</Badge>}
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const sp = new URLSearchParams();
                if (query) sp.set("q", query);
                if (category !== "all") sp.set("category", category);
                if (format !== "all") sp.set("format", format);
                router.push(`/search?${sp.toString()}`);
              }}
              className="flex w-full max-w-sm items-center gap-2 rounded-xl border border-line bg-white px-3 py-2 sm:w-auto"
            >
              <Search className="h-4 w-4 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search again…"
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                aria-label="Search"
              />
              {query && (
                <button type="button" onClick={() => setQuery("")} aria-label="Clear">
                  <X className="h-3.5 w-3.5 text-muted" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-[248px_1fr]">
          {/* FILTERS */}
          <div>
            <button
              onClick={() => setFiltersOpen((v) => !v)}
              className="mb-2 flex w-full items-center justify-between rounded-xl border border-line bg-white px-4 py-3 text-sm font-semibold text-teal-900 lg:hidden"
            >
              <span className="flex items-center gap-2"><SlidersHorizontal className="h-4 w-4" /> Filters</span>
              <ChevronDown className={cn("h-4 w-4 transition", filtersOpen && "rotate-180")} />
            </button>
            <aside className={cn("card-surface sticky top-28 max-h-[calc(100vh-8rem)] overflow-y-auto p-4", !filtersOpen && "hidden lg:block")}>
              <div className="mb-3 flex items-center justify-between">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-900">
                  <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
                </p>
                <button onClick={resetAll} className="text-[10.5px] font-bold text-teal-700 hover:underline">
                  Reset all
                </button>
              </div>

              <FilterSection title="Categories">
                <div className="space-y-0.5">
                  <FilterRadio checked={category === "all"} onChange={() => setCategory("all")} label="All categories" />
                  {CATEGORY_OPTIONS.map((cat) => (
                    <FilterRadio
                      key={cat.id}
                      checked={category === cat.id}
                      onChange={() => setCategory(cat.id)}
                      label={cat.name}
                    />
                  ))}
                </div>
              </FilterSection>

              <FilterSection title="Buying format">
                {FORMATS.map((f) => (
                  <FilterRadio
                    key={f.id}
                    checked={format === f.id}
                    onChange={() => setFormat(f.id)}
                    label={f.label}
                  />
                ))}
              </FilterSection>

              <FilterSection title="Maximum price">
                <input
                  type="range"
                  min={5000}
                  max={2000000}
                  step={5000}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(Number(e.target.value))}
                  className="w-full"
                  aria-label="Maximum price"
                />
                <div className="mt-1 flex justify-between text-[10px] font-semibold text-muted">
                  <span>UGX 5,000</span>
                  <span className="text-teal-900">{formatUGX(maxPrice)}</span>
                </div>
              </FilterSection>

              <FilterSection title="Stall location">
                <select value={city} onChange={(e) => setCity(e.target.value)} className={inputClass} aria-label="City">
                  <option value="all">All cities</option>
                  {cities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </FilterSection>

              <FilterSection title="Seller rating">
                <div className="flex flex-wrap gap-1.5">
                  {[0, 4, 4.5, 4.8].map((r) => (
                    <button
                      key={r}
                      onClick={() => setMinRating(r)}
                      className={cn(
                        "flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-[10.5px] font-bold transition",
                        minRating === r ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-ink hover:border-teal-500"
                      )}
                    >
                      {r === 0 ? "Any" : <>{r.toFixed(1)} <Star className="h-2.5 w-2.5 fill-current" /> +</>}
                    </button>
                  ))}
                </div>
              </FilterSection>

              <FilterSection title="Condition">
                <select value={condition} onChange={(e) => setCondition(e.target.value)} className={inputClass} aria-label="Condition">
                  <option value="all">Any condition</option>
                  {["New", "Used", "Refurbished", "Handmade"].map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </FilterSection>

              <FilterSection title="Delivery & trust">
                <CheckOption checked={pickupOnly} onChange={() => setPickupOnly((v) => !v)} label="Market Day pickup" icon={<MapPin className="h-3 w-3" />} />
                <CheckOption checked={offersOnly} onChange={() => setOffersOnly((v) => !v)} label="Accepts offers" icon={<HandCoins className="h-3 w-3" />} />
                <CheckOption checked={inStock} onChange={() => setInStock((v) => !v)} label="In stock only" icon={<Check className="h-3 w-3" />} />
                <CheckOption checked={verifiedOnly} onChange={() => setVerifiedOnly((v) => !v)} label="Verified stalls" icon={<BadgeCheck className="h-3 w-3" />} />
              </FilterSection>
            </aside>
          </div>

          {/* RESULTS */}
          <div id="category-products" className="min-w-0 scroll-mt-32">
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {activeFilters.map((f) => (
                  <button
                    key={f.label}
                    onClick={f.clear}
                    className="flex items-center gap-1 rounded-full border border-teal-700/20 bg-teal-100 px-2.5 py-1.5 text-[10.5px] font-bold text-teal-900 hover:bg-teal-100/70"
                  >
                    {f.label} <X className="h-2.5 w-2.5" />
                  </button>
                ))}
                {activeFilters.length > 0 && (
                  <button onClick={resetAll} className="text-[10.5px] font-bold text-muted hover:text-teal-900">
                    Clear
                  </button>
                )}
              </div>
              <div className="ml-auto flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg border border-line bg-white px-2 py-1.5">
                  <ArrowUpDown className="h-3 w-3 text-muted" />
                  <select
                    value={sort}
                    onChange={(e) => setSort(e.target.value as Sort)}
                    className="cursor-pointer bg-transparent text-[11px] font-semibold text-ink outline-none"
                    aria-label="Sort results"
                  >
                    <option value="relevance">Best match</option>
                    <option value="price-asc">Price: low to high</option>
                    <option value="price-desc">Price: high to low</option>
                    <option value="rating">Top rated</option>
                    <option value="ending">Ending soon</option>
                    <option value="newest">Newest</option>
                  </select>
                </div>
                <div className="hidden items-center rounded-lg border border-line bg-white p-0.5 sm:flex">
                  <button onClick={() => setView("grid")} className={cn("rounded-md p-1.5", view === "grid" ? "bg-teal-900 text-white" : "text-muted")} aria-label="Grid view">
                    <LayoutGrid className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setView("list")} className={cn("rounded-md p-1.5", view === "list" ? "bg-teal-900 text-white" : "text-muted")} aria-label="List view">
                    <List className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {!hydrated ? (
              <ProductSkeleton count={10} />
            ) : results.length === 0 ? (
              <EmptyState
                icon={<Fish className="h-6 w-6" />}
                title="No items match those filters"
                body="Try widening your price range, clearing the category, or searching for something broader like “basket”."
                action={<Button onClick={resetAll} variant="primary">Reset all filters</Button>}
              />
            ) : view === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {results.map((product) => (
                  <ProductCard key={product.id} product={product} compact />
                ))}
              </div>
            ) : (
              <div className="space-y-2.5">
                {results.map((product) => (
                  <ListRow key={product.id} product={product} />
                ))}
              </div>
            )}

            {results.length > 12 && (
              <div className="mt-8 flex items-center justify-center gap-2">
                <button className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-muted" disabled>
                  Previous
                </button>
                {[1, 2, 3].map((n) => (
                  <button
                    key={n}
                    className={cn(
                      "h-8 w-8 rounded-lg border text-xs font-bold",
                      n === 1 ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-ink hover:border-teal-500"
                    )}
                  >
                    {n}
                  </button>
                ))}
                <button className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-ink hover:border-teal-500">
                  Next
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function FilterSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line/70 py-3 first:border-t-0 first:pt-0">
      <p className="mb-2 text-[10.5px] font-bold uppercase tracking-wider text-muted">{title}</p>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function FilterRadio({ checked, onChange, label }: { checked: boolean; onChange: () => void; label: string }) {
  return (
    <button onClick={onChange} className="flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-left text-[11.5px] font-medium text-ink transition hover:bg-sand">
      <span className={cn("flex h-3.5 w-3.5 items-center justify-center rounded-full border", checked ? "border-teal-900 bg-teal-900" : "border-line bg-white")}>
        {checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
      </span>
      {label}
    </button>
  );
}

function CheckOption({ checked, onChange, label, icon }: { checked: boolean; onChange: () => void; label: string; icon: React.ReactNode }) {
  return (
    <button onClick={onChange} className="flex w-full items-center gap-2 rounded-md px-1 py-1.5 text-left text-[11.5px] font-medium text-ink transition hover:bg-sand">
      <span className={cn("flex h-3.5 w-3.5 items-center justify-center rounded border", checked ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white")}>
        {checked && <Check className="h-2.5 w-2.5" />}
      </span>
      <span className="flex items-center gap-1 text-muted">{icon}</span>
      {label}
    </button>
  );
}

function ListRow({ product }: { product: Product }) {
  const { allVendors, addToCart } = useMarket();
  const vendor = allVendors[product.vendorId];
  return (
    <div className="flex gap-3 rounded-2xl border border-line bg-[#FFFFFF] p-3 transition hover:border-teal-500/50 hover:shadow-card">
      <Link href={`/product/${product.id}`} className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl text-3xl" style={{ backgroundColor: product.bg }}>
        <ProductArt name={product.name} image={product.image} />
      </Link>
      <div className="min-w-0 flex-1">
        <Link href={`/stall/${vendor?.slug}`} className="text-[10px] font-bold uppercase tracking-wide text-teal-700 hover:underline">
          {vendor?.name} {vendor?.verified && <BadgeCheck className="inline h-3 w-3" aria-label="Verified" />}
        </Link>
        <Link href={`/product/${product.id}`} className="line-clamp-1 block font-display text-base font-semibold text-ink hover:text-teal-900">
          {product.name}
        </Link>
        <div className="mt-0.5 flex items-center gap-2">
          <Stars rating={product.rating} count={product.reviewCount} size={11} />
          <span className="text-[10px] text-muted">{product.sold.toLocaleString()} sold</span>
        </div>
        <p className="mt-1 line-clamp-1 text-[11px] text-muted">{product.desc}</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {product.delivery.pickup && <Badge tone="teal"><MapPin className="h-2.5 w-2.5" /> Pickup</Badge>}
          {product.acceptsOffers && <Badge tone="lime"><HandCoins className="h-2.5 w-2.5" /> Offers</Badge>}
          {product.auction && <Badge tone="amber"><Gavel className="h-2.5 w-2.5" /> Auction</Badge>}
        </div>
      </div>
      <div className="flex shrink-0 flex-col items-end justify-between">
        <div className="text-right">
          <p className="text-[10px] uppercase text-muted">{product.auction ? "Current bid" : "Price"}</p>
          <p className="text-lg font-extrabold text-teal-950">{formatUGX(product.priceNum)}</p>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => addToCart(product, { size: product.sizes?.[0], color: product.colors?.[0]?.n })}
            className="rounded-lg bg-cta-dark px-3 py-1.5 text-[10.5px] font-bold text-white transition hover:bg-cta-dark-hover"
          >
            Add to cart
          </button>
          <Link href={`/product/${product.id}`} className="rounded-lg border border-line px-2.5 py-1.5 text-[10.5px] font-bold text-teal-900 hover:border-teal-500">
            View
          </Link>
        </div>
      </div>
    </div>
  );
}

export function SearchSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="skeleton h-8 w-64 rounded-lg" />
      <div className="mt-6">
        <ProductSkeleton count={10} />
      </div>
    </div>
  );
}
