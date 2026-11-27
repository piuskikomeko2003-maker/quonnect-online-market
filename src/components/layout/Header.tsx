"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import {
  Bell,
  ChevronDown,
  Heart,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  User,
  X,
} from "lucide-react";
import { CATEGORIES } from "@/lib/market-categories";
import { MegaMenuPanel, MobileMegaAccordion } from "@/components/layout/MegaMenu";
import { useSiteContent } from "@/components/providers/SiteContentProvider";
import { navItemHref } from "@/data/site-defaults";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { useAuthDialog } from "@/components/auth/AuthDialog";
import { cn } from "@/lib/utils";
import { formatUGX } from "@/lib/cart";
import { ProductArt } from "@/components/market/ProductArt";
import { PaymentBadges } from "@/components/ui/PaymentBadges";

function nextMarketDay(): Date {
  const now = new Date();
  const day = now.getDay();
  const diff = (6 - day + 7) % 7;
  const target = new Date(now);
  target.setDate(now.getDate() + (diff === 0 && now.getHours() >= 18 ? 7 : diff));
  target.setHours(8, 0, 0, 0);
  return target;
}

function useCountdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const timer = setInterval(tick, 60_000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);
  if (now === null) return "This Saturday · 8:00 AM";
  const target = nextMarketDay().getTime();
  const diff = Math.max(0, target - now);
  const days = Math.floor(diff / 86_400_000);
  const hours = Math.floor((diff % 86_400_000) / 3_600_000);
  const mins = Math.floor((diff % 3_600_000) / 60_000);
  if (days > 0) return `Opens in ${days}d ${hours}h`;
  return `Opens in ${hours}h ${mins}m`;
}

