import {
  ArrowRight,
  BadgeCheck,
  Boxes,
  Check,
  ChevronRight,
  Clock3,
  MapPin,
  MessageCircle,
  Package,
  Percent,
  ShieldCheck,
  Smartphone,
  Store,
  Truck,
  Users,
  Wallet,
} from "lucide-react";
import { Badge, Button } from "@/components/ui/primitives";

const STEPS = [
  { n: "01", title: "Apply & verify", body: "Tell us about your business, upload your NIN and choose a payout method. Most applications are reviewed in one business day.", icon: BadgeCheck },
  { n: "02", title: "Brand your stall", body: "Choose a stall name, banner, logo and bio. Your page lives at quonnect.ug/stall/your-name and works all year round.", icon: Store },
  { n: "03", title: "List & sell", body: "Add photos, prices, stock and variations. Accept Buy It Now, offers and auctions. We hold the money safely in escrow.", icon: Boxes },
  { n: "04", title: "Get paid", body: "After the buyer confirms delivery, your payout lands on MTN, Airtel or your bank — with 8% commission deducted automatically.", icon: Wallet },
];

const FEES = [
  { label: "Listing a product", value: "Free", sub: "Unlimited listings" },
  { label: "Commission per sale", value: "8%", sub: "On item subtotal only" },
  { label: "Delivery fee", value: "100% to you", sub: "Passed through in full" },
  { label: "Payout", value: "Next day", sub: "MoMo or bank" },
];

const FAQS = [
  { q: "What do I need to open a stall?", a: "A Ugandan phone number, your National ID (NIN) for identity verification, a short stall bio and either a mobile money or bank account in the same name. You can start drafting listings while verification is pending." },
  { q: "How does escrow protect me as a seller?", a: "The buyer pays Quonnect, not you directly. We hold the full amount and release your share after delivery is confirmed. If a buyer opens a claim, the money is frozen while our team reviews the evidence — so you are never asked to refund from your own pocket first." },
  { q: "When exactly do I get paid?", a: "Each stall's share is calculated separately: item subtotal + delivery − commission. It releases when the buyer confirms delivery, or automatically 48 hours after a tracked delivery with no dispute. Payouts are batched daily." },
  { q: "Can I sell both online and at the physical Market Day?", a: "Yes. Offer Market Day Pickup at checkout and your buyers get a QR code and PIN. They collect from your physical stall and you scan the pass to release the order." },
  { q: "Can I run auctions?", a: "Auctions are optional per listing. Set a starting bid, minimum increment and end time. The highest bidder at close gets an escrow-protected checkout link. We notify you before the auction closes." },
  { q: "What does it cost to run promotions?", a: "Promotions are vendor-funded. A 10% code reduces your item revenue by 10%, and commission is charged on the discounted subtotal. There is no separate platform fee for creating a code." },
];

