"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  BadgeCheck,
  ChevronRight,
  Clock3,
  Copy,
  Gavel,
  HandCoins,
  Heart,
  MapPin,
  MessageCircle,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Truck,
  Wallet,
  Zap,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import type { Product } from "@/types/market";
import { ProductCard } from "@/components/market/ProductCard";
import { Countdown } from "@/components/market/Countdown";
import { ProductArt } from "@/components/market/ProductArt";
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

export function ProductPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const {
    getProduct,
    getVendor,
    allProducts,
    reviews,
    hydrated,
    watchlist,
    toggleWatch,
    recentlyViewed,
    recordProductView,
    addToCart,
    submitOffer,
    placeBid,
    currentBid,
    bidCount,
    sendMessage,
    following,
    toggleFollow,
    setCheckoutVendorIds,
  } = useMarket();

  const product = getProduct(params.id);
  const vendor = product ? getVendor(product.vendorId) : undefined;

  const [qty, setQty] = useState(1);
  const [size, setSize] = useState(product?.sizes?.[0]);
  const [color, setColor] = useState(product?.colors?.[0]?.n);
  const [gallery, setGallery] = useState(0);
  const [offerOpen, setOfferOpen] = useState(false);
  const [bidOpen, setBidOpen] = useState(false);
  const [messageOpen, setMessageOpen] = useState(false);
  const [offerAmount, setOfferAmount] = useState(
    product ? Math.round(product.priceNum * 0.85) : 0
  );
  const [offerNote, setOfferNote] = useState("");
  const [bidAmount, setBidAmount] = useState(
    product ? currentBid(product) + (product.auction?.minIncrement ?? 1000) : 0
  );
  const [messageText, setMessageText] = useState("");
  const [tab, setTab] = useState<"description" | "specs" | "delivery" | "reviews">("description");
  const [copied, setCopied] = useState(false);

  const vendorReviews = useMemo(
    () => (vendor ? reviews.filter((r) => r.vendorId === vendor.id) : []),
    [reviews, vendor]
  );
  const related = useMemo(
    () =>
      product
        ? allProducts
            .filter(
              (p) =>
                p.id !== product.id &&
                (p.vendorId === product.vendorId || p.category === product.category)
            )
            .slice(0, 10)
        : [],
    [allProducts, product]
  );

  const alsoViewed = useMemo(() => {
    if (!product) return [];
    const relatedIds = new Set(related.map((p) => p.id));
    return allProducts
      .filter((p) => p.id !== product.id && !relatedIds.has(p.id))
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 10);
  }, [allProducts, product, related]);

  const recentlyViewedProducts = useMemo(() => {
    if (!product) return [];
    return recentlyViewed
      .filter((id) => id !== product.id)
      .map((id) => allProducts.find((p) => p.id === id))
      .filter((p): p is Product => Boolean(p))
      .slice(0, 10);
  }, [allProducts, product, recentlyViewed]);

  useEffect(() => {
    if (hydrated && product) recordProductView(product.id);
  }, [hydrated, product, recordProductView]);

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-2">
          <div className="aspect-square animate-pulse rounded-3xl bg-sand-2" />
          <div className="space-y-3">
            <div className="h-6 w-1/3 animate-pulse rounded bg-sand-2" />
            <div className="h-10 w-3/4 animate-pulse rounded bg-sand-2" />
            <div className="h-24 animate-pulse rounded bg-sand-2" />
          </div>
        </div>
      </div>
    );
  }

  if (!product || !vendor) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="This listing has ended"
          body="The item may have been sold or removed by the seller. Explore other stalls from the market."
          action={<Button href="/search">Browse the market</Button>}
        />
      </div>
    );
  }

  const isAuction = Boolean(product.auction);
  const bid = currentBid(product);
  const watching = watchlist.includes(product.id);
  const isFollowing = following.includes(vendor.id);
  const galleryBgs = [product.bg, "#F2E8D8", "#E3EDE5", "#EEE2E6"];
  const paidDelivery = [product.delivery.boda, product.delivery.shipping].filter(
    (fee): fee is number => typeof fee === "number" && fee > 0
  );
  const minDelivery = paidDelivery.length ? Math.min(...paidDelivery) : 0;
  const compareAt = product.dealPercent
    ? Math.round(product.priceNum / (1 - product.dealPercent / 100) / 500) * 500
    : 0;

  function handleBuyNow() {
    addToCart(product!, { qty, size, color });
    setCheckoutVendorIds([product!.vendorId]);
    router.push("/checkout");
  }

  function handleOffer(e: React.FormEvent) {
    e.preventDefault();
    submitOffer(product!, offerAmount, offerNote);
    setOfferOpen(false);
    setOfferNote("");
  }

  function handleBid(e: React.FormEvent) {
    e.preventDefault();
    const ok = placeBid(product!, bidAmount);
    if (ok) setBidOpen(false);
  }

  function handleMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!messageText.trim()) return;
    sendMessage(vendor!.id, messageText.trim());
    setMessageText("");
    setMessageOpen(false);
  }

  function share() {
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(`https://quonnect.ug/product/${product!.id}`).catch(() => {});
    }
  }

  return (
    <div>
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <nav className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
          <Link href="/" className="hover:text-teal-900">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/search?category=${product.category}`} className="capitalize hover:text-teal-900">
            {product.category.replace("-", " ")}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/stall/${vendor.slug}`} className="hover:text-teal-900">{vendor.name}</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="line-clamp-1 font-semibold text-ink">{product.name}</span>
        </nav>
      </div>

      <div className="mx-auto max-w-7xl px-4 pb-10 sm:px-6">
        <div className="grid items-start gap-8 lg:grid-cols-[1.02fr_0.98fr]">
          {/* GALLERY */}
          <div className="lg:sticky lg:top-32">
            <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-3xl border border-line" style={{ backgroundColor: galleryBgs[gallery] }}>
              <div className="texture-dots absolute inset-0 opacity-30" />
              <div className="relative flex h-full w-full items-center justify-center overflow-hidden text-[90px] sm:text-[120px]">
                <ProductArt name={product.name} image={gallery === 0 ? product.image : undefined} />
              </div>
              <div className="absolute left-3 top-3 flex flex-col gap-1.5">
                {product.featured && <Badge tone="danger" className="border-transparent bg-promo text-white">Market Day deal</Badge>}
                {product.dealPercent && !product.featured && (
                  <span className="inline-flex items-center rounded-full bg-discount px-2.5 py-1 text-[10px] font-bold text-white">−{product.dealPercent}% off</span>
                )}
                {isAuction && <Badge tone="amber"><Gavel className="h-3 w-3" /> Live auction</Badge>}
                {product.stock <= 10 && <Badge tone="danger">Only {product.stock} left</Badge>}
              </div>
              <button
                onClick={() => toggleWatch(product.id)}
                className={cn(
                  "absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white/90 shadow-sm backdrop-blur transition hover:scale-105",
                  watching ? "text-danger" : "text-muted hover:text-danger"
                )}
                aria-label="Save to watchlist"
              >
                <Heart className={cn("h-5 w-5", watching && "fill-danger")} />
              </button>
              <div className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-bold text-teal-900 shadow-sm backdrop-blur">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-700" /> Escrow protected purchase
              </div>
            </div>
            <div className="mt-2.5 grid grid-cols-4 gap-2.5">
              {galleryBgs.map((bg, i) => (
                <button
                  key={i}
                  onClick={() => setGallery(i)}
                  className={cn(
                    "flex aspect-square items-center justify-center rounded-xl border-2 text-3xl transition",
                    gallery === i ? "border-teal-900" : "border-transparent hover:border-line"
                  )}
                  style={{ backgroundColor: bg }}
                  aria-label={`View image ${i + 1}`}
                >
                  <ProductArt name={product.name} image={i === 0 ? product.image : undefined} className="text-3xl" />
                </button>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between rounded-xl border border-line bg-[#FFFFFF] px-3.5 py-2.5 text-[11px]">
              <span className="flex items-center gap-1.5 font-semibold text-teal-900">
                <Truck className="h-3.5 w-3.5" /> Ships from {product.delivery.shipsFrom}
              </span>
              <span className="text-muted">{product.delivery.eta}</span>
            </div>
          </div>

          {/* BUY BOX */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="teal">{product.condition}</Badge>
              <Badge tone="neutral">{product.category.replace("-", " ")}</Badge>
              {product.acceptsOffers && <Badge tone="lime"><HandCoins className="h-3 w-3" /> Make an offer</Badge>}
              {isAuction && <Badge tone="amber"><Gavel className="h-3 w-3" /> Auction · {product.auction!.bids} bids</Badge>}
            </div>

            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Stars rating={product.rating} count={product.reviewCount} />
              <span className="text-xs text-muted">· {product.sold.toLocaleString()} sold</span>
              <button onClick={() => setTab("reviews")} className="text-xs font-semibold text-teal-700 hover:underline">
                See seller reviews
              </button>
            </div>

            <div className="mt-5 rounded-2xl border border-line bg-[#FFFFFF] p-4">
              {isAuction ? (
                <div>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Current highest bid</p>
                      <p className="font-display text-4xl font-semibold text-teal-950">{formatUGX(bid)}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        Starting bid {formatUGX(product.auction!.startBid)} · {bidCount(product)} bids
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber/10 px-3 py-2 text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-[#B42318]">Closes in</p>
                      <Countdown endsAt={product.auction!.endsAt} className="text-lg font-extrabold text-[#B42318]" />
                    </div>
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-muted">
                    Bid increment: {formatUGX(product.auction!.minIncrement)}. Your bid is held in escrow if you win — you pay only when the auction closes.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Buy It Now price</p>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <p className="font-display text-4xl font-extrabold text-navy">{formatUGX(product.priceNum)}</p>
                      {compareAt > product.priceNum && (
                        <p className="text-sm font-medium text-muted line-through">{formatUGX(compareAt)}</p>
                      )}
                      {product.dealPercent && (
                        <span className="rounded-full bg-discount px-2 py-0.5 text-[10px] font-bold text-white">−{product.dealPercent}%</span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {product.delivery.pickup
                        ? "Free Market Day pickup available · escrow included"
                        : `+ delivery from ${formatUGX(minDelivery)} · escrow included`}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge tone={product.stock > 10 ? "teal" : "danger"}>{product.stock} in stock</Badge>
                    <p className="mt-1 text-[10px] text-muted">{product.sold.toLocaleString()} buyers served</p>
                  </div>
                </div>
              )}

              {/* variants */}
              {product.sizes && (
                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Size / option: <span className="text-ink">{size}</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {product.sizes.map((s) => (
                      <button
                        key={s}
                        onClick={() => setSize(s)}
                        className={cn(
                          "rounded-lg border-[1.5px] px-3.5 py-2 text-xs font-bold transition",
                          size === s ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-ink hover:border-teal-500"
                        )}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {product.colors && (
                <div className="mt-3">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Colour: <span className="text-ink">{color}</span>
                  </p>
                  <div className="flex items-center gap-2">
                    {product.colors.map((c) => (
                      <button
                        key={c.n}
                        onClick={() => setColor(c.n)}
                        title={c.n}
                        style={{ backgroundColor: c.h }}
                        className={cn(
                          "h-8 w-8 rounded-full border-2 transition hover:scale-105",
                          color === c.n ? "border-white ring-2 ring-teal-900" : "border-line/70"
                        )}
                        aria-label={c.n}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* qty */}
              {!isAuction && (
                <div className="mt-4 flex items-center gap-3">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Quantity</p>
                  <div className="flex items-center rounded-lg border border-line bg-white">
                    <button onClick={() => setQty((q) => Math.max(1, q - 1))} className="px-2.5 py-2 text-muted hover:text-teal-900" aria-label="Decrease quantity">
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-xs font-bold">{qty}</span>
                    <button onClick={() => setQty((q) => Math.min(product.stock, q + 1))} className="px-2.5 py-2 text-muted hover:text-teal-900" aria-label="Increase quantity">
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="text-[10px] text-muted">Max {product.stock} per order</span>
                </div>
              )}

              {/* CTAs */}
              <div className="mt-4 space-y-2">
                {isAuction ? (
                  <Button variant="lime" size="lg" full onClick={() => setBidOpen(true)} className="font-extrabold">
                    <Gavel className="h-4 w-4" /> Place a bid · {formatUGX(bid + product.auction!.minIncrement)}
                  </Button>
                ) : (
                  <>
                    <Button variant="primary" size="lg" full onClick={handleBuyNow} className="font-extrabold">
                      <Zap className="h-4 w-4" /> Buy It Now · {formatUGX(product.priceNum * qty)}
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <Button
                        variant="outline"
                        size="lg"
                        onClick={() => addToCart(product, { qty, size, color })}
                      >
                        <ShoppingBag className="h-4 w-4" /> Add to cart
                      </Button>
                      <Button
                        variant={product.acceptsOffers ? "ghost" : "ghost"}
                        size="lg"
                        disabled={!product.acceptsOffers}
                        onClick={() => setOfferOpen(true)}
                        className="border border-line bg-white disabled:opacity-40"
                      >
                        <HandCoins className="h-4 w-4" /> Make an offer
                      </Button>
                    </div>
                  </>
                )}
                <div className="flex gap-2 pt-0.5">
                  <button
                    onClick={() => toggleWatch(product.id)}
                    className={cn(
                      "flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-[11px] font-bold transition hover:border-teal-500",
                      watching ? "bg-danger/5 text-danger" : "text-muted hover:text-teal-900"
                    )}
                  >
                    <Heart className={cn("h-3.5 w-3.5", watching && "fill-danger")} />
                    {watching ? "Watching" : "Add to watchlist"}
                  </button>
                  <button onClick={share} className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-line py-2 text-[11px] font-bold text-muted transition hover:border-teal-500 hover:text-teal-900">
                    {copied ? <Copy className="h-3.5 w-3.5 text-teal-700" /> : <Share2 className="h-3.5 w-3.5" />}
                    {copied ? "Link copied" : "Share listing"}
                  </button>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-1.5 border-t border-line/70 pt-3 text-center">
                {[
                  { icon: ShieldCheck, label: "Escrow held" },
                  { icon: RotateCcw, label: "14-day returns" },
                  { icon: Wallet, label: "MoMo or card" },
                ].map((item) => (
                  <div key={item.label} className="flex flex-col items-center gap-1 text-[9.5px] font-semibold text-muted">
                    <item.icon className="h-3.5 w-3.5 text-teal-700" />
                    {item.label}
                  </div>
                ))}
              </div>
            </div>

            {/* DELIVERY */}
            <div className="mt-3 rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <p className="mb-2.5 flex items-center gap-1.5 text-xs font-bold text-teal-950">
                <Truck className="h-3.5 w-3.5 text-teal-700" /> How you can receive this
              </p>
              <div className="space-y-1.5">
                {product.delivery.pickup && (
                  <DeliveryRow icon={<MapPin className="h-3.5 w-3.5" />} title="Market Day pickup" detail={`${vendor.city} · collect with QR + PIN`} fee="Free" />
                )}
                {typeof product.delivery.boda === "number" && product.delivery.boda > 0 && (
                  <DeliveryRow icon={<Truck className="h-3.5 w-3.5" />} title="Boda-boda dispatch" detail={`${vendor.city} · 60–90 minutes`} fee={formatUGX(product.delivery.boda)} />
                )}
                {typeof product.delivery.shipping === "number" && product.delivery.shipping > 0 && (
                  <DeliveryRow icon={<Package className="h-3.5 w-3.5" />} title="Nationwide courier" detail={product.delivery.eta} fee={formatUGX(product.delivery.shipping)} />
                )}
              </div>
            </div>

            {/* SELLER CARD */}
            <div className="mt-3 rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <div className="flex items-start gap-3">
                <Avatar initials={vendor.initials} bg={vendor.avatarBg} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link href={`/stall/${vendor.slug}`} className="font-display text-lg font-semibold text-teal-950 hover:underline">
                      {vendor.name}
                    </Link>
                    {vendor.verified && <BadgeCheck className="h-4 w-4 text-teal-500" />}
                  </div>
                  <p className="text-[11px] text-muted">@{vendor.slug} · {vendor.city} · joined {vendor.joined}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Stars rating={vendor.rating} count={vendor.reviewCount} size={11} />
                    <Badge tone="teal">Trust {vendor.trustScore}/100</Badge>
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
                    {[
                      { label: "Response", value: `${vendor.responseRate}%` },
                      { label: "Followers", value: vendor.followers.toLocaleString() },
                      { label: "Ships", value: vendor.shipsNationwide ? "Nationwide" : "Local" },
                    ].map((stat) => (
                      <div key={stat.label} className="rounded-lg bg-sand px-1.5 py-1.5">
                        <p className="text-[11px] font-bold text-teal-950">{stat.value}</p>
                        <p className="text-[8.5px] uppercase tracking-wide text-muted">{stat.label}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-1.5">
                <Button href={`/stall/${vendor.slug}`} variant="outline" size="sm" className="text-[10.5px]">
                  <Store className="h-3 w-3" /> Visit stall
                </Button>
                <Button
                  variant={isFollowing ? "ghost" : "ghost"}
                  size="sm"
                  onClick={() => toggleFollow(vendor.id)}
                  className={cn("border text-[10.5px]", isFollowing ? "border-teal-700 bg-teal-100 text-teal-900" : "border-line bg-white text-teal-900")}
                >
                  <Heart className={cn("h-3 w-3", isFollowing && "fill-teal-900")} /> {isFollowing ? "Following" : "Follow"}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setMessageOpen(true)} className="border border-line bg-white text-[10.5px] text-teal-900">
                  <MessageCircle className="h-3 w-3" /> Ask
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* TABS */}
        <div className="mt-10 rounded-2xl border border-line bg-[#FFFFFF]">
          <div className="no-scrollbar flex overflow-x-auto border-b border-line px-2">
            {[
              { id: "description", label: "Description" },
              { id: "specs", label: "Details" },
              { id: "delivery", label: "Delivery & returns" },
              { id: "reviews", label: `Seller reviews (${vendorReviews.length})` },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id as typeof tab)}
                className={cn(
                  "whitespace-nowrap border-b-2 px-3.5 py-3 text-xs font-bold transition",
                  tab === t.id ? "border-teal-900 text-teal-950" : "border-transparent text-muted hover:text-teal-900"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="p-5">
            {tab === "description" && (
              <div className="max-w-2xl">
                <p className="text-sm leading-relaxed text-ink">{product.desc}</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {[
                    "Every order is covered by Quonnect Buyer Protection.",
                    "Funds are released to the seller only after you confirm delivery.",
                    "Chat with the seller before or after ordering.",
                    "Report a problem within 14 days for a full review.",
                  ].map((line) => (
                    <p key={line} className="flex items-start gap-2 text-[11.5px] text-muted">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-700" /> {line}
                    </p>
                  ))}
                </div>
              </div>
            )}
            {tab === "specs" && (
              <div className="max-w-xl divide-y divide-line/70">
                {(product.specs ?? [
                  { label: "Condition", value: product.condition },
                  { label: "Category", value: product.category.replace("-", " ") },
                  { label: "Stock", value: `${product.stock} available` },
                  { label: "Stall", value: vendor.name },
                ]).map((spec) => (
                  <div key={spec.label} className="flex items-center justify-between py-2.5 text-xs">
                    <span className="font-semibold text-muted">{spec.label}</span>
                    <span className="font-bold capitalize text-ink">{spec.value}</span>
                  </div>
                ))}
              </div>
            )}
            {tab === "delivery" && (
              <div className="max-w-2xl space-y-3 text-xs leading-relaxed text-muted">
                <p>
                  <strong className="text-ink">Market Day pickup.</strong> Choose pickup at checkout and collect from{" "}
                  {vendor.name}&apos;s stall at Lugogo Grounds. You&apos;ll get a QR code and a 4-digit PIN; the seller scans it to release the order.
                </p>
                <p>
                  <strong className="text-ink">Boda dispatch.</strong> Same-day within {vendor.city} when ordered before 4pm. The rider calls before arrival and you can track each status in your order page.
                </p>
                <p>
                  <strong className="text-ink">Nationwide shipping.</strong> {product.delivery.eta}. We use vetted couriers and share a tracking code the moment your parcel is scanned.
                </p>
                <p>
                  <strong className="text-ink">Returns.</strong> 14 days from delivery for items not as described. Open a claim from your order and escrow stays frozen while we review.
                </p>
              </div>
            )}
            {tab === "reviews" && (
              <div>
                <div className="mb-4 flex flex-wrap items-center gap-4 rounded-xl bg-sand p-3">
                  <div>
                    <p className="font-display text-[32px] font-extrabold tracking-tight text-navy">{vendor.rating}</p>
                    <Stars rating={vendor.rating} size={12} />
                  </div>
                  <div className="h-10 w-px bg-line" />
                  <div className="text-[11px] text-muted">
                    <p><strong className="text-ink">{vendor.reviewCount.toLocaleString()}</strong> verified reviews</p>
                    <p>{vendor.responseRate}% response rate · {vendor.trustScore}/100 trust score</p>
                  </div>
                  <Badge tone="lime" className="ml-auto"><ShieldCheck className="h-3 w-3" /> Buyer protected</Badge>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {vendorReviews.map((review) => (
                    <div key={review.id} className="rounded-xl border border-line p-3.5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100 text-[9px] font-bold text-teal-900">
                            {review.author.slice(0, 2).toUpperCase()}
                          </span>
                          <div>
                            <p className="text-[11px] font-bold text-ink">{review.author}</p>
                            <p className="text-[9.5px] text-muted">{review.date} · verified purchase</p>
                          </div>
                        </div>
                        <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber">
                          <Star className="h-3 w-3 fill-amber" /> {review.rating}
                        </span>
                      </div>
                      <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{review.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RELATED */}
        <ProductShelf
          eyebrow="Keep exploring"
          title="Related products"
          products={related}
          action={
            <Link href={`/search?category=${product.category}`} className="text-xs font-bold text-teal-700 hover:underline">
              See all
            </Link>
          }
          className="mt-10"
        />

        {/* CUSTOMERS ALSO VIEWED */}
        <ProductShelf
          eyebrow="Buyers like you"
          title="Customers who viewed this also viewed"
          products={alsoViewed}
          action={
            <Link href="/search" className="text-xs font-bold text-teal-700 hover:underline">
              Browse the market
            </Link>
          }
          className="mt-10"
        />

        {/* RECENTLY VIEWED */}
        <ProductShelf
          eyebrow="Pick up where you left off"
          title="Recently viewed"
          products={recentlyViewedProducts}
          className="mt-10"
        />
      </div>

      {/* MOBILE STICKY BAR */}
      <div className="fixed inset-x-0 bottom-16 z-30 border-t border-line bg-[#FFFFFF]/95 p-3 backdrop-blur md:hidden">
        <div className="flex items-center gap-3">
          <div className="min-w-0">
            <p className="text-[9px] uppercase tracking-wide text-muted">{isAuction ? "Current bid" : "Buy It Now"}</p>
            <p className="text-base font-extrabold text-teal-950">{formatUGX(isAuction ? bid : product.priceNum)}</p>
          </div>
          {isAuction ? (
            <Button variant="lime" full onClick={() => setBidOpen(true)}>
              <Gavel className="h-4 w-4" /> Place bid
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={() => addToCart(product, { qty, size, color })}>
                <ShoppingBag className="h-4 w-4" />
              </Button>
              <Button variant="primary" full onClick={handleBuyNow}>
                Buy It Now
              </Button>
            </>
          )}
        </div>
      </div>

      {/* OFFER MODAL */}
      <Modal
        open={offerOpen}
        onClose={() => setOfferOpen(false)}
        title="Make an offer"
        subtitle={`${product.name} is listed at ${formatUGX(product.priceNum)}. The seller can accept, counter or decline.`}
      >
        <form onSubmit={handleOffer} className="space-y-3">
          <Field label="Your offer (UGX)" hint={`Buyers usually start 10–20% below the list price.`}>
            <input
              type="number"
              value={offerAmount}
              onChange={(e) => setOfferAmount(Number(e.target.value))}
              min={1000}
              max={product.priceNum}
              className={inputClass}
              required
            />
          </Field>
          <div className="flex gap-1.5">
            {[0.7, 0.8, 0.9].map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => setOfferAmount(Math.round(product.priceNum * pct))}
                className="flex-1 rounded-lg border border-line py-2 text-[10.5px] font-bold text-teal-900 hover:border-teal-500"
              >
                {formatUGX(Math.round(product.priceNum * pct))}
              </button>
            ))}
          </div>
          <Field label="Note to seller (optional)">
            <textarea
              value={offerNote}
              onChange={(e) => setOfferNote(e.target.value)}
              rows={2}
              placeholder="e.g. I can collect at Market Day pickup."
              className={inputClass}
            />
          </Field>
          <div className="rounded-xl bg-teal-100/60 p-3 text-[10.5px] leading-relaxed text-teal-900">
            <ShieldCheck className="mr-1 inline h-3.5 w-3.5" />
            If accepted, the agreed price is reserved for you and still covered by escrow.
          </div>
          <Button type="submit" variant="lime" size="lg" full>
            <HandCoins className="h-4 w-4" /> Send offer · {formatUGX(offerAmount)}
          </Button>
        </form>
      </Modal>

      {/* BID MODAL */}
      {isAuction && (
      <Modal
        open={bidOpen}
        onClose={() => setBidOpen(false)}
        title="Place a bid"
        subtitle={`Current bid ${formatUGX(bid)} · minimum next bid ${formatUGX(bid + product.auction!.minIncrement)}.`}
      >
        <form onSubmit={handleBid} className="space-y-3">
          <Field label="Your maximum bid (UGX)" hint="We only charge you if you win when the auction closes.">
            <input
              type="number"
              value={bidAmount}
              onChange={(e) => setBidAmount(Number(e.target.value))}
              min={bid + product.auction!.minIncrement}
              step={product.auction!.minIncrement}
              className={inputClass}
              required
            />
          </Field>
          <div className="flex gap-1.5">
            {[1, 2, 5].map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => setBidAmount(bid + product.auction!.minIncrement * mult)}
                className="flex-1 rounded-lg border border-line py-2 text-[10.5px] font-bold text-teal-900 hover:border-teal-500"
              >
                +{formatUGX(product.auction!.minIncrement * mult)}
              </button>
            ))}
          </div>
          <div className="rounded-xl bg-amber/10 p-3 text-[10.5px] leading-relaxed text-[#B42318]">
            <Clock3 className="mr-1 inline h-3.5 w-3.5" />
            Auction closes <Countdown endsAt={product.auction!.endsAt} className="font-bold" />. You&apos;ll be notified if another buyer outbids you.
          </div>
          <Button type="submit" variant="lime" size="lg" full>
            <Gavel className="h-4 w-4" /> Confirm bid · {formatUGX(bidAmount)}
          </Button>
        </form>
      </Modal>
      )}

      {/* MESSAGE MODAL */}
      <Modal
        open={messageOpen}
        onClose={() => setMessageOpen(false)}
        title={`Message ${vendor.name}`}
        subtitle="Ask about size, stock, pickup or a custom request. Sellers usually reply within a few hours."
      >
        <form onSubmit={handleMessage} className="space-y-3">
          <Field label="Your message">
            <textarea
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={4}
              placeholder={`Hi ${vendor.name.split(" ")[0]}, is this available for pickup at Market Day?`}
              className={inputClass}
              required
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" full>
            <MessageCircle className="h-4 w-4" /> Send message
          </Button>
        </form>
      </Modal>
    </div>
  );
}

function ProductShelf({
  eyebrow,
  title,
  products,
  action,
  className,
}: {
  eyebrow: string;
  title: string;
  products: Product[];
  action?: React.ReactNode;
  className?: string;
}) {
  if (products.length === 0) return null;

  return (
    <section className={className}>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">{eyebrow}</p>
          <h2 className="font-display text-2xl font-semibold text-teal-950">{title}</h2>
        </div>
        {action}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} compact />
        ))}
      </div>
    </section>
  );
}

function DeliveryRow({ icon, title, detail, fee }: { icon: React.ReactNode; title: string; detail: string; fee: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg bg-sand/70 px-3 py-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-teal-700">{icon}</span>
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-bold text-ink">{title}</p>
        <p className="text-[9.5px] text-muted">{detail}</p>
      </div>
      <span className="text-[11px] font-bold text-teal-900">{fee}</span>
    </div>
  );
}
