import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Mobile-money trust badges shown beside the cart and at checkout.
 * Text-first marks keep them crisp at small sizes and avoid shipping logos.
 */
export function PaymentBadges({
  className,
  showLabel = true,
}: {
  className?: string;
  showLabel?: boolean;
}) {
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {showLabel && (
        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-muted">
          <ShieldCheck className="h-3 w-3 text-brand" /> Pay with
        </span>
      )}
      <span
        className="inline-flex items-center rounded-md bg-[#FFCC00] px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wide text-[#1F1F1F] shadow-sm"
        aria-label="MTN Mobile Money accepted"
      >
        MTN MoMo
      </span>
      <span
        className="inline-flex items-center rounded-md bg-[#E40000] px-2 py-1 text-[9.5px] font-extrabold uppercase tracking-wide text-white shadow-sm"
        aria-label="Airtel Money accepted"
      >
        Airtel Money
      </span>
    </div>
  );
}
