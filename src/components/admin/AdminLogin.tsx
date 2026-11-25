"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, KeyRound, Lock, ShieldCheck } from "lucide-react";
import { inputClass } from "@/components/ui/primitives";

export function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.refresh();
    } catch {
      setError("Unable to reach the admin service.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-8rem)] max-w-md flex-col justify-center px-4 py-10 sm:px-6">
      <div className="card-surface p-6 sm:p-8">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-teal-200">
          <ShieldCheck className="h-5 w-5" />
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-navy">Super admin sign in</h1>
        <p className="mt-1.5 text-xs leading-relaxed text-muted">
          Homepage, navigation and banner management is restricted. Sessions are validated on the
          server and expire after eight hours.
        </p>

        <form onSubmit={submit} className="mt-6 space-y-3">
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted">
              Admin email
            </span>
            <input
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className={inputClass}
              placeholder="admin@quonnect.ug"
              autoComplete="username"
              required
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[10.5px] font-bold uppercase tracking-wide text-muted">
              Password
            </span>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className={`${inputClass} pl-9`}
                placeholder="••••••••"
                autoComplete="current-password"
                required
              />
            </div>
          </label>

          {error && (
            <p className="rounded-lg border border-danger/20 bg-danger/5 px-3 py-2 text-[11px] font-semibold text-danger">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand py-3 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
          >
            <Lock className="h-4 w-4" /> {submitting ? "Signing in…" : "Sign in to admin"}
          </button>
        </form>

        <div className="mt-5 rounded-xl border border-line bg-surface/70 p-3 text-[10.5px] leading-relaxed text-muted">
          <p className="font-semibold text-navy">Local demo credentials</p>
          <p className="mt-1 font-mono text-[10px] text-brand-dark">admin@quonnect.ug / quonnect-admin</p>
          <p className="mt-1">
            Override with <span className="font-mono">QUONNECT_ADMIN_EMAIL</span> and{" "}
            <span className="font-mono">QUONNECT_ADMIN_PASSWORD</span> before deployment.
          </p>
        </div>

        <Link href="/" className="mt-5 flex items-center justify-center gap-1.5 text-[11px] font-semibold text-muted hover:text-brand-dark">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to the marketplace
        </Link>
      </div>
    </div>
  );
}
