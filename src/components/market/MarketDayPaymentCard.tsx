"use client";

import { useState } from "react";
import { Check, Copy, Phone, ShieldCheck, Store, User } from "lucide-react";
import { MARKET_DAY_EVENT } from "@/lib/market-day-event";

function CopyableRow({
  icon,
  label,
  value,
  copyValue,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  copyValue?: string;
}) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    if (!copyValue) return;
    try {
      await navigator.clipboard.writeText(copyValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-b-0">
      <div className="flex min-w-0 items-start gap-2.5">
        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
          {icon}
        </span>
        <div className="min-w-0">
          <p className="text-[9.5px] font-bold uppercase tracking-[0.14em] text-muted">{label}</p>
          <p className="truncate text-[12.5px] font-semibold text-navy">{value}</p>
        </div>
      </div>
      {copyValue && (
        <button
          type="button"
          onClick={copy}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold text-muted transition hover:border-teal-700 hover:text-teal-700"
        >
          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
          {copied ? "Copied" : "Copy"}
        </button>
      )}
    </div>
  );
}

export function MarketDayPaymentCard() {
  const isPending = MARKET_DAY_EVENT.momoNumber === MARKET_DAY_EVENT.tbc;

  return (
    <div className="rounded-2xl border border-line bg-white p-4 shadow-card sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
            <Store className="h-4 w-4" />
          </span>
          <div>
            <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-brand">Stall payment</p>
            <p className="text-[13px] font-bold text-navy">Pay to secure your place</p>
          </div>
        </div>
        {isPending && (
          <span className="rounded-full bg-amber/15 px-2 py-1 text-[9px] font-bold uppercase tracking-wide text-[#8A6100]">
            Pending
          </span>
        )}
      </div>

      <div className="mt-3">
        <CopyableRow
          icon={<Store className="h-3.5 w-3.5" />}
          label="Stall fee"
          value={MARKET_DAY_EVENT.stallFee}
        />
        <CopyableRow
          icon={<User className="h-3.5 w-3.5" />}
          label="Merchant name"
          value={MARKET_DAY_EVENT.merchantName}
        />
        <CopyableRow
          icon={<Phone className="h-3.5 w-3.5" />}
          label="MTN / Airtel number"
          value={MARKET_DAY_EVENT.momoNumber}
          copyValue={isPending ? undefined : MARKET_DAY_EVENT.momoNumber}
        />
        <CopyableRow
          icon={<ShieldCheck className="h-3.5 w-3.5" />}
          label="Payment reference"
          value={MARKET_DAY_EVENT.paymentReferenceHint}
        />
      </div>

      <div className="mt-3 rounded-xl bg-teal-950 px-3.5 py-3 text-white">
        <p className="text-[9px] font-bold uppercase tracking-[0.16em] text-lime">After paying</p>
        <p className="mt-1 text-[11px] leading-relaxed text-white/75">
          Send the payment message or transaction ID to the event team on WhatsApp
          {" "}
          <span className="font-semibold text-white">{MARKET_DAY_EVENT.whatsappNumber}</span>.
          We verify it, then send your stall registration link.
        </p>
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-[9.5px] leading-relaxed text-muted">
        <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" />
        Quonnect will never ask for your mobile money PIN or a screenshot of your PIN.
        Pay only to the number shown on this page.
      </p>
    </div>
  );
}
