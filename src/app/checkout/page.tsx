import { Suspense } from "react";
import { CheckoutPage } from "@/components/checkout/CheckoutPage";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="h-72 animate-pulse rounded-3xl bg-sand-2" />
        </div>
      }
    >
      <CheckoutPage />
    </Suspense>
  );
}
