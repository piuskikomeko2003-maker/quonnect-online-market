import { Suspense } from "react";
import { ProductPage } from "@/components/product/ProductPage";
import { PRODUCTS } from "@/data/seed";

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ id: product.id }));
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="aspect-square animate-pulse rounded-3xl bg-sand-2" />
            <div className="space-y-3">
              <div className="h-6 w-1/3 animate-pulse rounded bg-sand-2" />
              <div className="h-10 w-3/4 animate-pulse rounded bg-sand-2" />
              <div className="h-24 animate-pulse rounded bg-sand-2" />
            </div>
          </div>
        </div>
      }
    >
      <ProductPage />
    </Suspense>
  );
}
