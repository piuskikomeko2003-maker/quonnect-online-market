"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  FileCheck2,
  IdCard,
  Landmark,
  MapPin,
  Palette,
  ShieldCheck,
  Smartphone,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Badge, Button, Field, inputClass } from "@/components/ui/primitives";
import { CategoryGlyph } from "@/components/market/CategoryGlyph";
import { cn } from "@/lib/utils";

const STEPS = [
  { id: 0, label: "Business", icon: UserRound },
  { id: 1, label: "Identity", icon: IdCard },
  { id: 2, label: "Stall branding", icon: Palette },
  { id: 3, label: "Payout", icon: Wallet },
  { id: 4, label: "Review", icon: FileCheck2 },
];

const BANNERS = [
  { id: "forest", label: "Forest", value: "linear-gradient(120deg, #06352d 0%, #0f5c50 55%, #2f8f6f 100%)" },
  { id: "clay", label: "Clay", value: "linear-gradient(120deg, #3a2712 0%, #8a5a2b 55%, #c99552 100%)" },
  { id: "rose", label: "Rose", value: "linear-gradient(120deg, #3d1f2d 0%, #8b4a63 55%, #d08a9e 100%)" },
  { id: "night", label: "Night", value: "linear-gradient(120deg, #101d2e 0%, #1f3a5f 55%, #4a6fa5 100%)" },
];

const CATEGORIES = ["Fresh produce", "Fashion", "Beauty & care", "Home & craft", "Food & pantry", "Accessories", "Textiles", "Electronics"];

