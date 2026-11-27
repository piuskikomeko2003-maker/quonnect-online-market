"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { BadgeCheck, MapPin, ShieldCheck, Store } from "lucide-react";
import { cn } from "@/lib/utils";

type Slide = {
  src: string;
  alt: string;
  headline: string;
  eyebrow: string;
};

const SLIDES: Slide[] = [
  {
    src: "/auth/kasubi-fruit.jpg",
    alt: "Fresh mangoes and carrots at a market stall in Kasubi, Kampala",
    eyebrow: "Market Day offer",
    headline: "New shoppers get up to 15% off",
  },
  {
    src: "/auth/market-vendor.jpg",
    alt: "A Ugandan market vendor arranging produce at his stall",
    eyebrow: "Shop local",
    headline: "Shop local makers from Market Day",
  },
  {
    src: "/auth/kampala-market.jpg",
    alt: "A busy street market in Kampala with vendors and shoppers",
    eyebrow: "For vendors",
    headline: "Sell your products to all of Uganda",
  },
];

const ROTATE_MS = 4000;

export function AuthSlides({ className }: { className?: string }) {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduceMotion) return;

    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % SLIDES.length);
    }, ROTATE_MS);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section
      className={cn(
        "relative isolate hidden overflow-hidden rounded-[22px] bg-auth-ink text-white lg:block",
        className
      )}
      aria-label="Why shop on Quonnect"
    >
      {SLIDES.map((slide, index) => (
        <div
          key={slide.src}
          className={cn(
            "absolute inset-0 transition-opacity duration-700",
            index === active ? "opacity-100" : "opacity-0"
          )}
          aria-hidden={index !== active}
        >
          <div className={cn("absolute inset-0", index === active && "animate-auth-slide")}>
            <Image
              src={slide.src}
              alt={slide.alt}
              fill
              priority={index === 0}
              sizes="(min-width: 1024px) 430px, 100vw"
              className="object-cover"
            />
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/15" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent" />
        </div>
      ))}

      {/* Top brand pill */}
      <div className="relative z-10 flex items-center justify-between p-5">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-white backdrop-blur">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-auth-teal text-[10px] font-extrabold text-white">
            Q
          </span>
          Quonnect Market
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/25 px-2.5 py-1 text-[9.5px] font-semibold text-white/85 backdrop-blur">
          <ShieldCheck className="h-3 w-3 text-emerald-300" /> Escrow protected
        </span>
      </div>

      {/* Bottom copy + slide indicator */}
      <div className="absolute inset-x-0 bottom-0 z-10 p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
          {SLIDES[active].eyebrow}
        </p>
        <div aria-live="polite" className="mt-2 min-h-[84px]">
          <h2 key={SLIDES[active].headline} className="text-[29px] font-extrabold leading-[1.08] tracking-[-0.03em] text-white">
            {SLIDES[active].headline}
          </h2>
        </div>

        <div className="mt-3 flex items-center gap-1.5" role="tablist" aria-label="Choose a slide">
          {SLIDES.map((slide, index) => (
            <button
              key={slide.headline}
              type="button"
              role="tab"
              aria-selected={index === active}
              aria-label={slide.headline}
              onClick={() => setActive(index)}
              className={cn(
                "h-1 rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80",
                index === active ? "w-8 bg-white" : "w-4 bg-white/40 hover:bg-white/70"
              )}
            />
          ))}
          <span className="ml-auto text-[9px] font-semibold tabular-nums text-white/55">
            {String(active + 1).padStart(2, "0")} / {String(SLIDES.length).padStart(2, "0")}
          </span>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-white/15 pt-3 text-[9.5px] text-white/60">
          <span className="inline-flex items-center gap-1">
            <MapPin className="h-3 w-3" /> Kampala · Uganda
          </span>
          <span className="inline-flex items-center gap-1">
            <Store className="h-3 w-3" /> 480+ local stalls
          </span>
          <span className="inline-flex items-center gap-1">
            <BadgeCheck className="h-3 w-3" /> Verified vendors
          </span>
        </div>

        <p className="mt-2 text-[9px] leading-relaxed text-white/55">
          Photos:{" "}
          <a
            href="https://commons.wikimedia.org/wiki/File:Market_vendor.jpg"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-white/30 underline-offset-2 hover:text-white/60"
          >
            MUKAAYA ROGERS
          </a>{" "}
          (public domain),{" "}
          <a
            href="https://commons.wikimedia.org/wiki/File:Fruits_stall_in_Kasubi_market.jpg"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-white/30 underline-offset-2 hover:text-white/60"
          >
            Bruno ashimwe winks
          </a>
          ,{" "}
          <a
            href="https://commons.wikimedia.org/wiki/File:Uganda-Street-Market.JPG"
            target="_blank"
            rel="noreferrer"
            className="underline decoration-white/30 underline-offset-2 hover:text-white/60"
          >
            Andrew Regan
          </a>{" "}
          · CC BY-SA
        </p>
      </div>
    </section>
  );
}
