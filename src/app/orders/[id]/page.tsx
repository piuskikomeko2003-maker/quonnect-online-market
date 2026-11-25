import { Suspense } from "react";
import { OrderDetailPage } from "@/components/orders/OrderDetailPage";
import { SEED_ORDERS } from "@/data/seed";

export function generateStaticParams() {
  return SEED_ORDERS.map((order) => ({ id: order.id }));
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          <div className="h-64 animate-pulse rounded-3xl bg-sand-2" />
        </div>
      }
    >
      <OrderDetailPage />
    </Suspense>
  );
}
