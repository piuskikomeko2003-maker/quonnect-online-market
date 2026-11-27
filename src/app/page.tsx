"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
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
import { ProductCard, ProductRow, ProductSkeleton } from "@/components/market/ProductCard";
import { VendorCard } from "@/components/market/VendorCard";
import { MarketDayCountdown, getNextMarketDay } from "@/components/market/MarketDayCountdown";
import { ProductArt } from "@/components/market/ProductArt";
import { CategoryStrip } from "@/components/market/CategoryStrip";
import { Stars } from "@/components/ui/primitives";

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
          className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cta-dark px-4 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover active:scale-[0.98]"
        >
          {linkLabel ?? "See all"}
          <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

const HERO_PHOTOS: Record<string, string> = {
  accessories: "/products/p25.jpg",
  fashion: "/products/p12.jpg",
  electronics: "/products/p18.jpg",
  "fresh-produce": "/products/p1.jpg",
  "foods-snacks": "/products/p9.jpg",
  "beauty-care": "/products/p3.jpg",
  "home-craft": "/products/p6.jpg",
  textiles: "/products/p7.jpg",
};

function heroPhoto(banner: { image?: string; cta?: { type: string; value: string } }) {
  if (banner.image?.startsWith("/products/")) return banner.image;
  const category = banner.cta?.type === "category" ? banner.cta.value : "";
  return HERO_PHOTOS[category] ?? "/products/p25.jpg";
}

function HeroSkeleton() {
  return (
    <section aria-label="Loading featured promotions" className="border-b border-line/70 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.65fr)_minmax(250px,0.85fr)]">
          <div className="skeleton h-[390px] rounded-3xl sm:h-[420px] lg:h-[432px]" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-2">
            <div className="skeleton h-[152px] rounded-2xl lg:h-auto" />
            <div className="skeleton h-[152px] rounded-2xl lg:h-auto" />
          </div>
        </div>
      </div>
    </section>
  );
}

