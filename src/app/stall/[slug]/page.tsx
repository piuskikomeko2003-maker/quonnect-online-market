import { Suspense } from "react";
import { VendorStallPage } from "@/components/stall/VendorStallPage";
import { VENDORS } from "@/data/seed";

export function generateStaticParams() {
  return Object.values(VENDORS).map((vendor) => ({ slug: vendor.slug }));
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="h-56 animate-pulse rounded-3xl bg-sand-2" />
        </div>
      }
    >
      <VendorStallPage />
    </Suspense>
  );
}
