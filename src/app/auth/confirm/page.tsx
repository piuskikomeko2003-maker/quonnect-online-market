"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

function ConfirmInner() {
  const router = useRouter();
  const params = useSearchParams();
  const [message, setMessage] = useState("Verifying your link…");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function run() {
      const supabase = createClient();
      const next = params.get("next") || "/account";
      const code = params.get("code");
      const tokenHash = params.get("token_hash");
      const type = params.get("type");

      try {
        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) throw error;
        } else if (tokenHash && type) {
          const { error } = await supabase.auth.verifyOtp({
            type: type as "signup" | "recovery" | "email" | "email_change" | "invite" | "magiclink",
            token_hash: tokenHash,
          });
          if (error) throw error;
        }

        if (!cancelled) {
          setMessage("Verified. Taking you to your account…");
          router.replace(next);
          router.refresh();
        }
      } catch (cause) {
        if (!cancelled) {
          setFailed(true);
          setMessage(cause instanceof Error ? cause.message : "This link is invalid or has expired.");
        }
      }
    }
    void run();
    return () => {
      cancelled = true;
    };
  }, [params, router]);

  return (
    <div className="mx-auto max-w-md px-4 py-16 sm:px-6">
      <div className="card-surface p-6 text-center">
        <h1 className="font-display text-2xl font-semibold text-teal-950">
          {failed ? "Link could not be verified" : "Confirming your account"}
        </h1>
        <p className="mt-2 text-[11px] leading-relaxed text-muted">{message}</p>
        {failed && (
          <Link href="/login" className="mt-4 inline-block text-[11px] font-bold text-teal-700 underline">
            Back to sign in
          </Link>
        )}
      </div>
    </div>
  );
}

export default function ConfirmPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-md px-4 py-16 text-sm text-muted">Verifying…</div>}>
      <ConfirmInner />
    </Suspense>
  );
}
