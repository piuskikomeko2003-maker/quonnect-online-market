import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  Clock3,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Store,
  Users,
} from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";
import { MARKET_DAY_EVENT, MARKET_DAY_REGISTRATION_STEPS } from "@/lib/market-day-event";
import { MarketDayPaymentCard } from "@/components/market/MarketDayPaymentCard";

export const metadata: Metadata = {
  title: `Register for a stall — ${MARKET_DAY_EVENT.name}`,
  description: `Register for a physical stall at the ${MARKET_DAY_EVENT.name} on ${MARKET_DAY_EVENT.dates} at ${MARKET_DAY_EVENT.venue}. Pay the stall fee, then receive your stall registration link.`,
};

export default function MarketDayRegisterPage() {
  return (
    <div className="bg-white">
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-line bg-[linear-gradient(180deg,#F7FAFB_0%,#F0F5F7_100%)]">
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-brand-soft/60 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-12">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-muted transition hover:text-teal-700"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to the market
          </Link>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Badge tone="teal">
              <Store className="h-3 w-3" /> Physical event stall
            </Badge>
            <Badge tone="amber">Not an online stall</Badge>
          </div>

          <h1 className="mt-3 max-w-3xl font-display text-3xl font-extrabold leading-[1.05] tracking-[-0.03em] text-navy sm:text-5xl">
            Register for a stall at the{" "}
            <span className="text-brand">{MARKET_DAY_EVENT.name}</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">
            This registration is for the real-life market day where shoppers come to buy in person.
            Pay the stall fee, send your payment proof, and we&apos;ll send you a link to secure your
            stall for {MARKET_DAY_EVENT.dates}.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] font-semibold text-navy">
            <span className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-brand" /> {MARKET_DAY_EVENT.dates}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock3 className="h-4 w-4 text-brand" /> {MARKET_DAY_EVENT.time}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-brand" /> {MARKET_DAY_EVENT.venue}
            </span>
          </div>
        </div>
      </section>

      {/* EVENT BANNER */}
      <section className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_45px_-32px_rgba(15,118,110,0.55)]">
          <Image
            src="/banners/kampala-christmas-market-day.png"
            alt={`${MARKET_DAY_EVENT.name} banner`}
            width={1983}
            height={793}
            priority
            className="h-auto w-full"
            sizes="(max-width: 1024px) 100vw, 960px"
          />
        </div>
      </section>

      {/* STEPS + PAYMENT */}
      <section id="steps" className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">
            Four steps to your stall
          </p>
          <h2 className="mt-1 font-display text-2xl font-extrabold text-navy sm:text-3xl">
            How registration works
          </h2>
        </div>

        <div className="grid gap-4 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,0.7fr)] lg:items-start">
          <ol className="space-y-3">
            {MARKET_DAY_REGISTRATION_STEPS.map((step, index) => (
              <li
                key={step.n}
                className="flex gap-3 rounded-2xl border border-line bg-white p-4"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-100 font-display text-sm font-extrabold text-teal-700">
                  {step.n}
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-bold text-navy">{step.title}</h3>
                  <p className="mt-1 text-[11.5px] leading-relaxed text-muted">{step.body}</p>
                  {index === 1 && (
                    <p className="mt-2 rounded-lg bg-surface px-2.5 py-2 text-[10.5px] font-semibold text-navy">
                      Stall fee: <span className="text-brand">{MARKET_DAY_EVENT.stallFee}</span>
                      <span className="mx-1.5 text-line">·</span>
                      Reference: {MARKET_DAY_EVENT.paymentReferenceHint}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="lg:sticky lg:top-24">
            <MarketDayPaymentCard />

            <div className="mt-3 rounded-2xl border border-line bg-brand-soft p-4">
              <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand">
                <MessageCircle className="h-3.5 w-3.5" /> Need help?
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-navy/75">
                Message the event team on WhatsApp at{" "}
                <span className="font-semibold text-navy">{MARKET_DAY_EVENT.whatsappNumber}</span>{" "}
                if you have not received your stall link after payment.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* WHAT HAPPENS AFTER PAYMENT */}
      <section className="mx-auto max-w-5xl px-4 pt-10 sm:px-6">
        <div className="grid gap-3 rounded-3xl bg-teal-950 p-5 text-white sm:p-7 lg:grid-cols-[1fr_1fr] lg:items-center">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-lime">
              After your payment is verified
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-extrabold sm:text-3xl">
              You receive a link. You choose your stall.
            </h2>
            <p className="mt-2 text-[11.5px] leading-relaxed text-white/65">
              The link is sent to your WhatsApp number. It opens the official stall form where you
              confirm your business details and pick your place at {MARKET_DAY_EVENT.venue}.
            </p>
          </div>
          <ul className="space-y-2.5">
            {[
              "The link is sent only after we verify your payment.",
              "Complete the link to confirm your stall — paying alone does not reserve a spot.",
              "You get a confirmation with your stall details before the event.",
              "Bring your own table setup and arrive early to set up.",
            ].map((line) => (
              <li key={line} className="flex gap-2 text-[11.5px] leading-relaxed text-white/75">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-lime" /> {line}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-[linear-gradient(135deg,#F7FAFB_0%,#EDF6F3_100%)] p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand">
              <Users className="h-3.5 w-3.5" /> Limited stalls · {MARKET_DAY_EVENT.dates}
            </p>
            <p className="mt-1 font-display text-lg font-extrabold text-navy">
              Ready to sell at the Christmas Market?
            </p>
            <p className="mt-0.5 text-[11px] text-muted">
              Follow the four steps and send your payment proof to reserve your place.
            </p>
          </div>
          <Button href="#steps" className="rounded-full">
            See the steps <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[9.5px] font-semibold text-muted">
          <ShieldCheck className="h-3 w-3 text-brand" /> Pay only to the merchant details shown on
          this page. Never share your mobile money PIN.
        </p>
      </section>
    </div>
  );
}
