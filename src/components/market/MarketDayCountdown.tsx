"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Bell, Check, MapPin, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { MARKET_DAY_EVENT } from "@/lib/market-day-event";

const MARKET_DAY = 6; // Saturday
const OPEN_HOUR = 8;
const CLOSE_HOUR = 18;
const REMINDER_KEY = "quonnect:market-day-reminder";

export interface NextMarketDay {
  /** Timestamp the countdown is targeting — opening or closing time. */
  target: number;
  /** True while the physical market is open (Saturday 8am – 6pm). */
  live: boolean;
}

/**
 * Resolve the next Quonnect Market Day.
 * Market day runs every Saturday, 8am – 6pm (Lugogo Grounds & online).
 */
export function getNextMarketDay(from: number = Date.now()): NextMarketDay {
  const now = new Date(from);
  const day = now.getDay();

  const at = (daysAhead: number, hour: number) => {
    const date = new Date(now);
    date.setDate(now.getDate() + daysAhead);
    date.setHours(hour, 0, 0, 0);
    return date.getTime();
  };

  // Today is market day.
  if (day === MARKET_DAY) {
    const open = at(0, OPEN_HOUR);
    const close = at(0, CLOSE_HOUR);
    if (from < open) return { target: open, live: false };
    if (from < close) return { target: close, live: true };
  }

  // Otherwise count down to the coming Saturday.
  const daysAhead = (MARKET_DAY - day + 7) % 7 || 7;
  return { target: at(daysAhead, OPEN_HOUR), live: false };
}

function pad(value: number): string {
  return value.toString().padStart(2, "0");
}

function splitRemaining(ms: number) {
  const total = Math.max(0, ms);
  return {
    days: Math.floor(total / 86_400_000),
    hours: Math.floor((total % 86_400_000) / 3_600_000),
    minutes: Math.floor((total % 3_600_000) / 60_000),
    seconds: Math.floor((total % 60_000) / 1000),
  };
}

function TimeCell({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-[52px] flex-col items-center rounded-xl bg-white/10 px-2 py-2 backdrop-blur-sm sm:min-w-[64px] sm:px-3 sm:py-2.5">
      <span className="font-display text-xl font-extrabold leading-none tabular-nums text-white sm:text-2xl">
        {value}
      </span>
      <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/55">
        {label}
      </span>
    </div>
  );
}

