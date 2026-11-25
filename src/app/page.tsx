"use client";
/* eslint-disable @next/next/no-img-element */

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Gavel,
  HandCoins,
  Heart,
  ShieldCheck,
  Star,
  Store,
  Tag,
  TrendingUp,
  Truck,
  Undo2,
  Wallet,
  Zap,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { useSiteContent } from "@/components/providers/SiteContentProvider";
import { resolveCta } from "@/data/site-defaults";
import { ProductCard, ProductRow } from "@/components/market/ProductCard";
import { VendorCard } from "@/components/market/VendorCard";
import { Countdown } from "@/components/market/Countdown";
import { MarketDayCountdown } from "@/components/market/MarketDayCountdown";
import { ProductArt } from "@/components/market/ProductArt";
import { Badge, Stars } from "@/components/ui/primitives";
import { formatUGX } from "@/lib/cart";

function SectionHead({
  eyebrow,
  title,
  subtitle,
  href,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brand">{eyebrow}</p>
        )}
        <h2 className="font-display text-[26px] font-extrabold leading-tight text-navy sm:text-[32px]">
          {title}
        </h2>
        {subtitle && <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {href && (
        <Link
          href={href}
          className="group inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[11.5px] font-semibold text-navy transition hover:border-brand hover:text-brand-dark"
        >
          {linkLabel ?? "View all"}
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

function HeroCarousel() {
  const { content } = useSiteContent();
  const banners = content.hero.banners;
  const total = banners.length;
  const autoplayMs = content.hero.autoplayMs;
  const [slide, setSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [interacted, setInteracted] = useState(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const paused = hovered || interacted;
  const current = total > 0 ? slide % total : 0;

  useEffect(() => {
    if (paused || total <= 1) return;
    const timer = setInterval(() => {
      setSlide((value) => (value + 1) % total);
    }, autoplayMs);
    return () => clearInterval(timer);
  }, [paused, total, autoplayMs]);

  useEffect(
    () => () => {
      if (resumeTimer.current) clearTimeout(resumeTimer.current);
    },
    []
  );

  if (total === 0) return null;

  const pauseTemporarily = () => {
    setInteracted(true);
    if (resumeTimer.current) clearTimeout(resumeTimer.current);
    resumeTimer.current = setTimeout(() => setInteracted(false), 8000);
  };

  const goTo = (next: number, viaUser = false) => {
    setSlide(((next % total) + total) % total);
    if (viaUser) pauseTemporarily();
  };

  return (
    <section className="border-b border-line/70 bg-[linear-gradient(180deg,#F8FAFB_0%,#F1F6F7_100%)]">
      <div className="mx-auto max-w-7xl px-4 py-2.5 sm:px-6 lg:py-2">
        <h1 className="sr-only">Quonnect Market — Everyday finds, one trusted market.</h1>
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Promotions"
          tabIndex={0}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onFocus={() => setHovered(true)}
          onBlur={() => setHovered(false)}
          onTouchStart={pauseTemporarily}
          className="group relative overflow-hidden rounded-2xl border border-line bg-[linear-gradient(180deg,#B9E6E8_0%,#A9DEE1_100%)] shadow-[0_18px_44px_-32px_rgba(32,36,58,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <div
            className="flex h-[200px] transition-transform duration-700 ease-out sm:h-[240px] lg:h-[320px]"
            style={{ transform: `translateX(-${current * 100}%)` }}
          >
            {banners.map((banner, i) => (
              <div
                key={banner.id}
                className="relative h-full w-full shrink-0"
                aria-hidden={i !== current}
                inert={i !== current}
              >
                {banner.image ? (
                  <img
                    src={banner.image}
                    alt={banner.heading}
                    className="ml-auto h-full w-auto max-w-none object-contain"
                    style={{
                      maskImage: "linear-gradient(to right, transparent 0%, black 7%, black 100%)",
                      WebkitMaskImage: "linear-gradient(to right, transparent 0%, black 7%, black 100%)",
                    }}
                  />
                ) : (
                  <div className="absolute inset-y-0 right-0 w-2/3 bg-[radial-gradient(circle_at_70%_35%,rgba(255,255,255,0.55),transparent_60%)]" />
                )}
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(185,230,232,0.95)_0%,rgba(185,230,232,0.6)_36%,rgba(185,230,232,0)_60%)]" />
                <div className="absolute inset-y-0 left-0 flex max-w-[64%] flex-col justify-center gap-1.5 px-5 sm:max-w-[52%] sm:px-8 lg:px-10">
                  {banner.eyebrow && (
                    <span className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand-dark">
                      {banner.eyebrow}
                    </span>
                  )}
                  <p className="font-display text-[19px] font-extrabold leading-[1.1] text-navy sm:text-[25px] lg:text-[30px]">
                    {banner.heading}
                  </p>
                  {banner.subtitle && (
                    <p className="hidden max-w-[38ch] text-[11px] leading-relaxed text-navy/65 sm:block sm:text-[12px]">
                      {banner.subtitle}
                    </p>
                  )}
                  <Link
                    href={resolveCta(banner.cta)}
                    className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-navy px-3.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-brand-dark"
                  >
                    {banner.ctaText} <ArrowRight className="h-3 w-3" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {total > 1 && (
            <>
              <div className="absolute bottom-2.5 right-2.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => goTo(current - 1, true)}
                  aria-label="Previous banner"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/70 bg-white/85 text-navy shadow-sm backdrop-blur transition hover:bg-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goTo(current + 1, true)}
                  aria-label="Next banner"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-white/70 bg-white/85 text-navy shadow-sm backdrop-blur transition hover:bg-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="absolute bottom-3.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5">
                {banners.map((banner, i) => (
                  <button
                    key={banner.id}
                    type="button"
                    onClick={() => goTo(i, true)}
                    aria-label={`Show slide ${i + 1}: ${banner.heading}`}
                    aria-current={i === current ? "true" : undefined}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      i === current ? "w-5 bg-navy" : "w-1.5 bg-navy/30 hover:bg-navy/60"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

export default function HomePage() {
  const { allProducts, allVendors, user, following, getVendor, hydrated } = useMarket();
  const stallCount = Object.keys(allVendors).length;

  const flashSales = useMemo(
    () =>
      allProducts
        .filter((p) => p.dealPercent && !p.auction)
        .sort((a, b) => (b.dealPercent ?? 0) - (a.dealPercent ?? 0))
        .slice(0, 6),
    [allProducts]
  );
  const dealsUnder20k = useMemo(
    () =>
      allProducts
        .filter((p) => !p.auction && p.priceNum <= 20000)
        .sort((a, b) => (b.dealPercent ?? 0) - (a.dealPercent ?? 0) || a.priceNum - b.priceNum)
        .slice(0, 10),
    [allProducts]
  );
  const auctions = useMemo(
    () => allProducts.filter((p) => p.auction).sort((a, b) => (a.auction!.endsAt - b.auction!.endsAt)).slice(0, 3),
    [allProducts]
  );
  const trendingStalls = useMemo(
    () =>
      Object.values(allVendors)
        .sort((a, b) => b.followers - a.followers)
        .slice(0, 4),
    [allVendors]
  );
  const bestSellers = useMemo(
    () => [...allProducts].sort((a, b) => b.sold - a.sold).slice(0, 5),
    [allProducts]
  );
  const newArrivals = useMemo(
    () =>
      [...allProducts]
        .sort((a, b) => Number(b.id.replace(/\D/g, "")) - Number(a.id.replace(/\D/g, "")))
        .slice(0, 5),
    [allProducts]
  );
  const forYou = useMemo(() => {
    const followed = following.flatMap((id) => allProducts.filter((p) => p.vendorId === id));
    const rest = allProducts.filter((p) => p.trending && !followed.includes(p));
    return [...followed, ...rest].slice(0, 10);
  }, [allProducts, following]);

  const firstName = hydrated && user.name ? user.name.split(" ")[0] : "there";
  const followedVendor = following[0] ? getVendor(following[0]) : undefined;

  return (
    <div className="bg-white">
      {/* HERO — promotional banner carousel */}
      <HeroCarousel />

      {/* FLASH SALES — limited-time discounted picks under the hero */}
      <section className="mx-auto max-w-7xl px-4 pt-4 sm:px-6">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-promo">
              <Zap className="h-3 w-3" /> Limited time
            </p>
            <h2 className="font-display text-[22px] font-extrabold leading-tight text-navy sm:text-[26px]">
              Flash sales
            </h2>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Steep discounts from verified stalls — while stock lasts.
            </p>
          </div>
          <Link
            href="/search?deal=flash"
            className="group inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-[11.5px] font-semibold text-navy transition hover:border-brand hover:text-brand-dark"
          >
            View all flash sales
            <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </Link>
        </div>
        <div className="no-scrollbar -mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-6">
          {flashSales.map((p) => (
            <div key={p.id} className="w-[46vw] shrink-0 snap-start sm:w-auto">
              <ProductCard product={p} compact />
            </div>
          ))}
        </div>
      </section>

      {/* NEXT MARKET DAY COUNTDOWN */}
      <MarketDayCountdown />

      {/* TRUST STRIP */}
      <section className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-px overflow-hidden px-4 sm:grid-cols-4 sm:px-6">
          {[
            { icon: ShieldCheck, title: "Escrow protected", sub: "Funds held until delivery" },
            { icon: Truck, title: "Boda & nationwide", sub: "Same-day in Kampala" },
            { icon: Wallet, title: "MoMo & card", sub: "MTN, Airtel, Visa" },
            { icon: Undo2, title: "14-day returns", sub: "Buyer protection included" },
          ].map((item) => (
            <div key={item.title} className="flex items-center gap-3 py-5 pr-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-brand-dark">
                <item.icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11.5px] font-semibold text-navy">{item.title}</p>
                <p className="truncate text-[10px] text-muted">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* DEALS UNDER 20K */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <SectionHead
          eyebrow="Budget finds"
          title="Deals under 20K"
          subtitle="Quality picks for less than UGX 20,000 — from stalls you can trust."
          href="/search?max=20000"
          linkLabel="Shop under 20K"
        />
        <ProductRow products={dealsUnder20k} />
      </section>

      {/* PROMO BANNERS */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/search?category=fashion"
            className="group relative overflow-hidden rounded-2xl border border-brand/10 bg-brand-soft p-6 transition hover:shadow-card sm:p-8"
          >
            <span className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/40 blur-2xl" />
            <span className="relative inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-brand-dark">
              New season
            </span>
            <h3 className="relative mt-4 max-w-xs font-display text-[26px] font-extrabold leading-tight text-navy">
              Fresh styles from local makers.
            </h3>
            <p className="relative mt-2 max-w-sm text-xs leading-relaxed text-muted">
              Kitenge, leather and handcrafted accessories — made in Uganda, delivered nationwide.
            </p>
            <span className="relative mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-dark">
              Shop fashion <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
            </span>
          </Link>

          <Link
            href="/search?deal=market-day"
            className="group relative overflow-hidden rounded-2xl border border-[#F7D3D6] bg-promo-soft p-6 transition hover:shadow-card sm:p-8"
          >
            <span className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/50 blur-2xl" />
            <span className="relative inline-flex items-center gap-1 rounded-full bg-promo px-2.5 py-1 text-[10px] font-bold text-white">
              Limited time
            </span>
            <h3 className="relative mt-4 max-w-xs font-display text-[26px] font-extrabold leading-tight text-navy">
              Market Day deals up to 20% off.
            </h3>
            <p className="relative mt-2 max-w-sm text-xs leading-relaxed text-muted">
              Hand-picked offers from verified stalls. When they&apos;re gone, they&apos;re gone.
            </p>
            <span className="relative mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-promo">
              Shop the offers <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
            </span>
          </Link>

          <Link
            href="/search?q=honey"
            className="group relative overflow-hidden rounded-2xl border border-brand/10 bg-[linear-gradient(145deg,#E5F5F3_0%,#F7FBFA_65%)] p-6 transition hover:shadow-card sm:p-8"
          >
            <span className="pointer-events-none absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/40 blur-2xl" />
            <span className="relative inline-flex items-center gap-1 rounded-full bg-promo px-2.5 py-1 text-[10px] font-bold text-white">
              <Tag className="h-3 w-3" /> Deal of the day
            </span>
            <h3 className="relative mt-4 max-w-xs font-display text-[26px] font-extrabold leading-tight text-navy">
              10% off your first stall order.
            </h3>
            <p className="relative mt-2 max-w-sm text-xs leading-relaxed text-muted">
              Use code{" "}
              <span className="rounded-md border border-brand/15 bg-white px-1.5 py-0.5 font-mono text-[11px] font-bold text-brand-dark">
                WELCOME
              </span>{" "}
              at checkout on Mama Njeri Organics. Max UGX 5,000 off.
            </p>
            <span className="relative mt-2 flex items-center gap-1.5 text-[10.5px] text-muted">
              <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-md bg-[#F3E8D8] text-[10px]">
                <ProductArt name="Raw Forest Honey" image="/products/p15.jpg" />
              </span>
              Raw Forest Honey · 1L
              <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" /> 4.9
            </span>
            <span className="relative mt-5 inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-brand-dark">
              Shop the deal <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-1" />
            </span>
          </Link>
        </div>
      </section>

      {/* BEST SELLERS */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <SectionHead
          eyebrow="Loved by shoppers"
          title="Best sellers"
          subtitle="The pieces our community keeps coming back for."
          href="/search?sort=rating"
          linkLabel="Shop best sellers"
        />
        <ProductRow products={bestSellers} />
      </section>

      {/* NEW ARRIVALS */}
      <section className="mt-16 border-y border-line bg-surface/60">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <SectionHead
            eyebrow="Just landed"
            title="New arrivals"
            subtitle="Fresh listings from stalls across the country — be the first to shop them."
            href="/search?sort=newest"
            linkLabel="See what's new"
          />
          <ProductRow products={newArrivals} />
        </div>
      </section>

      {/* BUYING FORMATS */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="rounded-3xl border border-line bg-white p-6 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-brand">Three ways to buy</p>
              <h2 className="mt-1.5 font-display text-[26px] font-extrabold text-navy sm:text-[32px]">
                Buy it. Offer it. Bid it.
              </h2>
            </div>
            <p className="max-w-sm text-xs leading-relaxed text-muted">
              Sellers choose which formats they accept. You always see the final price before you pay.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {[
              {
                icon: Zap,
                title: "Buy It Now",
                body: "The price is the price. Add to cart, check out across multiple stalls in one payment, and we hold funds in escrow.",
                cta: "Shop fixed price",
                href: "/search?format=buy-now",
                accent: "bg-brand-soft text-brand-dark",
              },
              {
                icon: HandCoins,
                title: "Make an Offer",
                body: "Send a private price to the seller. They can accept, counter or decline. Accepted offers drop straight into your cart.",
                cta: "Find offers",
                href: "/search?format=offer",
                accent: "bg-surface text-navy",
              },
              {
                icon: Gavel,
                title: "Live auction",
                body: "Bid on one-of-a-kind craft and rare finds. Highest bid at close wins — we hold the winner's payment in escrow.",
                cta: "See live auctions",
                href: "/search?format=auction",
                accent: "bg-promo-soft text-promo",
              },
            ].map((item) => (
              <div key={item.title} className="flex flex-col rounded-2xl border border-line bg-white p-5 transition hover:border-brand/25 hover:shadow-soft">
                <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.accent}`}>
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-navy">{item.title}</h3>
                <p className="mt-1.5 flex-1 text-xs leading-relaxed text-muted">{item.body}</p>
                <Link href={item.href} className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand-dark hover:underline">
                  {item.cta} <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TRENDING STALLS */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <SectionHead
          eyebrow="Meet the makers"
          title="Trending stalls this week"
          subtitle="Real people, real workshops, real craft — across Uganda."
          href="/stalls"
          linkLabel={`All ${stallCount} stalls`}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {trendingStalls.map((vendor) => (
            <VendorCard
              key={vendor.id}
              vendor={vendor}
              productCount={allProducts.filter((p) => p.vendorId === vendor.id).length}
            />
          ))}
        </div>
      </section>

      {/* AUCTIONS */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-[#F7D3D6] bg-[linear-gradient(135deg,#FCEBEC_0%,#FFF7F7_60%,#FFFFFF_100%)] p-5 sm:p-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-promo/10 text-promo">
                  <Gavel className="h-4 w-4" />
                </span>
                <h2 className="font-display text-[26px] font-extrabold text-navy sm:text-[32px]">Auctions closing soon</h2>
                <Badge tone="danger" className="hidden sm:inline-flex">Live now</Badge>
              </div>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-muted">
                One-of-a-kind pieces from independent makers. Bid once — we auto-notify you if you&apos;re outbid.
              </p>
            </div>
            <Link href="/search?format=auction" className="inline-flex items-center gap-1 text-[11.5px] font-semibold text-promo hover:underline">
              All auctions <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {auctions.map((p) => (
              <Link
                key={p.id}
                href={`/product/${p.id}`}
                className="group flex gap-3 rounded-2xl border border-white bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-card"
              >
                <span className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl text-2xl" style={{ backgroundColor: p.bg }}>
                  <ProductArt name={p.name} image={p.image} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-brand-dark">
                    {allVendors[p.vendorId]?.name}
                  </p>
                  <p className="line-clamp-2 text-sm font-semibold leading-tight text-navy">{p.name}</p>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-base font-extrabold text-promo">{formatUGX(p.auction!.currentBid)}</span>
                    <span className="text-[10px] text-muted">{p.auction!.bids} bids</span>
                  </div>
                  <Countdown endsAt={p.auction!.endsAt} className="text-[10px] font-semibold text-muted" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* FOR YOU */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-brand">
              {followedVendor ? `Because you follow ${followedVendor.name}` : "Personalised for you"}
            </p>
            <h2 className="font-display text-[26px] font-extrabold text-navy sm:text-[32px]">
              Picked for you, {firstName}
            </h2>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <TrendingUp className="h-3.5 w-3.5 text-brand" />
            Updated from your views, wishlist and follows
          </div>
        </div>
        <ProductRow products={forYou} />
      </section>

      {/* REVIEWS / TRUST */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <SectionHead
          eyebrow="Buyer protection"
          title="Trusted by shoppers and sellers"
          subtitle="Every order is escrow protected, every stall is verified, and every review is from a real buyer."
        />
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { quote: "I ordered from three stalls in one checkout and everything arrived together. The escrow thing finally made me trust online shopping.", name: "Aisha K.", role: "Buyer · Ntinda", rating: 5 },
            { quote: "Setting up my stall took an afternoon. The seller hub tells me exactly what to pack and when the money lands.", name: "Nakato J.", role: "Vendor · Nakawa", rating: 5 },
            { quote: "Paid with MTN MoMo, picked up at Market Day with a QR code. No haggling, no waiting for a rider.", name: "Moses B.", role: "Buyer · Kololo", rating: 4.8 },
          ].map((review) => (
            <figure key={review.name} className="rounded-2xl border border-line bg-white p-5 transition hover:shadow-card">
              <Stars rating={review.rating} size={13} />
              <blockquote className="mt-3 text-[13px] leading-relaxed text-navy/80">“{review.quote}”</blockquote>
              <figcaption className="mt-4 flex items-center gap-2.5 border-t border-line pt-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand-dark">
                  {review.name.slice(0, 2).toUpperCase()}
                </span>
                <div>
                  <p className="text-[11.5px] font-semibold text-navy">{review.name}</p>
                  <p className="text-[10px] text-muted">{review.role}</p>
                </div>
                <BadgeCheck className="ml-auto h-4 w-4 text-brand" />
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* SELLER CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(135deg,#0F766E_0%,#0D9488_55%,#14B8A6_100%)] p-6 text-white sm:p-10">
          <div className="texture-dots absolute inset-0 opacity-20" />
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[10.5px] font-semibold text-white backdrop-blur">
                <Store className="h-3 w-3" /> For vendors
              </span>
              <h2 className="mt-4 max-w-xl font-display text-[30px] font-extrabold leading-tight text-white sm:text-[40px]">
                Turn your table into a stall that sells all week.
              </h2>
              <p className="mt-3 max-w-lg text-sm leading-relaxed text-white/75">
                Market Day is just the start. Keep your stall open online, accept Buy It Now,
                offers and auctions, and get paid to MTN, Airtel or your bank — with 8% flat commission.
              </p>
              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link href="/sell" className="inline-flex items-center gap-1.5 rounded-full bg-white px-6 py-3 text-sm font-semibold text-brand-dark transition hover:bg-teal-50">
                  Open your stall <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/sell#fees" className="inline-flex items-center gap-1.5 rounded-full border border-white/30 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
                  See fees & payouts
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { icon: BadgeCheck, label: "KYC in a day", sub: "NIN verified" },
                { icon: Tag, label: "List in minutes", sub: "Photos & variants" },
                { icon: Banknote, label: "Next-day payout", sub: "Mobile money" },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-white/10 p-3 backdrop-blur">
                  <item.icon className="h-4 w-4 text-teal-200" />
                  <p className="mt-2 text-[11px] font-semibold leading-tight">{item.label}</p>
                  <p className="mt-0.5 text-[9.5px] text-white/60">{item.sub}</p>
                </div>
              ))}
              <div className="col-span-3 flex items-center gap-3 rounded-2xl bg-white/10 p-3 backdrop-blur">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-xs font-bold text-brand-dark">{stallCount}</div>
                <div>
                  <p className="text-[11px] font-semibold text-white">stalls already selling</p>
                  <p className="text-[10px] text-white/60">Join Nakato Fresh, Ssemakula Coffee and {Math.max(0, stallCount - 2)} more</p>
                </div>
                <Heart className="ml-auto h-4 w-4 text-white/40" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* QUICK LINKS */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="grid gap-2.5 sm:grid-cols-3">
          {[
            { icon: ShieldCheck, title: "How escrow works", body: "Paid → held → delivered → released. Read the flow.", href: "/orders" },
            { icon: Truck, title: "Pickup, boda or shipping", body: "Choose per stall at checkout. Track every step.", href: "/search?category=fresh-produce" },
            { icon: Store, title: "Every stall, one directory", body: "Browse verified vendors by city and category.", href: "/stalls" },
          ].map((item) => (
            <Link key={item.title} href={item.href} className="group flex items-center gap-3 rounded-2xl border border-line bg-white p-4 transition hover:border-brand/30 hover:shadow-card">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand-dark">
                <item.icon className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-navy">{item.title}</p>
                <p className="text-[11px] text-muted">{item.body}</p>
              </div>
              <ChevronRight className="h-4 w-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
