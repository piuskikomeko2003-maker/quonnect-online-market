"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BadgeCheck, Lock, Mail, ShieldCheck, ShoppingBag, Store } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Button, Field, inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

const DEMOS = [
  { label: "Shopper", email: "sarah@quonnect.test", next: "/account", icon: ShoppingBag },
  { label: "Vendor", email: "nakato@quonnect.test", next: "/vendor", icon: Store },
  { label: "Admin", email: "admin@quonnect.test", next: "/admin", icon: ShieldCheck },
];

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next");
  const { signIn } = useMarket();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await signIn(email, password);
      router.replace(
        next || (result.role === "admin" ? "/admin" : result.role === "vendor" ? "/vendor" : "/account")
      );
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  async function demo(account: (typeof DEMOS)[number]) {
    setBusy(true);
    setError("");
    try {
      await signIn(account.email, "Quonnect123!");
      router.replace(next || account.next);
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not sign in to the demo account");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto grid min-h-[calc(100vh-64px)] max-w-6xl items-stretch px-4 py-8 sm:px-6 lg:grid-cols-2">
      <div className="hidden overflow-hidden rounded-l-3xl bg-teal-950 p-8 text-white lg:flex lg:flex-col lg:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-lime/30 bg-lime/10 px-3 py-1.5 text-[10px] font-bold text-lime">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-lime" /> One Quonnect account
          </span>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-tight">
            Shop the market.
            <br />
            <span className="text-lime">Run your stall.</span>
          </h1>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/60">
            The same email and password work in the Quonnect Vendor App. One account, one stall, one set of orders and finances.
          </p>
          <div className="mt-6 space-y-2.5">
            {["Escrow on every order", "Verified vendors only", "Shared with the Vendor App"].map((text) => (
              <div key={text} className="flex items-center gap-2 text-[11px] text-white/70">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/10">
                  <BadgeCheck className="h-3 w-3 text-lime" />
                </span>
                {text}
              </div>
            ))}
          </div>
        </div>
        <p className="text-[10px] leading-relaxed text-white/40">
          This screen uses Supabase Auth. Passwords are never stored by Quonnect.
        </p>
      </div>

      <div className="card-surface flex flex-col justify-center rounded-3xl p-6 sm:p-8 lg:rounded-l-none lg:border-l-0">
        <Link href="/" className="flex items-center gap-2 lg:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">Q</span>
          <span className="font-display text-lg font-semibold text-teal-950">Quonnect Market</span>
        </Link>
        <h2 className="mt-4 font-display text-2xl font-semibold text-teal-950 lg:mt-0">Sign in</h2>
        <p className="mt-1 text-[11px] text-muted">Use the same account as the Vendor App.</p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <Field label="Email">
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={cn(inputClass, "pl-9")}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </div>
          </Field>
          <Field label="Password">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={cn(inputClass, "pl-9")}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
          </Field>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>}

          <div className="flex items-center justify-between text-[10.5px]">
            <Link href="/forgot-password" className="font-bold text-teal-700 hover:underline">Forgot password?</Link>
            <Link href="/signup" className="font-bold text-teal-700 hover:underline">Create an account</Link>
          </div>

          <Button type="submit" variant="primary" size="lg" full disabled={busy}>
            {busy ? "Signing in…" : "Sign in"} <ArrowRight className="h-4 w-4" />
          </Button>
        </form>

        <div className="my-5 flex items-center gap-2">
          <span className="h-px flex-1 bg-line" />
          <span className="text-[9px] font-bold uppercase tracking-wider text-muted">demo accounts</span>
          <span className="h-px flex-1 bg-line" />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {DEMOS.map((account) => (
            <button
              key={account.label}
              type="button"
              disabled={busy}
              onClick={() => void demo(account)}
              className="flex flex-col items-center gap-1 rounded-lg border border-line bg-white px-1.5 py-2 text-[9.5px] font-bold text-teal-900 hover:border-teal-500 disabled:opacity-50"
            >
              <account.icon className="h-3.5 w-3.5" />
              {account.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-center text-[9px] leading-relaxed text-muted">
          Demo password: <strong>Quonnect123!</strong> · seeded accounts only
        </p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-16 text-sm text-muted">Loading sign in…</div>}>
      <LoginForm />
    </Suspense>
  );
}