export function MarketDayCountdown({ className }: { className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  const [reminder, setReminder] = useState(false);

  useEffect(() => {
    const tick = () => setNow(Date.now());
    const initial = setTimeout(tick, 0);
    const timer = setInterval(tick, 1000);
    return () => {
      clearTimeout(initial);
      clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(
      () => setReminder(window.localStorage.getItem(REMINDER_KEY) === "1"),
      0
    );
    return () => clearTimeout(timer);
  }, []);

  const next = useMemo(
    () => (now === null ? null : getNextMarketDay(now)),
    [now]
  );
  const remaining = next ? splitRemaining(next.target - (now ?? 0)) : null;
  const live = next?.live ?? false;

  const dateLabel = next
    ? new Date(next.target).toLocaleDateString("en-UG", {
        day: "numeric",
        month: "short",
      })
    : null;

  const toggleReminder = () => {
    const value = !reminder;
    setReminder(value);
    if (value) window.localStorage.setItem(REMINDER_KEY, "1");
    else window.localStorage.removeItem(REMINDER_KEY);
  };

  const accessibleLabel = remaining
    ? live
      ? "Market Day is live now, closing at 6pm."
      : `Next Market Day in ${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes and ${remaining.seconds} seconds.`
    : "Loading the next Market Day countdown.";

  return (
    <section className={cn("border-b border-line bg-white", className)}>
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        <div className="grid gap-3 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.85fr)]">
          {/* EVENT BANNER */}
          <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_45px_-32px_rgba(15,118,110,0.55)] lg:row-span-2">
            <Image
              src="/banners/kampala-christmas-market-day.png"
              alt="Kampala Christmas Market Day — a Quonnect Market Day event"
              width={1983}
              height={793}
              className="h-full w-full object-contain"
              sizes="(max-width: 1024px) 100vw, 760px"
            />
          </div>

          {/* COUNTDOWN */}
          <div className="relative overflow-hidden rounded-2xl bg-[linear-gradient(115deg,#20243A_0%,#163B3A_55%,#0F766E_100%)] px-4 py-4 shadow-[0_20px_50px_-30px_rgba(15,118,110,0.75)] sm:px-5 sm:py-5">
            <div className="texture-dots pointer-events-none absolute inset-0 opacity-25" />
            <div className="pointer-events-none absolute -right-12 -top-16 h-40 w-40 rounded-full bg-teal-500/20 blur-3xl" />

            <div className="relative flex flex-col gap-4">
              {/* Label + market info */}
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white backdrop-blur">
                  <Store className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 text-[10px] font-bold uppercase tracking-[0.18em] text-teal-200">
                    {live ? "Live now · closes at 6pm" : "Next Quonnect Market Day"}
                  </p>
                  <p className="mt-1 font-display text-base font-extrabold leading-tight text-white sm:text-lg">
                    {live ? "The market is open" : dateLabel ? `Saturday ${dateLabel}` : "Every Saturday"}{" "}
                    <span className="font-sans text-xs font-medium text-white/60 sm:text-[13px]">
                      · {live ? "happening now" : "8:00 AM"}
                    </span>
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-[11px] text-white/55">
                    <MapPin className="h-3 w-3" /> Lugogo Grounds &amp; online
                  </p>
                </div>
              </div>

              {/* Countdown */}
              <div
                className="flex items-center gap-1.5 sm:gap-2"
                role="timer"
                aria-live="off"
                aria-label={accessibleLabel}
              >
                {remaining ? (
                  <>
                    <TimeCell value={pad(remaining.days)} label="days" />
                    <span className="text-lg font-bold text-white/30">:</span>
                    <TimeCell value={pad(remaining.hours)} label="hrs" />
                    <span className="text-lg font-bold text-white/30">:</span>
                    <TimeCell value={pad(remaining.minutes)} label="min" />
                    <span className="text-lg font-bold text-white/30">:</span>
                    <TimeCell value={pad(remaining.seconds)} label="sec" />
                  </>
                ) : (
                  [0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="flex min-w-[52px] flex-col items-center rounded-xl bg-white/10 px-2 py-2 sm:min-w-[64px] sm:px-3 sm:py-2.5"
                    >
                      <span className="font-display text-xl font-extrabold leading-none text-white/40 sm:text-2xl">
                        --
                      </span>
                      <span className="mt-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-white/40">
                        {["days", "hrs", "min", "sec"][i]}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/search?deal=market-day"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2.5 text-[11.5px] font-semibold text-brand-dark transition hover:bg-teal-50 sm:flex-none"
                >
                  Shop Market Day deals <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  onClick={toggleReminder}
                  aria-pressed={reminder}
                  className={cn(
                    "inline-flex flex-1 items-center justify-center gap-1.5 rounded-full border px-4 py-2.5 text-[11.5px] font-semibold transition sm:flex-none",
                    reminder
                      ? "border-teal-200/40 bg-teal-200/15 text-teal-100"
                      : "border-white/25 text-white hover:bg-white/10"
                  )}
                >
                  {reminder ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Reminder set
                    </>
                  ) : (
                    <>
                      <Bell className="h-3.5 w-3.5" /> Remind me
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* STALL REGISTRATION CTA */}
          <div className="flex flex-col justify-between gap-3 rounded-2xl border border-line bg-[linear-gradient(135deg,#F7FAFB_0%,#EDF6F3_100%)] p-4">
            <div className="min-w-0">
              <p className="text-[9.5px] font-bold uppercase tracking-[0.18em] text-brand">
                {MARKET_DAY_EVENT.name} · {MARKET_DAY_EVENT.dates}
              </p>
              <p className="mt-1 font-display text-base font-extrabold leading-tight text-navy">
                Sell at the real Market Day
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                Pay the stall fee and get your registration link for {MARKET_DAY_EVENT.venue}.
              </p>
            </div>
            <Link
              href={MARKET_DAY_EVENT.registrationPath}
              className="inline-flex w-fit items-center justify-center gap-1.5 rounded-full bg-cta-dark px-4 py-2.5 text-[11.5px] font-bold text-white shadow-sm transition hover:bg-cta-dark-hover active:scale-[0.98]"
            >
              Register for a stall <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
