"use client";

import { useSearchParams } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";

/**
 * Full-page rendering of the same unified auth experience used by the modal.
 * Used by /login and /register so both routes share one flow.
 */
export function AuthPage() {
  const params = useSearchParams();
  const next = params.get("next");
  const email = params.get("email") ?? "";

  return (
    <div className="relative min-h-[100dvh] overflow-hidden bg-auth-ink">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_70%_at_15%_0%,rgba(15,118,110,0.45),transparent_60%),radial-gradient(70%_60%_at_100%_100%,rgba(249,115,22,0.18),transparent_55%)]"
      />
      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-[1080px] items-stretch justify-center sm:items-center sm:px-6 sm:py-8">
        <div className="w-full overflow-hidden bg-white shadow-[0_30px_100px_-30px_rgba(2,6,23,0.6)] sm:rounded-[28px]">
          <AuthExperience mode="page" initialNext={next} initialEmail={email} />
        </div>
      </div>
    </div>
  );
}