function HeroPromoTile({
  eyebrow,
  title,
  copy,
  cta,
  href,
  image,
  theme,
}: {
  eyebrow: string;
  title: string;
  copy: string;
  cta: string;
  href: string;
  image: string;
  theme: "promo" | "fresh";
}) {
  const isPromo = theme === "promo";
  return (
    <Link
      href={href}
      className={`group relative flex min-h-[152px] flex-col justify-between overflow-hidden rounded-2xl p-4 transition duration-300 hover:-translate-y-0.5 hover:shadow-lift sm:p-5 lg:min-h-0 ${
        isPromo
          ? "bg-promo-soft text-promo"
          : "bg-[linear-gradient(135deg,#E7F6EC_0%,#F7FBF8_70%)] text-brand-dark"
      }`}
    >
      <Image
        src={image}
        alt=""
        width={320}
        height={320}
        className="pointer-events-none absolute -bottom-3 -right-4 h-[112px] w-[112px] rounded-full object-cover opacity-90 ring-8 ring-white/40 transition duration-500 group-hover:scale-105 sm:h-[128px] sm:w-[128px]"
        sizes="130px"
      />
      <span
        className={`pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full blur-2xl ${
          isPromo ? "bg-white/60" : "bg-white/70"
        }`}
      />
      <div className="relative max-w-[72%]">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] ${
            isPromo ? "bg-promo text-white" : "bg-white text-brand-dark"
          }`}
        >
          {eyebrow}
        </span>
        <p className="mt-2 font-display text-[17px] font-extrabold leading-[1.1] text-navy sm:text-[19px]">
          {title}
        </p>
        <p className="mt-1 hidden text-[10.5px] leading-snug text-navy/65 sm:block">{copy}</p>
      </div>
      <span className="relative mt-3 inline-flex w-fit items-center gap-1 rounded-full bg-cta-dark px-3 py-1.5 text-[10px] font-bold text-white shadow-sm transition group-hover:bg-cta-dark-hover">
        {cta} <ArrowRight className="h-3 w-3" />
      </span>
    </Link>
  );
}

function HeroCarousel() {
  const { content, loading } = useSiteContent();
  const banners = content.hero.banners.filter((banner) => banner.enabled !== false);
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

  if (loading) return <HeroSkeleton />;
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
    <section className="border-b border-line/70 bg-[linear-gradient(180deg,#FFFFFF_0%,#F4FAF9_100%)]">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <h1 className="sr-only">Quonnect Market — everyday finds from trusted Ugandan stalls.</h1>
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.65fr)_minmax(250px,0.85fr)]">
          <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Featured promotions"
            tabIndex={0}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            onTouchStart={pauseTemporarily}
            className="group relative overflow-hidden rounded-3xl bg-navy shadow-[0_24px_50px_-32px_rgba(15,118,110,0.65)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cta"
          >
            <div
              className="flex h-[390px] transition-transform duration-700 ease-out sm:h-[420px] lg:h-[432px]"
              style={{ transform: `translateX(-${current * 100}%)` }}
            >
              {banners.map((banner, i) => (
                <div
                  key={banner.id}
                  className="relative h-full w-full shrink-0"
                  aria-hidden={i !== current}
                  inert={i !== current}
                >
                  <Image
                    src={heroPhoto(banner)}
                    alt={banner.heading}
                    fill
                    priority={i === 0}
                    className="object-cover"
                    sizes="(max-width: 1024px) 100vw, 66vw"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(5,38,34,0.96)_0%,rgba(5,38,34,0.82)_38%,rgba(5,38,34,0.34)_67%,rgba(5,38,34,0.05)_100%)]" />
                  <div className="absolute inset-y-0 left-0 flex max-w-[88%] flex-col justify-center gap-2 px-5 sm:max-w-[64%] sm:px-8 lg:px-10">
                    <span className="inline-flex w-fit items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.16em] text-teal-100 backdrop-blur">
                      {banner.eyebrow ?? "Market Day"}
                    </span>
                    <p className="font-display text-[30px] font-extrabold leading-[1.02] text-white sm:text-[36px] lg:text-[44px]">
                      {banner.heading}
                    </p>
                    <p className="line-clamp-2 max-w-[34ch] text-[12px] leading-relaxed text-white/80 sm:text-[13px]">
                      {banner.subtitle}
                    </p>
                    <Link
                      href={resolveCta(banner.cta)}
                      className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-cta-dark px-4 py-2.5 text-[11.5px] font-bold text-white shadow-[0_10px_24px_-12px_rgba(194,65,12,0.9)] transition hover:bg-cta-dark-hover active:scale-[0.98]"
                    >
                      {banner.ctaText} <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            {total > 1 && (
              <>
                <div className="absolute bottom-3 right-3 flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => goTo(current - 1, true)}
                    aria-label="Previous promotion"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur transition hover:bg-white hover:text-navy"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => goTo(current + 1, true)}
                    aria-label="Next promotion"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 text-white backdrop-blur transition hover:bg-white hover:text-navy"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="absolute bottom-5 left-5 flex items-center gap-1.5 sm:left-8 lg:left-10">
                  {banners.map((banner, i) => (
                    <button
                      key={banner.id}
                      type="button"
                      onClick={() => goTo(i, true)}
                      aria-label={`Show slide ${i + 1}: ${banner.heading}`}
                      aria-current={i === current ? "true" : undefined}
                      className={`h-1.5 rounded-full transition-all duration-300 ${
                        i === current ? "w-6 bg-cta" : "w-1.5 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 lg:grid-cols-1 lg:grid-rows-2">
            <HeroPromoTile
              eyebrow="Limited time"
              title="Market Day Deals"
              copy="Up to 20% off verified stalls this week."
              cta="Shop deals"
              href="/search?deal=market-day"
              image="/products/p9.jpg"
              theme="promo"
            />
            <HeroPromoTile
              eyebrow="Budget finds"
              title="Under UGX 20,000"
              copy="Everyday essentials without the big spend."
              cta="Shop under 20K"
              href="/search?max=20000"
              image="/products/p2.jpg"
              theme="fresh"
            />
          </div>
        </div>
      </div>
    </section>
  );
}

function padTime(value: number) {
  return Math.max(0, value).toString().padStart(2, "0");
}

