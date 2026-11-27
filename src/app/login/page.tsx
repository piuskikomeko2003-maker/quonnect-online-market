import { Suspense } from "react";
import { AuthPage } from "@/components/auth/AuthPage";

export const metadata = {
  title: "Register or sign in — Quonnect Market",
  description:
    "One Quonnect account for shoppers and vendors. Sign in with the same email and password used in the Quonnect Vendor App.",
};

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[100dvh] bg-auth-ink" />}>
      <AuthPage />
    </Suspense>
  );
}