function HeaderSearch({ mobile = false }: { mobile?: boolean }) {
  const router = useRouter();
  const { allProducts, allVendors } = useMarket();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState("all");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return { products: [], vendors: [] };
    return {
      products: allProducts
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.category.includes(q) ||
            allVendors[p.vendorId]?.name.toLowerCase().includes(q)
        )
        .slice(0, 6),
      vendors: Object.values(allVendors)
        .filter(
          (v) =>
            v.name.toLowerCase().includes(q) ||
            v.city.toLowerCase().includes(q) ||
            v.tagline.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [query, allProducts, allVendors]);

  const activeCat = CATEGORIES.find((c) => c.id === category);

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const q = query.trim();
    setOpen(false);
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category !== "all") params.set("category", category);
    router.push(`/search${params.toString() ? `?${params.toString()}` : ""}`);
  }

  return (
    <form onSubmit={submit} className="relative w-full">
      <div
        className={cn(
          "flex items-stretch overflow-hidden rounded-full border border-white/30 bg-white transition focus-within:border-white/70 focus-within:ring-4 focus-within:ring-white/20",
          mobile ? "h-11" : "h-11"
        )}
      >
        <div className="hidden items-center border-r border-line/80 pl-4 sm:flex">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="max-w-[118px] cursor-pointer bg-transparent pr-1 text-xs font-semibold text-navy outline-none"
            aria-label="Search category"
          >
            <option value="all">All categories</option>
            {CATEGORIES.filter((c) => c.id !== "all").map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown className="mr-2 h-3.5 w-3.5 text-muted" />
        </div>
        <div className="flex flex-1 items-center gap-2 px-3.5">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <input
            value={query}
            onFocus={() => setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 160)}
            onChange={(e) => {
              setQuery(e.target.value);
              setOpen(true);
            }}
            placeholder={mobile ? "Search products and stalls" : "Search products, brands and stalls…"}
            className="w-full bg-transparent text-sm text-ink outline-none placeholder:text-muted/70"
            aria-label="Search products and stalls"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-full p-0.5 text-muted hover:text-ink"
              aria-label="Clear search"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <button
          type="submit"
          className="m-1 hidden items-center gap-1.5 rounded-full bg-cta-dark px-5 text-xs font-semibold text-white shadow-sm transition hover:bg-cta-dark-hover sm:flex"
        >
          <Search className="h-3.5 w-3.5" /> Search
        </button>
        <button
          type="submit"
          className="m-1 flex items-center rounded-full bg-cta-dark px-4 text-white shadow-sm transition hover:bg-cta-dark-hover sm:hidden"
          aria-label="Search"
        >
          <Search className="h-4 w-4" />
        </button>
      </div>

      {open && query.trim() && (
        <div className="absolute left-0 right-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
          {results.products.length === 0 && results.vendors.length === 0 ? (
            <div className="px-4 py-5 text-sm text-muted">
              No matches for “{query}”. Try “matooke”, “coffee” or “basket”.
            </div>
          ) : (
            <div className="max-h-[70vh] overflow-y-auto py-2">
              {results.products.length > 0 && (
                <div>
                  <p className="px-4 pb-1 pt-1 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Products
                  </p>
                  {results.products.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setOpen(false);
                        router.push(`/product/${p.id}`);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2 text-left transition hover:bg-surface"
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg text-lg"
                        style={{ backgroundColor: p.bg }}
                      >
                        <ProductArt name={p.name} image={p.image} className="text-sm" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{p.name}</span>
                        <span className="block text-[11px] text-muted">
                          {allVendors[p.vendorId]?.name} · {formatUGX(p.priceNum)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              {results.vendors.length > 0 && (
                <div className="border-t border-line/70">
                  <p className="px-4 pb-1 pt-2 text-[10px] font-bold uppercase tracking-wider text-muted">
                    Stalls
                  </p>
                  {results.vendors.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setOpen(false);
                        router.push(`/stall/${v.slug}`);
                      }}
                      className="flex w-full items-center gap-3 px-4 py-2 text-left transition hover:bg-surface"
                    >
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[10px] font-bold text-white"
                        style={{ backgroundColor: v.avatarBg }}
                      >
                        {v.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">{v.name}</span>
                        <span className="flex items-center gap-1 text-[11px] text-muted">
                          {v.city} ·
                          <Star className="h-2.5 w-2.5 fill-amber-500 text-amber-500" />
                          {v.rating} · {v.followers.toLocaleString()} followers
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setOpen(false);
                  submit();
                }}
                className="mt-1 flex w-full items-center gap-2 border-t border-line/70 px-4 py-3 text-xs font-bold text-brand-dark transition hover:bg-brand-soft/60"
              >
                <Search className="h-3.5 w-3.5" /> See all results for “{query}”
                {activeCat && activeCat.id !== "all" ? ` in ${activeCat.name}` : ""}
              </button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}

function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex shrink-0 items-center gap-2.5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[15px] font-extrabold text-brand-dark shadow-[0_6px_18px_-6px_rgba(0,0,0,0.35)]">
        Q
      </span>
      <span className={cn("flex-col leading-none", compact ? "hidden sm:flex" : "hidden sm:flex")}>
        <span className="font-display text-[20px] font-extrabold tracking-tight text-white">
          Quonnect
        </span>
        <span className="mt-1 text-[9px] font-bold uppercase tracking-[0.22em] text-teal-100">
          Online Market
        </span>
      </span>
    </Link>
  );
}

export function Header() {
  const {
    totalCartQty,
    watchlist,
    hydrated,
    user,
    notifications,
    signOut,
    allVendors,
  } = useMarket();
  const pathname = usePathname();
  const { openAuth } = useAuthDialog();
  const { content } = useSiteContent();
  const navItems = content.navigation.filter((item) => item.enabled);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<string | null>(null);
  const [activeMega, setActiveMega] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const countdown = useCountdown();
  const unread = notifications.filter((n) => !n.read).length;
  const vendor = user.vendorId ? allVendors[user.vendorId] : undefined;
  const accountRef = useRef<HTMLDivElement>(null);
  const megaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    function handle(e: MouseEvent) {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
      }
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (megaRef.current && !megaRef.current.contains(e.target as Node)) {
        setActiveMega(null);
      }
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setActiveMega(null);
    }
    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMobileOpen(false);
      setAccountOpen(false);
      setActiveMega(null);
      setMobileExpanded(null);
    }, 0);
    return () => clearTimeout(timer);
  }, [pathname]);

  // The unified auth page owns the full viewport on these routes.
  if (
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register") ||
    pathname?.startsWith("/signup")
  ) {
    return null;
  }

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/vendor") || pathname?.startsWith("/sell/onboarding")) {
    return (
      <header className="sticky top-0 z-40 border-b border-white/10 bg-navy text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-sm font-extrabold text-white">Q</span>
            <span className="font-display text-lg font-bold">Quonnect</span>
            <span className="ml-1 rounded-full border border-white/15 bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white/80">
              {pathname.startsWith("/admin") ? "Admin" : pathname.startsWith("/vendor") ? "Seller hub" : "Onboarding"}
            </span>
          </Link>
          <div className="flex items-center gap-3 text-xs">
            <Link href="/" className="hidden text-white/70 hover:text-white sm:block">← Back to marketplace</Link>
            <Link href="/cart" className="relative rounded-full bg-white/10 p-2 hover:bg-white/20">
              <ShoppingBag className="h-4 w-4" />
              {hydrated && totalCartQty > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
                  {totalCartQty}
                </span>
              )}
            </Link>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="sticky top-0 z-40">
      {/* Announcement bar */}
      <div className="bg-navy text-white/70">
        <div className="mx-auto flex h-9 max-w-7xl items-center justify-between px-4 text-[11px] sm:px-6">
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1.5 font-medium text-white sm:flex">
              <MapPin className="h-3 w-3" /> Lugogo Grounds, Kampala
            </span>
            <span className="hidden md:inline">{countdown}</span>
          </div>
          <div className="flex items-center gap-3">
            <PaymentBadges showLabel={false} className="hidden lg:flex" />
            <Link href="/orders" className="hidden transition hover:text-white sm:inline">Track order</Link>
            <Link href="/account?tab=claims" className="hidden transition hover:text-white md:inline">Buyer protection</Link>
            <span className="hidden h-3 w-px bg-white/20 sm:block" />
            <Link
              href="/sell"
              className="flex items-center gap-1 rounded-full bg-cta-dark px-2.5 py-1 font-semibold text-white shadow-sm transition hover:bg-cta-dark-hover"
            >
              <Store className="h-3 w-3" /> Sell on Quonnect
            </Link>
          </div>
        </div>
      </div>

      {/* Main bar */}
      <div
        className={cn(
          "border-b border-brand-dark bg-brand-dark transition-shadow",
          scrolled && "shadow-[0_10px_30px_-18px_rgba(0,0,0,0.45)]"
        )}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex h-[72px] items-center gap-3 sm:gap-6">
            <BrandMark />

            <div className="hidden min-w-0 flex-1 md:block">
              <HeaderSearch />
            </div>

            <div className="ml-auto flex items-center gap-0.5 sm:gap-1.5">
              <Link
                href="/account?tab=watchlist"
                className="relative hidden flex-col items-center rounded-xl px-2.5 py-1.5 text-[10px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white sm:flex"
              >
                <Heart className="h-[19px] w-[19px]" />
                <span>Wishlist</span>
                {hydrated && watchlist.length > 0 && (
                  <span className="absolute right-1 top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-sale px-0.5 text-[8px] font-bold text-white">
                    {watchlist.length}
                  </span>
                )}
              </Link>
              <Link
                href="/account?tab=notifications"
                className="relative hidden flex-col items-center rounded-xl px-2.5 py-1.5 text-[10px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white sm:flex"
              >
                <Bell className="h-[19px] w-[19px]" />
                <span>Alerts</span>
                {hydrated && unread > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-sale ring-2 ring-brand-dark" />
                )}
              </Link>
              <Link
                href="/cart"
                className="relative flex flex-col items-center rounded-xl px-2.5 py-1.5 text-[10px] font-medium text-white/80 transition hover:bg-white/10 hover:text-white"
              >
                <ShoppingBag className="h-[19px] w-[19px]" />
                <span>Cart</span>
                {hydrated && totalCartQty > 0 && (
                  <span className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[9px] font-bold text-brand-dark">
                    {totalCartQty}
                  </span>
                )}
              </Link>

              <div className="relative ml-1" ref={accountRef}>
                <button
                  onClick={() =>
                    user.role === "guest" ? openAuth({ next: pathname || "/" }) : setAccountOpen((v) => !v)
                  }
                  aria-label={user.role === "guest" ? "Sign in or create an account" : "Open your account menu"}
                  className="flex items-center gap-2 rounded-full border border-white/40 bg-white py-1 pl-1 pr-2.5 transition hover:border-white hover:shadow-sm"
                >
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-soft text-[10px] font-bold text-brand-dark">
                    {user.role === "guest" ? <User className="h-3.5 w-3.5" /> : user.name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="hidden text-left lg:block">
                    <span className="block max-w-[90px] truncate text-[11px] font-semibold leading-tight text-ink">
                      {user.role === "guest" ? "Sign in" : user.name.split(" ")[0]}
                    </span>
                    <span className="block text-[9px] uppercase tracking-wide text-muted">
                      {user.role === "guest" ? "Your account" : user.role}
                    </span>
                  </span>
                  <ChevronDown className="h-3 w-3 text-muted" />
                </button>

                {accountOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
                    {user.role === "guest" ? (
                      <div className="p-4">
                        <p className="text-sm font-semibold text-ink">Welcome to Quonnect</p>
                        <p className="mt-1 text-xs leading-relaxed text-muted">
                          Sign in to track orders, save stalls and check out faster.
                        </p>
                        <button
                          onClick={() => {
                            setAccountOpen(false);
                            openAuth({ next: pathname || "/" });
                          }}
                          className="mt-3 flex w-full items-center justify-center rounded-xl bg-brand py-2.5 text-xs font-semibold text-white hover:bg-brand-dark"
                        >
                          Sign in or create account
                        </button>
                      </div>
                    ) : (
                      <div className="p-3">
                        <div className="mb-2 rounded-xl bg-brand-soft px-3 py-2.5">
                          <p className="truncate text-sm font-bold text-navy">{user.name}</p>
                          <p className="text-[11px] text-muted">{user.phone}</p>
                        </div>
                        <div className="space-y-0.5">
                          <Link href="/account" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-surface">
                            <User className="h-4 w-4 text-brand" /> Buyer account
                          </Link>
                          <Link href="/orders" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-surface">
                            <Package className="h-4 w-4 text-brand" /> Orders & escrow
                          </Link>
                          <Link href="/account?tab=watchlist" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-surface">
                            <Heart className="h-4 w-4 text-brand" /> Wishlist
                          </Link>
                          <Link href="/vendor" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-surface">
                            <LayoutDashboard className="h-4 w-4 text-brand" /> {vendor ? `${vendor.name} hub` : "Seller hub"}
                          </Link>
                          <Link href="/admin" className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-ink hover:bg-surface">
                            <ShieldCheck className="h-4 w-4 text-brand" /> Super admin
                          </Link>
                          <button
                            onClick={() => {
                              void signOut();
                              setAccountOpen(false);
                            }}
                            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-semibold text-sale hover:bg-sale-soft"
                          >
                            <LogOut className="h-4 w-4" /> Sign out
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                onClick={() => setMobileOpen((v) => !v)}
                className="rounded-lg p-2 text-white transition hover:bg-white/10 md:hidden"
                aria-label="Menu"
              >
                {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <div className="pb-3 md:hidden">
            <HeaderSearch mobile />
          </div>

          <div ref={megaRef} className="relative hidden border-t border-white/15 md:block">
            <nav className="no-scrollbar flex items-center gap-1 overflow-x-auto py-1">
              <Link
                href="/search"
                className="mr-1 flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-2 text-[12px] font-semibold text-white transition hover:bg-white/10"
              >
                <span className="flex h-4 w-4 flex-col items-center justify-center gap-[2px]">
                  <span className="h-[1.5px] w-3.5 rounded bg-current" />
                  <span className="h-[1.5px] w-3.5 rounded bg-current" />
                  <span className="h-[1.5px] w-3.5 rounded bg-current" />
                </span>
                All categories
              </Link>
              {navItems.map((item) => {
                const megaKey = item.kind === "category" && item.categoryId && content.megaMenus[item.categoryId]?.enabled
                  ? item.categoryId
                  : null;
                if (megaKey) {
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveMega((current) => (current === megaKey ? null : megaKey))}
                      aria-haspopup="true"
                      aria-expanded={activeMega === megaKey}
                      className={cn(
                        "flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2.5 py-2 text-[12px] font-medium transition hover:bg-white/10 hover:text-white",
                        activeMega === megaKey ? "bg-white/15 text-white" : "text-white/80"
                      )}
                    >
                      {item.label}
                      <ChevronDown
                        className={cn(
                          "h-3 w-3 transition-transform duration-200",
                          activeMega === megaKey && "rotate-180"
                        )}
                      />
                    </button>
                  );
                }
                return (
                  <Link
                    key={item.id}
                    href={navItemHref(item)}
                    onClick={() => setActiveMega(null)}
                    className={cn(
                      "whitespace-nowrap rounded-lg px-2.5 py-2 text-[12px] font-medium transition hover:bg-white/10",
                      item.accent ? "font-bold text-white" : "text-white/80 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <span className="ml-auto flex shrink-0 items-center gap-1.5 whitespace-nowrap pl-3 text-[11px] font-medium text-white/85">
                <ShieldCheck className="h-3.5 w-3.5" /> Escrow protected
              </span>
            </nav>

            <MegaMenuPanel active={activeMega} onClose={() => setActiveMega(null)} />
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="max-h-[calc(100vh-9rem)] overflow-y-auto border-b border-line bg-white px-4 py-3 shadow-lg md:hidden">
          <div className="space-y-0.5">
            {navItems.map((item) => {
              const megaKey = item.kind === "category" && item.categoryId && content.megaMenus[item.categoryId]?.enabled
                ? item.categoryId
                : null;
              if (megaKey) {
                return (
                  <MobileMegaAccordion
                    key={item.id}
                    megaKey={megaKey}
                    label={item.label}
                    open={mobileExpanded === megaKey}
                    onToggle={() =>
                      setMobileExpanded((current) => (current === megaKey ? null : megaKey))
                    }
                    onNavigate={() => {
                      setMobileOpen(false);
                      setMobileExpanded(null);
                    }}
                  />
                );
              }
              return (
                <Link
                  key={item.id}
                  href={navItemHref(item)}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "block rounded-lg px-3 py-2 text-xs font-semibold transition hover:bg-surface",
                    item.accent ? "text-sale" : "text-ink"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-2 flex gap-2 border-t border-line pt-2">
            <Link href="/sell" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-cta-dark py-2.5 text-xs font-semibold text-white transition hover:bg-cta-dark-hover">
              <Sparkles className="h-3.5 w-3.5" /> Open your stall
            </Link>
            <Link href="/account" className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-line py-2.5 text-xs font-semibold text-navy">
              <MapPin className="h-3.5 w-3.5" /> My account
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