export function VendorOnboarding() {
  const { submitApplication, hydrated } = useMarket();
  const [step, setStep] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const [form, setForm] = useState({
    businessName: "",
    owner: "",
    phone: "",
    city: "Kampala",
    category: "Fresh produce",
    nin: "",
    ninVerified: false,
    idUploaded: false,
    tagline: "",
    bio: "",
    banner: BANNERS[0].value,
    bannerId: "forest",
    payoutType: "MTN Mobile Money",
    payoutPhone: "",
    payoutName: "",
    bankName: "Stanbic",
    accountNumber: "",
    terms: false,
  });

  const update = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  const canContinue = useMemo(() => {
    if (step === 0) return Boolean(form.businessName.trim() && form.owner.trim() && form.phone.trim());
    if (step === 1) return form.nin.length >= 10 && form.ninVerified;
    if (step === 2) return form.tagline.trim().length > 5;
    if (step === 3) return form.payoutType === "Bank" ? Boolean(form.accountNumber.trim() && form.payoutName.trim()) : Boolean(form.payoutPhone.trim());
    return form.terms;
  }, [step, form]);

  async function submit() {
    const payoutMethod =
      form.payoutType === "Bank"
        ? `${form.bankName} · ${form.accountNumber}`
        : `${form.payoutType} · ${form.payoutPhone}`;
    const id = await submitApplication({
      businessName: form.businessName,
      owner: form.owner,
      phone: form.phone,
      city: form.city,
      category: form.category,
      ninStatus: "verified",
      payoutMethod,
    });
    setDone(id);
  }

  if (!hydrated) {
    return <div className="mx-auto max-w-5xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  if (done) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
        <div className="card-surface overflow-hidden">
          <div className="bg-teal-950 p-6 text-center text-white">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-lime text-teal-950"><CheckCircle2 className="h-7 w-7" /></span>
            <h1 className="mt-3 font-display text-2xl font-semibold">Application submitted</h1>
            <p className="mt-1 text-xs text-white/60">Reference {done} · reviewed within one business day</p>
          </div>
          <div className="p-5">
            <div className="space-y-3">
              {[
                { title: "Identity verified", body: "Your NIN was verified against the national registry. Details stay encrypted and private.", done: true },
                { title: "Payout account saved", body: "Payouts will go to your chosen account once your first delivery is confirmed.", done: true },
                { title: "Admin review", body: "Our team checks your business details and stall branding. You'll get an SMS when approved.", done: false },
                { title: "Start listing", body: "After approval, publish listings and share your stall link with customers.", done: false },
              ].map((item) => (
                <div key={item.title} className="flex gap-2.5">
                  <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold", item.done ? "bg-lime text-teal-950" : "bg-sand-2 text-muted")}>{item.done ? <Check className="h-3 w-3" /> : "·"}</span>
                  <div>
                    <p className="text-[11px] font-bold text-ink">{item.title}</p>
                    <p className="text-[10px] leading-relaxed text-muted">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button href="/sell" variant="outline" size="sm">Back to seller info</Button>
              <Button href="/vendor" variant="primary" size="sm">Preview seller hub</Button>
              <Button href="/" variant="ghost" size="sm" className="border border-line bg-white">Explore the market</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Vendor onboarding</p>
          <h1 className="mt-1 font-display text-2xl font-semibold text-teal-950">Open your Quonnect stall</h1>
          <p className="mt-0.5 text-[11px] text-muted">Step {step + 1} of {STEPS.length} · takes about 10 minutes · progress saved in this session</p>
        </div>
        <Badge tone="lime"><ShieldCheck className="h-3 w-3" /> NIN encrypted</Badge>
      </div>

      {/* progress */}
      <div className="mb-5 flex items-center gap-1">
        {STEPS.map((s, i) => {
          const Icon = s.icon;
          return (
            <div key={s.id} className="flex flex-1 items-center">
              <button onClick={() => i < step && setStep(i)} className={cn("flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[9.5px] font-bold transition", i < step ? "text-teal-700" : i === step ? "bg-teal-900 text-white" : "text-muted")}>
                <span className={cn("flex h-5 w-5 items-center justify-center rounded-full", i < step ? "bg-lime text-teal-950" : i === step ? "bg-lime text-teal-950" : "bg-sand-2")}>
                  {i < step ? <Check className="h-2.5 w-2.5" /> : <Icon className="h-2.5 w-2.5" />}
                </span>
                <span className="hidden sm:inline">{s.label}</span>
              </button>
              {i < STEPS.length - 1 && <div className={cn("h-0.5 flex-1", i < step ? "bg-teal-700" : "bg-line")} />}
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <div className="card-surface p-5">
          {step === 0 && (
            <div className="animate-float-in">
              <h2 className="font-display text-xl font-semibold text-teal-950">Tell us about your business</h2>
              <p className="mt-1 text-[11px] text-muted">This is what buyers will see at the top of your stall. You can change it later.</p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Business / stall name"><input value={form.businessName} onChange={(e) => update({ businessName: e.target.value })} className={inputClass} placeholder="e.g. Nakato Fresh Foods" /></Field>
                <Field label="Owner full name"><input value={form.owner} onChange={(e) => update({ owner: e.target.value })} className={inputClass} placeholder="As on your National ID" /></Field>
                <Field label="Phone number"><input value={form.phone} onChange={(e) => update({ phone: e.target.value })} className={inputClass} placeholder="+256 7xx xxx xxx" /></Field>
                <Field label="City / town"><input value={form.city} onChange={(e) => update({ city: e.target.value })} className={inputClass} /></Field>
                <Field label="Main category">
                  <select value={form.category} onChange={(e) => update({ category: e.target.value })} className={inputClass}>
                    {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </select>
                </Field>
                <div className="flex items-end pb-2 text-[9.5px] text-muted">
                  <p className="flex items-center gap-1"><MapPin className="h-3 w-3" /> {form.city || "City"} · online stall + Market Day</p>
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="animate-float-in">
              <h2 className="font-display text-xl font-semibold text-teal-950">Verify your identity</h2>
              <p className="mt-1 text-[11px] text-muted">Ugandan law requires us to verify every vendor. NIN details are encrypted and never shown publicly.</p>
              <div className="mt-4 space-y-3">
                <Field label="National Identification Number (NIN)" hint="14 characters, e.g. CM9001234ABCD">
                  <input value={form.nin} onChange={(e) => update({ nin: e.target.value.toUpperCase(), ninVerified: false })} className={cn(inputClass, "font-mono uppercase tracking-wider")} maxLength={14} placeholder="CM9001234ABCD" />
                </Field>
                <div className="rounded-xl border border-line bg-sand p-3">
                  <p className="flex items-center gap-1.5 text-[10.5px] font-bold text-ink"><IdCard className="h-3.5 w-3.5 text-teal-700" /> Upload National ID (front & back)</p>
                  <button
                    onClick={() => update({ idUploaded: true })}
                    className={cn("mt-2 flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed py-5 text-[10.5px] font-bold transition", form.idUploaded ? "border-teal-700 bg-teal-100/50 text-teal-900" : "border-line bg-white text-muted hover:border-teal-500")}
                  >
                    {form.idUploaded ? <><CheckCircle2 className="h-4 w-4 text-teal-700" /> national-id-front.jpg & national-id-back.jpg</> : <><FileCheck2 className="h-4 w-4" /> Tap to simulate upload (JPG/PNG, max 5MB)</>}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant={form.ninVerified ? "ghost" : "primary"}
                    size="sm"
                    disabled={form.nin.length < 10}
                    className={form.ninVerified ? "border border-teal-700 bg-teal-100 text-teal-900" : ""}
                    onClick={() => update({ ninVerified: true })}
                  >
                    {form.ninVerified ? <><BadgeCheck className="h-3.5 w-3.5" /> NIN verified</> : "Verify NIN"}
                  </Button>
                  <span className="text-[9.5px] text-muted">Prototype: simulated against the national registry.</span>
                </div>
                {form.ninVerified && (
                  <div className="flex items-center gap-2 rounded-lg bg-lime/20 px-3 py-2 text-[10px] font-semibold text-teal-900">
                    <ShieldCheck className="h-3.5 w-3.5" /> Verified · name matches {form.owner || "your account"} · date of birth confirmed
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="animate-float-in">
              <h2 className="font-display text-xl font-semibold text-teal-950">Brand your stall</h2>
              <p className="mt-1 text-[11px] text-muted">Your public stall lives at <span className="font-mono text-teal-800">quonnect.ug/stall/{slugify(form.businessName) || "your-name"}</span>.</p>
              <div className="mt-4 space-y-3">
                <Field label="Stall tagline" hint="One line that tells buyers what makes you different.">
                  <input value={form.tagline} onChange={(e) => update({ tagline: e.target.value })} className={inputClass} maxLength={80} placeholder="Farm-picked produce, delivered the same day." />
                </Field>
                <Field label="Stall bio">
                  <textarea value={form.bio} onChange={(e) => update({ bio: e.target.value })} rows={3} className={inputClass} placeholder="Tell buyers your story, where you source from and how you pack orders." />
                </Field>
                <div>
                  <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">Cover banner</p>
                  <div className="grid grid-cols-4 gap-1.5">
                    {BANNERS.map((b) => (
                      <button key={b.id} onClick={() => update({ banner: b.value, bannerId: b.id })} className={cn("relative h-12 overflow-hidden rounded-lg border-2 transition", form.bannerId === b.id ? "border-teal-900" : "border-transparent")} style={{ background: b.value }}>
                        {form.bannerId === b.id && <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-lime text-teal-950"><Check className="h-2.5 w-2.5" /></span>}
                        <span className="absolute bottom-1 left-1.5 text-[8px] font-bold text-white/80">{b.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl bg-sand px-3 py-2 text-[9.5px] leading-relaxed text-muted">
                  <Sparkles className="mr-1 inline h-3 w-3 text-teal-700" />
                  Stalls with a cover banner and a 2-sentence bio get about 32% more visits. You can add a logo and more photos after approval.
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="animate-float-in">
              <h2 className="font-display text-xl font-semibold text-teal-950">Set up payouts</h2>
              <p className="mt-1 text-[11px] text-muted">Payouts release automatically when buyers confirm delivery. Name must match your NIN.</p>
              <div className="mt-4 space-y-3">
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { id: "MTN Mobile Money", icon: Smartphone, sub: "077…" },
                    { id: "Airtel Money", icon: Smartphone, sub: "075…" },
                    { id: "Bank", icon: Landmark, sub: "Stanbic, etc." },
                  ].map((option) => (
                    <button key={option.id} onClick={() => update({ payoutType: option.id })} className={cn("flex flex-col items-center gap-1 rounded-xl border p-3 transition", form.payoutType === option.id ? "border-teal-700 bg-teal-100/50" : "border-line bg-white hover:border-teal-500")}>
                      <option.icon className="h-4 w-4 text-teal-700" />
                      <span className="text-[10px] font-bold text-ink">{option.id}</span>
                      <span className="text-[8.5px] text-muted">{option.sub}</span>
                    </button>
                  ))}
                </div>
                {form.payoutType === "Bank" ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="Bank">
                      <select value={form.bankName} onChange={(e) => update({ bankName: e.target.value })} className={inputClass}>
                        {["Stanbic", "Centenary", "DFCU", "Equity", "Absa"].map((b) => <option key={b}>{b}</option>)}
                      </select>
                    </Field>
                    <Field label="Account number"><input value={form.accountNumber} onChange={(e) => update({ accountNumber: e.target.value })} className={inputClass} placeholder="10-digit account" /></Field>
                    <Field label="Account holder name"><input value={form.payoutName} onChange={(e) => update({ payoutName: e.target.value })} className={inputClass} /></Field>
                  </div>
                ) : (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Field label="Mobile money number"><input value={form.payoutPhone} onChange={(e) => update({ payoutPhone: e.target.value })} className={inputClass} placeholder="+256 7xx xxx xxx" /></Field>
                    <Field label="Account holder name"><input value={form.payoutName} onChange={(e) => update({ payoutName: e.target.value })} className={inputClass} /></Field>
                  </div>
                )}
                <div className="rounded-xl border border-line bg-sand p-3">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold text-ink"><Wallet className="h-3.5 w-3.5 text-teal-700" /> Payout schedule</p>
                  <div className="mt-1.5 grid grid-cols-2 gap-2 text-[9.5px]">
                    <div><p className="text-muted">Release trigger</p><p className="font-semibold text-ink">Buyer confirms delivery</p></div>
                    <div><p className="text-muted">Typical arrival</p><p className="font-semibold text-ink">Within 1 business day</p></div>
                    <div><p className="text-muted">Commission</p><p className="font-semibold text-ink">8% of item subtotal</p></div>
                    <div><p className="text-muted">Delivery fees</p><p className="font-semibold text-ink">100% to you</p></div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="animate-float-in">
              <h2 className="font-display text-xl font-semibold text-teal-950">Review & submit</h2>
              <p className="mt-1 text-[11px] text-muted">Check everything before we send it to the approval team.</p>
              <div className="mt-4 divide-y divide-line rounded-xl border border-line">
                {[
                  { label: "Business", value: form.businessName || "—", step: 0 },
                  { label: "Owner", value: form.owner || "—", step: 0 },
                  { label: "Phone", value: form.phone || "—", step: 0 },
                  { label: "Location", value: `${form.city} · ${form.category}`, step: 0 },
                  { label: "Identity", value: form.ninVerified ? "NIN verified" : "Not verified", step: 1 },
                  { label: "Tagline", value: form.tagline || "—", step: 2 },
                  { label: "Payout", value: form.payoutType === "Bank" ? `${form.bankName} · ${form.accountNumber || "—"}` : `${form.payoutType} · ${form.payoutPhone || "—"}`, step: 3 },
                ].map((row) => (
                  <div key={row.label} className="flex items-center gap-2 px-3 py-2 text-[10.5px]">
                    <span className="w-20 shrink-0 text-muted">{row.label}</span>
                    <span className="min-w-0 flex-1 truncate font-semibold text-ink">{row.value}</span>
                    <button onClick={() => setStep(row.step)} className="text-[9px] font-bold text-teal-700 hover:underline">Edit</button>
                  </div>
                ))}
              </div>
              <label className="mt-3 flex cursor-pointer items-start gap-2 rounded-xl bg-sand p-3 text-[9.5px] leading-relaxed text-muted">
                <input type="checkbox" checked={form.terms} onChange={(e) => update({ terms: e.target.checked })} className="mt-0.5 h-3.5 w-3.5 accent-teal-900" />
                <span>I confirm the information is accurate, I own the products I will list, and I accept the Quonnect vendor terms, 8% commission and escrow payout policy.</span>
              </label>
            </div>
          )}

          <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
            <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="flex items-center gap-1 text-[10.5px] font-bold text-muted disabled:opacity-40 hover:text-teal-900">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <Button variant="primary" disabled={!canContinue} onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
                Continue <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button variant="lime" disabled={!canContinue} onClick={submit} className="font-extrabold">
                Submit application <Check className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* PREVIEW */}
        <aside className="lg:sticky lg:top-24">
          <p className="mb-2 text-[9.5px] font-bold uppercase tracking-wider text-muted">Live stall preview</p>
          <div className="overflow-hidden rounded-2xl border border-line bg-[#FFFFFF]">
            <div className="relative h-24" style={{ background: form.banner }}>
              <div className="texture-dots absolute inset-0 opacity-20" />
              <div className="absolute bottom-2 left-3 flex h-11 w-11 items-center justify-center rounded-full border-2 border-white/60 bg-white/20 text-xs font-bold text-white backdrop-blur">
                {(form.businessName || "Q").slice(0, 2).toUpperCase()}
              </div>
            </div>
            <div className="p-3.5">
              <p className="font-display text-base font-semibold text-teal-950">{form.businessName || "Your stall name"}</p>
              <p className="mt-0.5 text-[10px] text-muted">{form.tagline || "Your stall tagline appears here."}</p>
              <div className="mt-1.5 flex items-center gap-1.5 text-[9px] text-muted"><MapPin className="h-2.5 w-2.5" /> {form.city} · {form.category}</div>
              <div className="mt-2 flex items-center gap-2 text-[9px]">
                <span className="rounded-full bg-teal-100 px-1.5 py-0.5 font-bold text-teal-900">New stall</span>
                <span className="text-muted">0 followers</span>
                <span className="text-muted">0 items</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {["fresh-produce", "textiles", "foods-snacks"].map((id, i) => (
                  <div key={i} className="flex aspect-square items-center justify-center rounded-lg bg-sand text-muted opacity-70">
                    <CategoryGlyph id={id} className="h-5 w-5" />
                  </div>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-3 rounded-xl border border-line bg-[#FFFFFF] p-3">
            <p className="flex items-center gap-1.5 text-[10px] font-bold text-teal-950"><ShieldCheck className="h-3.5 w-3.5 text-teal-700" /> What happens next</p>
            <ol className="mt-1.5 space-y-1 text-[9px] leading-relaxed text-muted">
              <li>1. Admin reviews business & NIN (1 business day).</li>
              <li>2. You get an SMS with your stall link.</li>
              <li>3. Add listings and start selling.</li>
            </ol>
          </div>
        </aside>
      </div>

      <div className="mt-4 flex justify-center">
        <Link href="/sell" className="flex items-center gap-1 text-[10px] font-semibold text-muted hover:text-teal-900">
          <ArrowLeft className="h-3 w-3" /> Back to seller information
        </Link>
      </div>
    </div>
  );
}

function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
