"use client";

import { useState } from "react";
import Link from "next/link";
import { Mail } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Button, Field, inputClass } from "@/components/ui/primitives";

export default function ForgotPasswordPage() {
  const { sendPasswordReset } = useMarket();
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await sendPasswordReset(email);
      setSent(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not send the reset email");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-100 text-teal-800">
          <Mail className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-teal-950">Reset your password</h1>
        <p className="mt-1 text-[11px] leading-relaxed text-muted">
          Enter the email on your Quonnect account. We will send a secure Supabase recovery link.
        </p>

        {sent ? (
          <div className="mt-4 rounded-xl bg-teal-50 p-3 text-[11px] text-teal-900">
            If an account exists for <strong>{email}</strong>, a reset link is on its way. Open it on this device.
            <div className="mt-3"><Button href="/login" variant="outline" size="sm">Back to sign in</Button></div>
          </div>
        ) : (
          <form onSubmit={submit} className="mt-4 space-y-3">
            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className={inputClass}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
            </Field>
            {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>}
            <Button type="submit" variant="primary" full disabled={busy}>
              {busy ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        )}

        <p className="mt-4 text-center text-[10.5px] text-muted">
          <Link href="/login" className="font-bold text-teal-700 hover:underline">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
