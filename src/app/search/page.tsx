import { Suspense } from "react";
import { SearchPage, SearchSkeleton } from "@/components/market/SearchPage";

export default function Page() {
  return (
    <Suspense fallback={<SearchSkeleton />}>
      <SearchPage />
    </Suspense>
  );
}