export default function SellPage() {
  return (
    <div>
      {/* HERO */}
      <section className="relative overflow-hidden border-b border-line bg-[linear-gradient(180deg,#F7FAFB_0%,#F0F5F7_100%)] text-navy">
        <div className="pointer-events-none absolute -right-20 -top-20 h-96 w-96 rounded-full bg-teal-100/70 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-0 h-72 w-72 rounded-full bg-promo-soft/50 blur-3xl" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:py-16">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand/15 bg-white px-3 py-1.5 text-[10.5px] font-semibold text-brand-dark shadow-sm">
              <Store className="h-3 w-3" /> For vendors · Market Day
            </span>
            <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-[1.03] tracking-[-0.04em] sm:text-6xl">
              Your stall, open <span className="whitespace-nowrap text-brand">all week.</span>
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Market Day is where customers meet you. Quonnect is where they keep buying.
              Open a stall, list your products, and get paid automatically — with escrow on every order.
            </p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button href="/sell/onboarding" size="lg" className="rounded-full px-6">
                Start vendor onboarding <ArrowRight className="h-4 w-4" />
              </Button>
              <Button href="/vendor" variant="outline" size="lg" className="rounded-full px-6">
                Preview seller hub
              </Button>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-4 text-[11px] text-muted">
              <span className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5 text-brand" /> stalls selling</span>
              <span className="flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5 text-brand" /> Escrow protected</span>
              <span className="flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5 text-brand" /> KYC in a day</span>
            </div>
          </div>

          <div className="rounded-3xl border border-line bg-white p-4 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-brand">Sample settlement</p>
              <Badge tone="teal">After delivery</Badge>
            </div>
            <div className="rounded-2xl bg-surface p-4 text-ink">
              <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Order QM-2381 · 2 items</p>
              <div className="mt-2 space-y-1.5 text-xs">
                <div className="flex justify-between"><span className="text-muted">Item subtotal</span><span className="font-semibold">UGX 60,000</span></div>
                <div className="flex justify-between"><span className="text-muted">Vendor promo (10%)</span><span className="font-semibold">−UGX 6,000</span></div>
                <div className="flex justify-between"><span className="text-muted">Delivery fee</span><span className="font-semibold">UGX 8,000</span></div>
                <div className="flex justify-between border-t border-line pt-1.5"><span className="text-muted">Commission (8%)</span><span className="font-semibold">−UGX 4,320</span></div>
                <div className="flex justify-between text-brand-dark"><span className="font-bold">Your payout</span><span className="font-display text-lg font-extrabold">UGX 57,680</span></div>
              </div>
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-brand-soft px-3 py-2 text-[10px] font-semibold text-brand-dark">
                <Smartphone className="h-3.5 w-3.5" /> MTN MoMo · 0772 908 441
              </div>
            </div>
            <p className="mt-3 text-center text-[9.5px] text-muted">Commission applies to item subtotal only. Delivery goes to you in full.</p>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="border-b border-line bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-3 px-4 py-6 sm:grid-cols-4 sm:px-6">
          {[
            { value: "8%", label: "Flat commission" },
            { value: "0", label: "Listing fees" },
            { value: "1 day", label: "Typical KYC review" },
            { value: "48h", label: "Auto-release after delivery" },
          ].map((stat) => (
            <div key={stat.label} className="text-center">
              <p className="font-display text-3xl font-semibold text-teal-950">{stat.value}</p>
              <p className="text-[10px] uppercase tracking-wide text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* STEPS */}
      <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="mb-6">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">From application to first sale</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-teal-950">Four steps. One afternoon.</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step) => (
            <div key={step.n} className="relative rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <div className="flex items-center justify-between">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-100 text-teal-700"><step.icon className="h-4 w-4" /></span>
                <span className="font-display text-2xl font-semibold text-line">{step.n}</span>
              </div>
              <h3 className="mt-3 font-display text-lg font-semibold text-teal-950">{step.title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FEES */}
      <section id="fees" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid gap-4 rounded-3xl border border-line bg-[#FFFFFF] p-5 sm:p-7 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Transparent fees</p>
            <h2 className="mt-1 font-display text-3xl font-semibold text-teal-950">No listing fees. No surprises.</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              We only earn when you sell. Commission is deducted automatically from each escrow release,
              so there is no monthly invoice to chase.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              {FEES.map((fee) => (
                <div key={fee.label} className="rounded-xl bg-sand p-3">
                  <p className="text-[9.5px] uppercase tracking-wide text-muted">{fee.label}</p>
                  <p className="mt-1 font-display text-xl font-semibold text-teal-950">{fee.value}</p>
                  <p className="text-[9px] text-muted">{fee.sub}</p>
                </div>
              ))}
            </div>
            <Button href="/sell/onboarding" variant="primary" size="lg" className="mt-4">
              Open your stall <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
          <div className="rounded-2xl border border-line bg-teal-950 p-5 text-white">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-widest text-lime">Worked example</p>
              <Percent className="h-4 w-4 text-lime" />
            </div>
            <h3 className="mt-2 font-display text-xl font-semibold">A UGX 100,000 sale</h3>
            <div className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between border-b border-white/10 pb-1.5"><span className="text-white/60">Buyer pays (items)</span><span className="font-semibold">UGX 100,000</span></div>
              <div className="flex justify-between border-b border-white/10 pb-1.5"><span className="text-white/60">Commission (8%)</span><span className="font-semibold text-lime">−UGX 8,000</span></div>
              <div className="flex justify-between border-b border-white/10 pb-1.5"><span className="text-white/60">Delivery (paid by buyer)</span><span className="font-semibold">+UGX 8,000</span></div>
              <div className="flex justify-between pt-1"><span className="font-bold">Lands in your account</span><span className="font-display text-lg font-semibold text-lime">UGX 100,000</span></div>
            </div>
            <p className="mt-3 text-[9.5px] leading-relaxed text-white/55">
              Commission never applies to delivery. On a discounted order, commission is calculated after the
              vendor-funded discount, so you never pay commission on money you did not keep.
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold">MTN MoMo</span>
              <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold">Airtel Money</span>
              <span className="rounded-full bg-white/10 px-2 py-1 text-[9px] font-semibold">Bank</span>
            </div>
          </div>
        </div>
      </section>

      {/* FULFILMENT */}
      <section id="delivery" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="mb-5">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Fulfilment your way</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-teal-950">Meet buyers where they are.</h2>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { icon: MapPin, title: "Market Day pickup", body: "Buyers collect from your physical stall with a QR code and PIN. You scan the pass to complete the order and release escrow.", tag: "Free for buyers" },
            { icon: Truck, title: "Boda-boda dispatch", body: "Same-city delivery in 60–90 minutes. Set your fee per listing; the full amount is passed through to you.", tag: "Same day" },
            { icon: Package, title: "Nationwide courier", body: "Reach buyers in Jinja, Mbarara, Mbale and beyond. Share a tracking code at dispatch and keep buyers updated automatically.", tag: "1–4 days" },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-line bg-[#FFFFFF] p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-teal-700"><item.icon className="h-5 w-5" /></span>
              <h3 className="mt-3 font-display text-lg font-semibold text-teal-950">{item.title}</h3>
              <p className="mt-1 text-[11px] leading-relaxed text-muted">{item.body}</p>
              <Badge tone="lime" className="mt-3">{item.tag}</Badge>
            </div>
          ))}
        </div>
      </section>

      {/* PROTECTION */}
      <section id="protection" className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
          <div className="rounded-3xl bg-teal-900 p-6 text-white">
            <ShieldCheck className="h-7 w-7 text-lime" />
            <h2 className="mt-3 font-display text-2xl font-semibold">Seller protection, built in.</h2>
            <ul className="mt-4 space-y-2.5">
              {[
                "Escrow means you never chase a buyer for payment.",
                "Claims are reviewed by Quonnect, with evidence from both sides.",
                "Fraudulent buyers are removed and covered by the platform.",
                "Payouts are batched daily and reconcile in your seller hub.",
                "Your trust score rewards fast dispatch and clear listings.",
              ].map((line) => (
                <li key={line} className="flex gap-2 text-[11px] leading-relaxed text-white/75">
                  <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-lime" /> {line}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex gap-2">
              <Button href="/vendor" variant="lime" size="sm">Preview seller hub</Button>
              <Button href="/sell/onboarding" variant="outline" size="sm" className="border-white/30 bg-transparent text-white hover:bg-white hover:text-brand-dark">Apply now</Button>
            </div>
          </div>
          <div className="rounded-3xl border border-line bg-[#FFFFFF] p-6">
            <MessageCircle className="h-7 w-7 text-teal-700" />
            <h2 className="mt-3 font-display text-2xl font-semibold text-teal-950">“The hub tells me what to pack and when the money lands.”</h2>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              “I started with one table at Market Day. Now I ship matooke and eggs across Kampala every week.
              The escrow model means I never argue about payment — I just pack the order.”
            </p>
            <div className="mt-4 flex items-center gap-2.5 border-t border-line pt-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-[10px] font-bold text-teal-900">NJ</span>
              <div>
                <p className="text-[11px] font-bold text-ink">Nakato Josephine</p>
                <p className="text-[9.5px] text-muted">Nakato Fresh Foods · Nakawa · joined 2020</p>
              </div>
              <Badge tone="lime" className="ml-auto"><BadgeCheck className="h-3 w-3" /> 4.9 rating</Badge>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
              {[
                { value: "3,240", label: "Followers" },
                { value: "1,420", label: "Orders" },
                { value: "96", label: "Trust score" },
              ].map((stat) => (
                <div key={stat.label} className="rounded-lg bg-sand py-2">
                  <p className="font-display text-base font-semibold text-teal-950">{stat.value}</p>
                  <p className="text-[8.5px] uppercase text-muted">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-4xl px-4 pt-14 sm:px-6">
        <div className="mb-4 text-center">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Questions, answered</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-teal-950">Seller FAQ</h2>
        </div>
        <div className="space-y-2">
          {FAQS.map((faq) => (
            <details key={faq.q} className="group rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-bold text-teal-950">
                {faq.q}
                <ChevronRight className="h-4 w-4 shrink-0 text-muted transition group-open:rotate-90" />
              </summary>
              <p className="mt-2 text-[11px] leading-relaxed text-muted">{faq.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 pt-14 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-brand/10 bg-brand-soft p-7 text-center sm:p-10">
          <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-white/50 blur-2xl" />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl font-display text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl">
              The next Market Day needs your stall.
            </h2>
            <p className="mx-auto mt-2 max-w-lg text-sm text-muted">
              Applications take about 10 minutes. Bring your NIN and a payout account — we&apos;ll handle the rest.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-2.5">
              <Button href="/sell/onboarding" size="lg" className="rounded-full px-6">Start onboarding <ArrowRight className="h-4 w-4" /></Button>
              <Button href="/login" variant="outline" size="lg" className="rounded-full px-6">Sign in as vendor</Button>
            </div>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[9.5px] font-semibold text-muted">
              <ShieldCheck className="h-3 w-3 text-brand" /> NIN details are encrypted and never shown publicly
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
