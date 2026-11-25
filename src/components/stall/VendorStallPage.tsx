"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  ChevronRight,
  Heart,
  MapPin,
  MessageCircle,
  Package,
  Search,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  Truck,
  X,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { ProductCard } from "@/components/market/ProductCard";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Field,
  Modal,
  Stars,
  inputClass,
} from "@/components/ui/primitives";
import { formatUGX } from "@/lib/cart";
import { cn } from "@/lib/utils";

export function VendorStallPage() {
  const params = useParams<{ slug: string }>();
  const {
    getVendorBySlug,
    allProducts,
    hydrated,
    following,
    toggleFollow,
    reviews,
    promos,
    sendMessage,
  } = useMarket();

  const vendor = getVendorBySlug(params.slug);
  const [tab, setTab] = useState<"items" | "about" | "reviews" | "delivery">("items");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");
  const [messageOpen, setMessageOpen] = useState(false);
  const [messageText, setMessageText] = useState("");
  const [copied, setCopied] = useState(false);

  const products = useMemo(
    () => (vendor ? allProducts.filter((p) => p.vendorId === vendor.id) : []),
    [allProducts, vendor]
  );

  const vendorReviews = useMemo(
    () => (vendor ? reviews.filter((r) => r.vendorId === vendor.id) : []),
    [reviews, vendor]
  );

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))),
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory = category === "all" || p.category === category;
      const matchesQuery =
        !q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [products, category, query]);

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl px-4 py-10"><div className="h-48 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  if (!vendor) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Store className="h-6 w-6" />}
          title="Stall not found"
          body="This stall may have closed or changed its address. Browse the full market directory instead."
          action={<Button href="/stalls">Browse stalls</Button>}
        />
      </div>
    );
  }

  const isFollowing = following.includes(vendor.id);
  const vendorPromo = promos.find((p) => p.vendorId === vendor.id);
  const cheapest = products.length ? Math.min(...products.map((p) => p.priceNum)) : 0;

  function share() {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`https://quonnect.ug/stall/${vendor!.slug}`).catch(() => {});
    }
  }

  function handleMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    sendMessage(vendor!.id, messageText.trim());
    setMessageText("");
    setMessageOpen(false);
  }

  return (
    <div>
      {/* COVER */}
      <section className="relative overflow-hidden text-white" style={{ background: vendor.banner }}>
        <div className="texture-dots absolute inset-0 opacity-25" />
        <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
        <div className="relative mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">
          <nav className="mb-6 flex items-center gap-1.5 text-[11px] text-white/65">
            <Link href="/" className="hover:text-white">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/stalls" className="hover:text-white">Stalls</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-white">{vendor.name}</span>
          </nav>

          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <Avatar initials={vendor.initials} bg="rgba(255,255,255,0.18)" size="xl" className="h-20 w-20 border-2 border-white/40 text-2xl sm:h-24 sm:w-24" />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">{vendor.name}</h1>
                {vendor.verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-lime px-2 py-1 text-[10px] font-extrabold text-teal-950">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </span>
                )}
                {!vendor.verified && <Badge tone="white">New stall</Badge>}
              </div>
              <p className="mt-1 max-w-2xl text-[13px] text-white/75">{vendor.tagline}</p>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-white/75">
                <span className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {vendor.loc}</span>
                <span className="flex items-center gap-1"><Star className="h-3 w-3 fill-lime text-lime" /> {vendor.rating} ({vendor.reviewCount.toLocaleString()} reviews)</span>
                <span className="flex items-center gap-1"><Heart className="h-3 w-3" /> {(vendor.followers + (isFollowing ? 1 : 0)).toLocaleString()} followers</span>
                <span className="flex items-center gap-1"><Store className="h-3 w-3" /> Since {vendor.joined}</span>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  onClick={() => toggleFollow(vendor.id)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition",
                    isFollowing ? "bg-white/20 text-white hover:bg-white/25" : "bg-lime text-teal-950 hover:bg-[#14b8a6]"
                  )}
                >
                  <Heart className={cn("h-3.5 w-3.5", isFollowing && "fill-current")} />
                  {isFollowing ? "Following stall" : "Follow stall"}
                </button>
                <Button variant="outline" size="sm" onClick={() => setMessageOpen(true)} className="border-white/40 bg-transparent text-white hover:bg-white hover:text-brand-dark">
                  <MessageCircle className="h-3.5 w-3.5" /> Message seller
                </Button>
                <Button variant="outline" size="sm" onClick={share} className="border-white/40 bg-transparent text-white hover:bg-white hover:text-brand-dark">
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Share2 className="h-3.5 w-3.5" />} {copied ? "Copied" : "Share stall"}
                </Button>
              </div>
            </div>

            <div className="grid min-w-[220px] grid-cols-3 gap-1.5 rounded-2xl border border-white/15 bg-white/10 p-2.5 backdrop-blur">
              {[
                { label: "Trust", value: `${vendor.trustScore}` },
                { label: "Items", value: products.length },
                { label: "Replies", value: `${vendor.responseRate}%` },
              ].map((stat) => (
                <div key={stat.label} className="rounded-xl bg-teal-950/30 px-2 py-2.5 text-center">
                  <p className="font-display text-xl font-semibold text-lime">{stat.value}</p>
                  <p className="text-[9px] font-bold uppercase tracking-wide text-white/60">{stat.label}</p>
                </div>
              ))}
              <div className="col-span-3 flex items-center justify-center gap-1.5 rounded-lg bg-teal-950/30 py-1.5 text-[9.5px] font-semibold text-white/70">
                <ShieldCheck className="h-3 w-3 text-lime" /> All orders escrow protected
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STICKY STALL NAV */}
      <div className="sticky top-[104px] z-30 border-b border-line bg-sand/95 backdrop-blur-md md:top-[136px]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-2.5 sm:px-6">
          <div className="flex items-center gap-0.5">
            {[
              { id: "items", label: `Items (${products.length})` },
              { id: "about", label: "About" },
              { id: "reviews", label: `Reviews (${vendorReviews.length})` },
              { id: "delivery", label: "Delivery" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={cn(
                  "rounded-full px-3 py-1.5 text-[11px] font-bold transition",
                  tab === t.id ? "bg-teal-900 text-white" : "text-muted hover:bg-white hover:text-teal-900"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex w-full items-center gap-2 sm:w-auto">
            <div className="flex flex-1 items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 sm:w-48">
              <Search className="h-3.5 w-3.5 text-muted" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search this stall"
                className="min-w-0 flex-1 bg-transparent text-[11px] outline-none"
                aria-label="Search within stall"
              />
              {query && <button onClick={() => setQuery("")} aria-label="Clear"><X className="h-3 w-3 text-muted" /></button>}
            </div>
            <span className="hidden items-center gap-1 text-[10px] font-semibold text-teal-700 sm:flex">
              <Truck className="h-3 w-3" /> {vendor.shipsNationwide ? "Nationwide" : "Local"}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {tab === "items" && (
          <>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <button
                onClick={() => setCategory("all")}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition",
                  category === "all" ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-ink hover:border-teal-500"
                )}
              >
                All items
              </button>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-[11px] font-bold capitalize transition",
                    category === c ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-ink hover:border-teal-500"
                  )}
                >
                  {c.replace("-", " ")}
                </button>
              ))}
              <span className="ml-auto text-[10.5px] text-muted">
                {filtered.length} items · from {formatUGX(cheapest)}
              </span>
            </div>

            {vendorPromo && (
              <div className="mb-5 flex flex-wrap items-center gap-3 rounded-2xl border border-lime/60 bg-lime/15 px-4 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-white"><Sparkles className="h-4 w-4" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-teal-950">{vendorPromo.label} — this stall only</p>
                  <p className="text-[10.5px] text-teal-900/70">Use code at checkout · min spend {formatUGX(vendorPromo.minSpend)} · max {formatUGX(vendorPromo.maxDiscount)} off</p>
                </div>
                <span className="rounded-lg border border-dashed border-teal-900/40 bg-white px-3 py-1.5 font-mono text-xs font-extrabold tracking-wider text-teal-950">
                  {vendorPromo.code}
                </span>
              </div>
            )}

            {filtered.length === 0 ? (
              <EmptyState
                icon={<Search className="h-6 w-6" />}
                title="Nothing matches in this stall"
                body="Try a different search term or browse all of the stall's items."
                action={<Button onClick={() => { setQuery(""); setCategory("all"); }}>Clear filters</Button>}
              />
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} compact />
                ))}
              </div>
            )}
          </>
        )}

        {tab === "about" && (
          <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
            <div className="card-surface p-6">
              <h2 className="font-display text-2xl font-semibold text-teal-950">The story behind the stall</h2>
              <p className="mt-3 text-sm leading-relaxed text-muted">{vendor.desc}</p>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {vendor.name} has been part of Quonnect since {vendor.joined}. Orders are packed by the
                vendor team and handed to a vetted rider or courier, with every status update visible in
                your buyer account.
              </p>
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {vendor.badges.map((badge) => (
                  <div key={badge} className="flex items-center gap-2 rounded-xl bg-sand px-3 py-2.5">
                    <BadgeCheck className="h-4 w-4 text-teal-700" />
                    <span className="text-[11px] font-bold text-teal-950">{badge}</span>
                  </div>
                ))}
                <div className="flex items-center gap-2 rounded-xl bg-sand px-3 py-2.5">
                  <MapPin className="h-4 w-4 text-teal-700" />
                  <span className="text-[11px] font-bold text-teal-950">{vendor.loc}</span>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-sand px-3 py-2.5">
                  <Package className="h-4 w-4 text-teal-700" />
                  <span className="text-[11px] font-bold text-teal-950">{products.length} live listings</span>
                </div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="card-surface p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Stall policies</h3>
                <div className="mt-3 space-y-3">
                  <Policy icon={<ShieldCheck className="h-4 w-4" />} title="Buyer protection" body="Funds stay in escrow until you confirm delivery. 14 days to report an issue." />
                  <Policy icon={<Truck className="h-4 w-4" />} title="Dispatch" body={vendor.boda ? "Boda within 90 minutes in the city. Nationwide courier in 1–3 days." : "Nationwide courier in 2–4 days. No local boda dispatch."} />
                  <Policy icon={<Heart className="h-4 w-4" />} title="Returns" body="Unused items accepted within 14 days. Perishables are covered if not as described." />
                </div>
              </div>
              <div className="card-surface p-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-muted">Delivery options</h3>
                <div className="mt-2 space-y-2 text-[11px]">
                  <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-muted"><MapPin className="h-3 w-3" /> Market Day pickup</span><span className="font-bold text-teal-900">{vendor.pickup ? "Available" : "—"}</span></div>
                  <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-muted"><Truck className="h-3 w-3" /> Boda dispatch</span><span className="font-bold text-teal-900">{vendor.boda ? "Same day" : "—"}</span></div>
                  <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-muted"><Package className="h-3 w-3" /> Nationwide shipping</span><span className="font-bold text-teal-900">{vendor.shipsNationwide ? "Yes" : "—"}</span></div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === "reviews" && (
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <div className="card-surface h-fit p-5 text-center">
              <p className="font-display text-5xl font-semibold text-teal-950">{vendor.rating}</p>
              <Stars rating={vendor.rating} size={16} className="mt-1 justify-center" />
              <p className="mt-1 text-[11px] text-muted">{vendor.reviewCount.toLocaleString()} verified reviews</p>
              <div className="mt-4 space-y-1.5 text-left">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const width = stars === 5 ? 78 : stars === 4 ? 16 : stars === 3 ? 4 : stars === 2 ? 1 : 1;
                  return (
                    <div key={stars} className="flex items-center gap-2">
                      <span className="w-3 text-[10px] font-bold text-muted">{stars}</span>
                      <Star className="h-2.5 w-2.5 fill-amber text-amber" />
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-sand-2">
                        <div className="h-full rounded-full bg-amber" style={{ width: `${width}%` }} />
                      </div>
                      <span className="w-6 text-right text-[9px] text-muted">{width}%</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 border-t border-line pt-3 text-left">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Trust score</p>
                <p className="mt-1 font-display text-2xl font-semibold text-teal-900">{vendor.trustScore}/100</p>
                <p className="text-[10px] text-muted">Based on on-time delivery, disputes and response rate.</p>
              </div>
            </div>
            <div className="space-y-2.5">
              {vendorReviews.map((review) => (
                <div key={review.id} className="card-surface p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-[10px] font-bold text-teal-900">
                        {review.author.slice(0, 2).toUpperCase()}
                      </span>
                      <div>
                        <p className="text-xs font-bold text-ink">{review.author}</p>
                        <p className="text-[10px] text-muted">{review.date} · verified purchase</p>
                      </div>
                    </div>
                    <span className="flex items-center gap-0.5 text-[11px] font-bold text-amber"><Star className="h-3 w-3 fill-amber" /> {review.rating}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-muted">{review.text}</p>
                  {review.productId && (
                    <Link href={`/product/${review.productId}`} className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 hover:underline">
                      <ArrowLeft className="h-2.5 w-2.5" /> View reviewed item
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {tab === "delivery" && (
          <div className="card-surface max-w-3xl p-6">
            <h2 className="font-display text-2xl font-semibold text-teal-950">Getting your order from {vendor.name}</h2>
            <div className="mt-4 space-y-3">
              <Policy icon={<MapPin className="h-4 w-4" />} title="Market Day pickup — free" body={`Collect from the ${vendor.name} stall at Lugogo Grounds on Market Day. Show your QR code and 4-digit PIN at the stall. We hold your items until 6pm.`} />
              <Policy icon={<Truck className="h-4 w-4" />} title="Boda-boda dispatch" body={vendor.boda ? `Same-day delivery within ${vendor.city} for orders before 4pm. The rider calls on approach; you can follow every status in your order timeline.` : "This stall does not offer local boda dispatch. Choose nationwide shipping or Market Day pickup."} />
              <Policy icon={<Package className="h-4 w-4" />} title="Nationwide courier" body={vendor.shipsNationwide ? "Vetted courier partners deliver in 1–4 days depending on destination. Tracking codes are issued when the parcel is scanned." : "Nationwide shipping is not available from this stall yet."} />
              <Policy icon={<ShieldCheck className="h-4 w-4" />} title="What if something goes wrong?" body="Open a buyer protection claim from your order page. Escrow is frozen immediately and the resolution team responds within one business day." />
            </div>
            <div className="mt-5 rounded-xl bg-teal-100/60 p-4 text-[11px] leading-relaxed text-teal-900">
              <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
              All deliveries are covered by Quonnect Buyer Protection. Sellers are paid only after you confirm delivery (or 48 hours after a tracked delivery with no dispute).
            </div>
          </div>
        )}
      </div>

      <Modal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        title={`Message ${vendor.name}`}
        subtitle="Ask about stock, pickup, custom orders or delivery."
      >
        <form onSubmit={handleMessage} className="space-y-3">
          <Field label="Your message">
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={4}
              className={inputClass}
              placeholder={`Hi ${vendor.name.split(" ")[0]}, I have a question about an item…`}
              required
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" full>
            <MessageCircle className="h-4 w-4" /> Send to seller
          </Button>
        </form>
      </Modal>
    </div>
  );
}

function Policy({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="flex gap-3">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700">{icon}</span>
      <div>
        <p className="text-[11.5px] font-bold text-teal-950">{title}</p>
        <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">{body}</p>
      </div>
    </div>
  );
}
