"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Star,
  Store,
  UserRound,
  Wallet,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Badge, Button, Field, inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const ROLES = [
  { id: "buyer", label: "Shopper", sub: "Buy & track orders", icon: ShoppingBag },
  { id: "vendor", label: "Vendor", sub: "Run your stall", icon: Store },
  { id: "admin", label: "Admin", sub: "Platform control", icon: ShieldCheck },
] as const;

export default function LoginPage() {
  const router = useRouter();
  const { login, user } = useMarket();
  const [role, setRole] = useState<"buyer" | "vendor" | "admin">("buyer");
  const [name, setName] = useState(user.name || "Sarah Namutebi");
  const [phone, setPhone] = useState(user.phone || "+256 772 908 441");
  const [step, setStep] = useState<"details" | "otp">("details");
  const [otp, setOtp] = useState("");

  function submitDetails(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    setStep("otp");
  }

  function verify(e: React.FormEvent) {
    e.preventDefault();
    const vendorId = role === "vendor" ? "v1" : undefined;
    login(role, name.trim(), phone.trim(), vendorId);
    router.push(role === "admin" ? "/admin" : role === "vendor" ? "/vendor" : "/account");
  }

  function demo(nextRole: "buyer" | "vendor" | "admin") {
    const label = nextRole === "vendor" ? "Nakato Josephine" : nextRole === "admin" ? "Platform Admin" : "Sarah Namutebi";
    login(nextRole, label, phone, nextRole === "vendor" ? "v1" : undefined);
    router.push(nextRole === "admin" ? "/admin" : nextRole === "vendor" ? "/vendor" : "/account");
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-6xl items-stretch gap-0 px-4 py-8 sm:px-6 lg:grid-cols-[1fr_1fr]">
      <div className="hidden overflow-hidden rounded-l-3xl bg-teal-950 p-8 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-3 py-1.5 text-[10px] font-bold text-lime">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-lime" /> Market Day is live
          </span>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-tight">
            One account.
            <br />
            <span className="text-lime">The whole market.</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">
            Track orders, keep a watchlist, follow stalls and manage your vendor hub — all protected by escrow.
          </p>
          <div className="mt-6 space-y-2.5">
            {[
              { icon: ShieldCheck, text: "Escrow on every order" },
              { icon: BadgeCheck, text: "Verified vendors only" },
              { icon: Wallet, text: "MTN, Airtel & card" },
            ].map((item) => (
              <div key={item.text} className="flex items-center gap-2 text-[11px] text-white/70">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10"><item.icon className="h-3 w-3 text-lime" /></span>
                {item.text}
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-lime text-[10px] font-bold text-teal-950">AB</span>
            <div>
              <p className="text-[11px] font-bold">Amina Beauty Bar</p>
              <p className="flex items-center gap-1 text-[9px] text-white/50">
                Jinja · 4.8
                <Star className="h-2.5 w-2.5 fill-amber-400 text-amber-400" />
                · 2,110 followers
              </p>
            </div>
            <Badge tone="white" className="ml-auto">Verified</Badge>
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-white/55">
            “The escrow model means I never chase a buyer for money. I just pack the order.”
          </p>
        </div>
      </div>

      <div className="card-surface flex flex-col justify-center rounded-3xl p-6 sm:p-8 lg:rounded-l-none lg:border-l-0">
        {step === "details" ? (
          <form onSubmit={submitDetails}>
            <Link href="/" className="flex items-center gap-2 lg:hidden">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">Q</span>
              <span className="font-display text-lg font-semibold text-teal-950">Quonnect Market</span>
            </Link>
            <h2 className="mt-4 font-display text-2xl font-semibold text-teal-950 lg:mt-0">Sign in or create an account</h2>
            <p className="mt-1 text-[11px] text-muted">Choose how you want to use Quonnect. You can switch later.</p>

            <div className="mt-4 grid grid-cols-3 gap-1.5">
              {ROLES.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    type="button"
                    key={option.id}
                    onClick={() => setRole(option.id)}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-xl border p-2.5 transition",
                      role === option.id ? "border-teal-700 bg-teal-100/50" : "border-line bg-white hover:border-teal-500"
                    )}
                  >
                    <Icon className={cn("h-4 w-4", role === option.id ? "text-teal-800" : "text-muted")} />
                    <span className="text-[10px] font-bold text-ink">{option.label}</span>
                    <span className="text-[8px] text-muted">{option.sub}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-3">
              <Field label="Full name">
                <div className="relative">
                  <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input value={name} onChange={(e) => setName(e.target.value)} className={cn(inputClass, "pl-9")} placeholder="Your name" required />
                </div>
              </Field>
              <Field label="Phone number" hint="We'll send a one-time code by SMS.">
                <div className="relative">
                  <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input value={phone} onChange={(e) => setPhone(e.target.value)} className={cn(inputClass, "pl-9")} placeholder="+256 7xx xxx xxx" required />
                </div>
              </Field>
            </div>

            <Button type="submit" variant="primary" size="lg" full className="mt-4">
              Continue <ArrowRight className="h-4 w-4" />
            </Button>

            <div className="my-3 flex items-center gap-2">
              <span className="h-px flex-1 bg-line" />
              <span className="text-[9px] font-bold uppercase tracking-wider text-muted">or try a demo account</span>
              <span className="h-px flex-1 bg-line" />
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(["buyer", "vendor", "admin"] as const).map((r) => (
                <button key={r} type="button" onClick={() => demo(r)} className="rounded-lg border border-line bg-white py-2 text-[9.5px] font-bold capitalize text-teal-900 hover:border-teal-500">
                  {r}
                </button>
              ))}
            </div>
            <p className="mt-3 text-center text-[9px] leading-relaxed text-muted">
              By continuing you agree to the marketplace terms. This is a prototype — no real SMS or payment is sent.
            </p>
          </form>
        ) : (
          <form onSubmit={verify}>
            <button type="button" onClick={() => setStep("details")} className="text-[10px] font-bold text-teal-700 hover:underline">← Change details</button>
            <div className="mt-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700"><Smartphone className="h-6 w-6" /></div>
            <h2 className="mt-3 font-display text-2xl font-semibold text-teal-950">Enter your code</h2>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">We sent a 6-digit code to <strong className="text-ink">{phone}</strong>. Demo code: <strong className="text-ink">123456</strong>.</p>
            <input
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
              className={cn(inputClass, "mt-4 text-center font-mono text-2xl tracking-[0.5em]")}
              placeholder="······"
              inputMode="numeric"
            />
            <Button type="submit" variant="primary" size="lg" full className="mt-3" disabled={otp.length < 6}>
              <Lock className="h-4 w-4" /> Verify & sign in as {role}
            </Button>
            <div className="mt-3 flex items-center gap-1.5 rounded-lg bg-teal-100/60 px-3 py-2 text-[9.5px] text-teal-900">
              <Check className="h-3 w-3" /> Your phone is verified. No password to remember.
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
