"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Sparkles } from "lucide-react";
import { CategoryGlyph } from "@/components/market/CategoryGlyph";
import { ProductArt } from "@/components/market/ProductArt";
import { useSiteContent } from "@/components/providers/SiteContentProvider";
import { categoryName, resolveCta, subcategoryHref } from "@/data/site-defaults";
import { cn } from "@/lib/utils";
import type { MegaMenuConfig, SubcategoryLink } from "@/types/content";

function MegaLinkList({
  items,
  megaCategoryId,
  onNavigate,
}: {
  items: SubcategoryLink[];
  megaCategoryId: string;
  onNavigate: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map((link) => (
        <li key={link.id}>
          <Link
            href={subcategoryHref(megaCategoryId, link)}
            onClick={onNavigate}
            className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-ink/80 transition hover:bg-surface hover:text-brand-dark"
          >
            <span>{link.label}</span>
            <ChevronRight className="h-3.5 w-3.5 -translate-x-1 text-muted/50 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function MegaMenuPanel({
  active,
  onClose,
  className,
}: {
  active: string | null;
  onClose: () => void;
  className?: string;
}) {
  const { content } = useSiteContent();
  const open = active !== null;
  const [lastActive, setLastActive] = useState<string | null>(active);

  useEffect(() => {
    const timer = setTimeout(() => setLastActive(active), active ? 0 : 220);
    return () => clearTimeout(timer);
  }, [active]);

  const shown = active ?? lastActive;
  const config: MegaMenuConfig | null = shown ? content.megaMenus[shown] ?? null : null;
  const visible = config?.enabled !== false;
  const categoryHref = shown ? `/search?category=${encodeURIComponent(shown)}` : "/search";

  return (
    <div
      inert={!open}
      className={cn(
        "absolute inset-x-0 top-[calc(100%+2px)] z-50 origin-top transition-all duration-200 ease-out",
        open
          ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
          : "pointer-events-none -translate-y-1.5 scale-[0.995] opacity-0",
        className
      )}
      aria-hidden={!open}
    >
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
        {config && shown && visible && (
          <div key={shown} className="max-h-[calc(100vh-9rem)] animate-slide-up overflow-y-auto">
            <div className="flex items-center justify-between gap-4 border-b border-line/80 bg-white px-5 py-3 sm:px-6">
              <Link
                href={categoryHref}
                onClick={onClose}
                className="group flex items-center gap-2.5 rounded-lg transition hover:opacity-80"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-soft text-brand-dark">
                  <CategoryGlyph id={shown} className="h-4 w-4" />
                </span>
                <div className="leading-tight">
                  <p className="font-display text-sm font-extrabold text-navy group-hover:text-brand-dark">Shop {categoryName(shown)}</p>
                  <p className="text-[11px] text-muted">Explore this category</p>
                </div>
              </Link>
              <Link
                href={categoryHref}
                onClick={onClose}
                className="flex shrink-0 items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-[11px] font-bold text-navy transition hover:border-brand/40 hover:bg-brand-soft/60 hover:text-brand-dark"
              >
                View all <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            <div className="grid gap-x-6 gap-y-5 px-5 py-5 sm:px-6 lg:grid-cols-[1fr_1fr_1.35fr] lg:gap-x-8">
              {config.popular.length > 0 && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    <Sparkles className="h-3 w-3 text-brand" /> Popular subcategories
                  </p>
                  <MegaLinkList items={config.popular} megaCategoryId={shown} onNavigate={onClose} />
                </div>
              )}

              {config.more.length > 0 && (
                <div className="border-t border-line/70 pt-4 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                  <p className="mb-2 px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                    More categories
                  </p>
                  <MegaLinkList items={config.more} megaCategoryId={shown} onNavigate={onClose} />
                </div>
              )}

              <Link
                href={resolveCta(config.cta)}
                onClick={onClose}
                className="group relative col-span-full flex min-h-[190px] overflow-hidden rounded-xl bg-navy text-white lg:col-span-1 lg:min-h-[240px]"
              >
                <ProductArt
                  name={config.heading}
                  image={config.image}
                  className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.04]"
                />
                <span className="absolute inset-0 bg-gradient-to-t from-navy/95 via-navy/55 to-navy/10" />
                <span className="relative z-10 mt-auto flex w-full flex-col gap-1.5 p-5">
                  {config.eyebrow && (
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-200">
                      {config.eyebrow}
                    </span>
                  )}
                  <span className="font-display text-xl font-extrabold leading-tight text-white">
                    {config.heading}
                  </span>
                  <span className="line-clamp-2 max-w-[36ch] text-[11.5px] leading-relaxed text-white/75">
                    {config.description}
                  </span>
                  <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[11px] font-bold text-navy transition group-hover:bg-teal-100">
                    {config.ctaText} <ArrowRight className="h-3 w-3" />
                  </span>
                </span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function MobileMegaAccordion({
  megaKey,
  label,
  open,
  onToggle,
  onNavigate,
}: {
  megaKey: string;
  label?: string;
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const { content } = useSiteContent();
  const config = content.megaMenus[megaKey];
  if (!config || !config.enabled) return null;

  const links = [...config.popular, ...config.more];

  return (
    <div className="rounded-lg">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold transition hover:bg-surface",
          open ? "bg-brand-soft/70 text-brand-dark" : "text-ink"
        )}
      >
        <span className="flex items-center gap-2">
          <CategoryGlyph id={megaKey} className="h-3.5 w-3.5 opacity-70" />
          {label || categoryName(megaKey)}
        </span>
        <ChevronRight className={cn("h-3.5 w-3.5 text-muted transition-transform duration-200", open && "rotate-90")} />
      </button>

      <div
        className={cn(
          "grid overflow-hidden transition-all duration-200 ease-out",
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        )}
      >
        <div className="min-h-0">
          <div className="mb-1 ml-3 space-y-2 border-l border-line pb-1 pl-3 pt-1.5">
            <div className="grid grid-cols-2 gap-x-2">
              {links.map((link) => (
                <Link
                  key={link.id}
                  href={subcategoryHref(megaKey, link)}
                  onClick={onNavigate}
                  className="rounded-md px-1.5 py-1 text-[11px] font-medium text-muted transition hover:bg-surface hover:text-brand-dark"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <Link
              href={`/search?category=${encodeURIComponent(megaKey)}`}
              onClick={onNavigate}
              className="flex items-center justify-between rounded-md bg-surface px-2 py-1.5 text-[11px] font-bold text-brand-dark transition hover:bg-brand-soft"
            >
              View all {label || categoryName(megaKey)}
              <ArrowRight className="h-3 w-3" />
            </Link>
            <Link
              href={resolveCta(config.cta)}
              onClick={onNavigate}
              className="group flex items-center gap-2.5 overflow-hidden rounded-lg bg-navy p-2 text-white"
            >
              <span className="relative flex h-12 w-12 shrink-0 overflow-hidden rounded-md bg-white/10">
                <ProductArt name={config.heading} image={config.image} className="h-full w-full object-cover" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-bold">{config.heading}</span>
                <span className="flex items-center gap-1 text-[10px] font-semibold text-teal-200">
                  {config.ctaText} <ArrowRight className="h-2.5 w-2.5" />
                </span>
              </span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
