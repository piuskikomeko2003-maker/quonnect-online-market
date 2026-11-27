import { Suspense } from "react";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata = {
  title: "Create your account — Quonnect Market",
  description:
    "Create one Quonnect account to shop local stalls or open your own. The same account works in the Quonnect Vendor App.",
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-auth-ink" />}>
      <AuthPage />
    </Suspense>
  );
}
