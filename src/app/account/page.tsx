import { Suspense } from "react";
import { AccountPage } from "@/components/account/AccountPage";

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
          <div className="h-64 animate-pulse rounded-3xl bg-sand-2" />
        </div>
      }
    >
      <AccountPage />
    </Suspense>
  );
}
