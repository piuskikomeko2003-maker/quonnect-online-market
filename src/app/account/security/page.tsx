"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { KeyRound, ShieldCheck, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Button, Field, inputClass } from "@/components/ui/primitives";

function SecurityInner() {
  const params = useSearchParams();
  const { authUser, user, updatePassword, pushToast, refresh } = useMarket();
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync after the async profile load
    setName(user.name);
    setPhone(user.phone);
  }, [user.name, user.phone]);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    if (!authUser) return;
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: profileError } = await supabase
        .from("profiles")
        .update({ full_name: name, phone })
        .eq("id", authUser.id);
      if (profileError) throw profileError;
      await supabase
        .from("customer_profiles")
        .upsert({ id: authUser.id, full_name: name, phone }, { onConflict: "id" });
      await refresh();
      pushToast("Profile updated");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update your profile");
    } finally {
      setBusy(false);
    }
  }

  async function savePassword(event: React.FormEvent) {
    event.preventDefault();
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await updatePassword(password);
      setPassword("");
      setConfirm("");
      pushToast("Password updated");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update the password");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Account security</p>
      <h1 className="mt-1 font-display text-3xl font-semibold text-teal-950">Your Quonnect identity</h1>
      <p className="mt-1 text-[11px] text-muted">The same email and password work in the Vendor App.</p>

      {params.get("updated") === "1" && (
        <p className="mt-4 rounded-xl bg-teal-50 px-3 py-2 text-[11px] text-teal-900">Password updated successfully.</p>
      )}

      <div className="mt-5 space-y-4">
        <form onSubmit={saveProfile} className="card-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-teal-950"><UserRound className="h-4 w-4" /> Profile</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="Full name"><input value={name} onChange={(event) => setName(event.target.value)} className={inputClass} /></Field>
            <Field label="Phone"><input value={phone} onChange={(event) => setPhone(event.target.value)} className={inputClass} /></Field>
          </div>
          <p className="mt-2 text-[10px] text-muted">Email: {authUser?.email ?? "—"} (change it from the Vendor App or Supabase dashboard).</p>
          <Button type="submit" variant="primary" size="sm" className="mt-3" disabled={busy}>Save profile</Button>
        </form>

        <form onSubmit={savePassword} className="card-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-teal-950"><KeyRound className="h-4 w-4" /> Change password</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <Field label="New password"><input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className={inputClass} minLength={6} autoComplete="new-password" required /></Field>
            <Field label="Confirm password"><input type="password" value={confirm} onChange={(event) => setConfirm(event.target.value)} className={inputClass} minLength={6} autoComplete="new-password" required /></Field>
          </div>
          <Button type="submit" variant="primary" size="sm" className="mt-3" disabled={busy}>Update password</Button>
        </form>

        <div className="card-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-teal-950"><ShieldCheck className="h-4 w-4" /> Sessions</h2>
          <p className="mt-1 text-[10.5px] leading-relaxed text-muted">
            Supabase rotates your session automatically. Use the header menu to sign out of this device.
          </p>
          <Link href="/account" className="mt-2 inline-block text-[10.5px] font-bold text-teal-700 underline">Back to my account</Link>
        </div>
      </div>

      {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-[11px] text-red-700">{error}</p>}
    </div>
  );
}

export default function SecurityPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-16 text-sm text-muted">Loading security settings…</div>}>
      <SecurityInner />
    </Suspense>
  );
}
