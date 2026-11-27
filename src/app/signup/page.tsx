"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, BadgeCheck, Lock, Mail, Phone, Store, UserRound } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Button, Field, inputClass } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export default function SignupPage() {
  const router = useRouter();
  const { signUp } = useMarket();
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    email: "",
    password: "",
    businessName: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const update = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await signUp(form);
      if (result.needsConfirmation) {
        setDone(true);
        return;
      }
      router.replace(form.businessName ? "/vendor" : "/account");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create your account");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
        <div className="card-surface p-6 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-800">
            <Mail className="h-6 w-6" />
          </span>
          <h1 className="mt-4 font-display text-2xl font-semibold text-teal-950">Confirm your email</h1>
          <p className="mt-2 text-[11px] leading-relaxed text-muted">
            We sent a confirmation link to <strong className="text-ink">{form.email}</strong>. Open it and you will be signed in.
            The same account will work in the Vendor App.
          </p>
          <Button href="/login" variant="outline" className="mt-4">Back to sign in</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-4 py-10 sm:px-6">
      <div className="card-surface p-6 sm:p-8">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Create one Quonnect account</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-teal-950">Join the market</h1>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          One account works on the website and the Vendor App. You can shop first and open a stall later.
        </p>

        <form onSubmit={submit} className="mt-5 space-y-3">
          <Field label="Full name">
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                value={form.fullName}
                onChange={(event) => update({ fullName: event.target.value })}
                className={cn(inputClass, "pl-9")}
                placeholder="Your name"
                autoComplete="name"
                required
              />
            </div>
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Email">
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  type="email"
                  value={form.email}
                  onChange={(event) => update({ email: event.target.value })}
                  className={cn(inputClass, "pl-9")}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </div>
            </Field>
            <Field label="Phone">
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  value={form.phone}
                  onChange={(event) => update({ phone: event.target.value })}
                  className={cn(inputClass, "pl-9")}
                  placeholder="+256 7xx xxx xxx"
                  autoComplete="tel"
                  required
                />
              </div>
            </Field>
          </div>
          <Field label="Password" hint="At least 6 characters.">
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="password"
                value={form.password}
                onChange={(event) => update({ password: event.target.value })}
                className={cn(inputClass, "pl-9")}
                placeholder="••••••••"
                autoComplete="new-password"
                minLength={6}
                required
              />
            </div>
          </Field>

          <div className="rounded-xl border border-line bg-sand/40 p-3">
            <div className="flex items-center gap-2 text-[11px] font-bold text-teal-900">
              <Store className="h-3.5 w-3.5" /> Opening a stall too? (optional)
            </div>
            <p className="mt-0.5 text-[10px] text-muted">
              Add a business name and we will create your vendor profile on the same account. You can also do this later.
            </p>
            <input
              value={form.businessName}
              onChange={(event) => update({ businessName: event.target.value })}
              className={cn(inputClass, "mt-2")}
              placeholder="Business / stall name"
            />
          </div>

          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>}

          <Button type="submit" variant="primary" size="lg" full disabled={busy}>
            {busy ? "Creating account…" : "Create account"} <ArrowRight className="h-4 w-4" />
          </Button>
          <p className="flex items-center justify-center gap-1 text-[9px] text-muted">
            <BadgeCheck className="h-3 w-3 text-teal-600" /> Supabase Auth · we never store your password
          </p>
          <p className="text-center text-[10.5px] text-muted">
            Already have an account? <Link href="/login" className="font-bold text-teal-700 hover:underline">Sign in</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
