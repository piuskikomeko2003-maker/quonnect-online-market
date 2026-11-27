"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Button, Field, inputClass } from "@/components/ui/primitives";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { updatePassword, authUser } = useMarket();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updatePassword(password);
      router.replace("/account/security?updated=1");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface p-6">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-100 text-teal-800">
          <Lock className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-semibold text-teal-950">Choose a new password</h1>
        <p className="mt-1 text-[11px] text-muted">
          {authUser ? "Your recovery link is verified." : "Open the recovery link from your email first."}
        </p>
        <form onSubmit={submit} className="mt-4 space-y-3">
          <Field label="New password" hint="At least 6 characters.">
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClass}
              minLength={6}
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Confirm password">
            <input
              type="password"
              value={confirm}
              onChange={(event) => setConfirm(event.target.value)}
              className={inputClass}
              minLength={6}
              autoComplete="new-password"
              required
            />
          </Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>}
          <Button type="submit" variant="primary" full disabled={busy}>{busy ? "Saving…" : "Update password"}</Button>
        </form>
      </div>
    </div>
  );
}