function FlashCountdown() {
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  const target = now === null ? 0 : getNextMarketDay(now).target;
  const diff = now === null ? 0 : Math.max(0, target - now);
  const hours = Math.floor(diff / 3_600_000);
  const minutes = Math.floor((diff % 3_600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);

  return (
    <span
      role="timer"
      aria-label="Time until the next Market Day opening"
      className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1.5 text-[10px] font-bold text-white backdrop-blur"
    >
      <span className="hidden text-[8.5px] font-semibold uppercase tracking-[0.12em] text-white/65 sm:inline">
        Ends in
      </span>
      <span className="tabular-nums tracking-[0.08em]">
        {now === null ? "--" : padTime(hours)} : {now === null ? "--" : padTime(minutes)} :{" "}
        {now === null ? "--" : padTime(seconds)}
      </span>
    </span>
  );
}

export default function HomePage() {
  const { allProducts, allVendors, user, following, getVendor, hydrated } = useMarket();
  const stallCount = Object.keys(allVendors).length;
  const flashRail = useRef<HTMLDivElement>(null);

  const flashSales = useMemo(
    () =>
      allProducts
        .filter((p) => p.dealPercent && !p.auction)
        .sort((a, b) => (b.dealPercent ?? 0) - (a.dealPercent ?? 0))
        .slice(0, 6),
    [allProducts]
  );
  const marketDayDeals = useMemo(
    () =>
      allProducts
        .filter((p) => !p.auction && (p.featured || p.dealPercent))
        .sort(
          (a, b) =>
            (b.dealPercent ?? 0) - (a.dealPercent ?? 0) || Number(b.featured) - Number(a.featured)
        )
        .slice(0, 6),
    [allProducts]
  );
  const dealsUnder20k = useMemo(
    () =>
      allProducts
        .filter((p) => !p.auction && p.priceNum <= 20000)
        .sort((a, b) => (b.dealPercent ?? 0) - (a.dealPercent ?? 0) || a.priceNum - b.priceNum)
        .slice(0, 6),
    [allProducts]
  );
  const trendingToday = useMemo(() => {
    const trending = allProducts
      .filter((p) => p.trending && !p.auction)
      .sort((a, b) => b.sold - a.sold);
    const source = trending.length >= 4 ? trending : [...allProducts].sort((a, b) => b.sold - a.sold);
    return source.slice(0, 6);
  }, [allProducts]);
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
    () => [...allProducts].sort((a, b) => b.sold - a.sold).slice(0, 6),
    [allProducts]
  );
  const newArrivals = useMemo(
    () =>
      [...allProducts]
        .sort((a, b) => Number(b.id.replace(/\D/g, "")) - Number(a.id.replace(/\D/g, "")))
        .slice(0, 6),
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
      {/* CATEGORY STRIP */}
      <CategoryStrip />

      {/* HERO — promotional banner carousel */}
      <HeroCarousel />

      {/* FLASH SALES — crimson container, rail with arrows + live stock strips */}
      <section id="flash-sales" className="mx-auto max-w-7xl scroll-mt-40 px-4 pt-5 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-sale p-4 shadow-[0_28px_60px_-36px_rgba(165,0,52,0.75)] sm:p-6">
          <div className="texture-dots pointer-events-none absolute inset-0 opacity-20" />
          <div className="pointer-events-none absolute -right-20 -top-20 h-52 w-52 rounded-full bg-white/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-52 rounded-full bg-cta/15 blur-3xl" />

          <div className="relative flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur">
                  <Zap className="h-4 w-4 fill-white" />
                </span>
                <h2 className="font-display text-[24px] font-extrabold leading-none text-white sm:text-[30px]">
                  Flash sales
                </h2>
                <FlashCountdown />
              </div>
              <p className="mt-2 max-w-md text-[11.5px] leading-relaxed text-white/70">
                Steep discounts from verified stalls — stock is live and drops fast.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    flashRail.current?.scrollBy({ left: -320, behavior: "smooth" })
                  }
                  aria-label="Scroll flash sales left"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white hover:text-sale"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => flashRail.current?.scrollBy({ left: 320, behavior: "smooth" })}
                  aria-label="Scroll flash sales right"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/10 text-white transition hover:bg-white hover:text-sale"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
              <Link
                href="/search?deal=flash"
                className="group inline-flex items-center gap-1.5 rounded-full bg-cta-dark px-3.5 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover"
              >
                See all <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          <div
            ref={flashRail}
            className="no-scrollbar relative -mx-4 mt-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
          >
            {!hydrated
              ? Array.from({ length: 4 }).map((_, index) => (
                  <div
                    key={index}
                    className="w-[62vw] shrink-0 overflow-hidden rounded-2xl bg-white/95 sm:w-[220px]"
                  >
                    <div className="skeleton aspect-square" />
                    <div className="space-y-2 p-3">
                      <div className="skeleton h-2 w-16 rounded-full" />
                      <div className="skeleton h-3 w-full rounded-full" />
                      <div className="skeleton h-8 w-full rounded-xl" />
                    </div>
                  </div>
                ))
              : flashSales.map((p) => (
                  <div key={p.id} className="w-[62vw] shrink-0 snap-start sm:w-[210px]">
                    <ProductCard product={p} compact showStock />
                  </div>
                ))}
          </div>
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

      {/* MARKET DAY DEALS — purple promo container */}
      <section id="market-day-deals" className="mx-auto max-w-7xl scroll-mt-40 px-4 pt-10 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl bg-promo-soft p-4 sm:p-7">
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-white/60 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-20 left-1/3 h-44 w-44 rounded-full bg-promo/10 blur-3xl" />
          <div className="relative">
            <SectionHead
              eyebrow="Up to 20% off"
              title="Market Day Deals"
              subtitle="Verified stalls dropping prices for Market Day — pay once, collect or get it delivered."
              href="/search?deal=market-day"
              linkLabel="See all deals"
            />
            {hydrated ? <ProductRow products={marketDayDeals} /> : <ProductSkeleton count={5} />}
          </div>
        </div>
      </section>

      {/* UNDER UGX 20,000 — light green budget container */}
      <section id="under-20k" className="mx-auto max-w-7xl scroll-mt-40 px-4 pt-10 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-discount/10 bg-discount-soft p-4 sm:p-7">
          <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-white/70 blur-2xl" />
          <div className="relative">
            <SectionHead
              eyebrow="Budget finds"
              title="Under UGX 20,000"
              subtitle="Everyday essentials, fresh food and small treats — without the big spend."
              href="/search?max=20000"
              linkLabel="Shop under 20K"
            />
            {hydrated ? <ProductRow products={dealsUnder20k} /> : <ProductSkeleton count={5} />}
          </div>
        </div>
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
            className="group relative overflow-hidden rounded-2xl border border-promo/15 bg-promo-soft p-6 transition hover:shadow-card sm:p-8"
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
        {hydrated ? <ProductRow products={bestSellers} /> : <ProductSkeleton count={5} />}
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
          {hydrated ? <ProductRow products={newArrivals} /> : <ProductSkeleton count={5} />}
        </div>
      </section>

      {/* TRENDING TODAY — teal-tinted rhythm break */}
      <section id="trending-today" className="mx-auto max-w-7xl scroll-mt-40 px-4 pt-12 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-brand/10 bg-brand-soft p-4 sm:p-7">
          <div className="pointer-events-none absolute -right-14 -top-14 h-48 w-48 rounded-full bg-white/60 blur-3xl" />
          <div className="relative">
            <SectionHead
              eyebrow="Moving fast"
              title="Trending today"
              subtitle="What shoppers are adding to their baskets right now."
              href="/search?sort=rating"
              linkLabel="See all trending"
            />
            {hydrated ? <ProductRow products={trendingToday} /> : <ProductSkeleton count={5} />}
          </div>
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
            <div className="flex max-w-md flex-col items-start gap-3 sm:flex-row sm:items-center">
              <p className="text-xs leading-relaxed text-muted">
                Sellers choose which formats they accept. You always see the final price before you pay.
              </p>
              <Link
                href="/search"
                className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cta-dark px-4 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover"
              >
                See all <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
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

      {/* LIVE AUCTIONS — crimson-tinted container with bid countdowns */}
      <section id="live-auctions" className="mx-auto max-w-7xl scroll-mt-40 px-4 pt-12 sm:px-6">
        <div className="overflow-hidden rounded-3xl border border-sale/10 bg-sale-soft p-4 sm:p-7">
          <div className="relative">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-sale">
                  <Gavel className="h-3 w-3" /> Bid before they close
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[26px] font-extrabold leading-tight text-navy sm:text-[32px]">
                    Live auctions
                  </h2>
                  <span className="inline-flex items-center rounded-full bg-sale px-2.5 py-1 text-[9px] font-bold uppercase tracking-wide text-white">
                    Live now
                  </span>
                </div>
                <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed text-muted">
                  One-of-a-kind pieces from independent makers. Bid once — we notify you if you&apos;re outbid.
                </p>
              </div>
              <Link
                href="/search?format=auction"
                className="group inline-flex shrink-0 items-center gap-1.5 rounded-full bg-cta-dark px-4 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover"
              >
                See all auctions <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
              </Link>
            </div>
            {hydrated ? <ProductRow products={auctions} /> : <ProductSkeleton count={5} />}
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
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-[11px] text-muted">
              <TrendingUp className="h-3.5 w-3.5 text-brand" />
              Updated from your views, wishlist and follows
            </div>
            <Link
              href="/search?sort=rating"
              className="group inline-flex items-center gap-1.5 rounded-full bg-cta-dark px-4 py-2 text-[11px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover"
            >
              See all <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
            </Link>
          </div>
        </div>
        {hydrated ? <ProductRow products={forYou} /> : <ProductSkeleton count={5} />}
      </section>

      {/* REVIEWS / TRUST */}
      <section className="mx-auto max-w-7xl px-4 pt-16 sm:px-6">
        <SectionHead
          eyebrow="Buyer protection"
          title="Trusted by shoppers and sellers"
          subtitle="Every order is escrow protected, every stall is verified, and every review is from a real buyer."
          href="/search?sort=rating"
          linkLabel="Shop top rated"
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
                <Link href="/sell" className="inline-flex items-center gap-1.5 rounded-full bg-cta-dark px-6 py-3 text-sm font-bold text-white shadow-[0_12px_28px_-14px_rgba(194,65,12,0.9)] transition hover:bg-cta-dark-hover">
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
