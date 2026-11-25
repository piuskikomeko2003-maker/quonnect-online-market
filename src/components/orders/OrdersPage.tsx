"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight,
  Clock3,
  MapPin,
  Package,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";
import { formatUGX } from "@/lib/cart";
import { formatDate } from "@/lib/utils";
import { ProductArt } from "@/components/market/ProductArt";
import { cn } from "@/lib/utils";
import { Order, OrderStatus } from "@/types/market";

const STATUS_COPY: Record<OrderStatus, { label: string; tone: "teal" | "lime" | "amber" | "danger" | "neutral"; hint: string }> = {
  pending_payment: { label: "Pending payment", tone: "neutral", hint: "Waiting for payment confirmation." },
  paid: { label: "Paid · escrow held", tone: "lime", hint: "Funds are safely held by Quonnect." },
  processing: { label: "Packing", tone: "teal", hint: "The seller is preparing your items." },
  dispatched: { label: "In transit", tone: "amber", hint: "On the way to you or your pickup point." },
  delivered: { label: "Delivered", tone: "teal", hint: "Confirm delivery to release escrow." },
  completed: { label: "Completed", tone: "teal", hint: "Escrow released to the seller." },
  cancelled: { label: "Cancelled", tone: "danger", hint: "Refunded or cancelled." },
  disputed: { label: "Disputed", tone: "danger", hint: "Escrow frozen while we review." },
};

function overallStatus(order: Order): OrderStatus {
  const statuses = order.groups.map((g) => g.status);
  if (statuses.every((s) => s === "completed")) return "completed";
  if (statuses.some((s) => s === "disputed")) return "disputed";
  if (statuses.every((s) => s === "cancelled")) return "cancelled";
  if (statuses.every((s) => s === "delivered")) return "delivered";
  if (statuses.some((s) => s === "dispatched")) return "dispatched";
  if (statuses.some((s) => s === "processing")) return "processing";
  if (statuses.some((s) => s === "paid")) return "paid";
  return statuses[0] ?? "paid";
}

const FILTERS = [
  { id: "all", label: "All orders" },
  { id: "active", label: "Active" },
  { id: "confirm", label: "To confirm" },
  { id: "completed", label: "Completed" },
  { id: "claims", label: "Claims" },
];

export function OrdersPage() {
  const { orders, claims, hydrated } = useMarket();
  const [filter, setFilter] = useState("all");

  const filtered = useMemo(() => {
    return orders.filter((order) => {
      const status = overallStatus(order);
      if (filter === "all") return true;
      if (filter === "active") return ["paid", "processing", "dispatched", "delivered"].includes(status);
      if (filter === "confirm") return order.groups.some((g) => g.status === "delivered" && g.escrowHeld);
      if (filter === "completed") return status === "completed";
      if (filter === "claims") return claims.some((c) => c.orderId === order.id);
      return true;
    });
  }, [orders, claims, filter]);

  const escrowHeld = orders.reduce(
    (sum, order) => sum + order.groups.filter((g) => g.escrowHeld && g.status !== "cancelled").reduce((s, g) => s + g.payout, 0),
    0
  );
  const toConfirm = orders.filter((o) => o.groups.some((g) => g.status === "delivered" && g.escrowHeld)).length;

  return (
    <div>
      <div className="border-b border-line bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
          <nav className="mb-2 flex items-center gap-1.5 text-[11px] text-muted">
            <Link href="/" className="hover:text-teal-900">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-ink">Orders</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] font-extrabold tracking-tight text-navy">Your orders & escrow</h1>
              <p className="mt-1 text-xs text-muted">Every order, every stall, every shilling tracked.</p>
            </div>
            <Button href="/search" variant="outline" size="sm">Continue shopping</Button>
          </div>

          <div className="mt-4 grid gap-2 sm:grid-cols-3">
            <div className="rounded-2xl border border-line bg-teal-950 p-3.5 text-white">
              <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wide text-lime"><ShieldCheck className="h-3 w-3" /> Held in escrow</p>
              <p className="mt-1 font-display text-2xl font-semibold">{hydrated ? formatUGX(escrowHeld) : "—"}</p>
              <p className="text-[9.5px] text-white/55">Released only after you confirm delivery</p>
            </div>
            <div className="rounded-2xl border border-line bg-[#FFFFFF] p-3.5">
              <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wide text-muted"><Package className="h-3 w-3" /> Active orders</p>
              <p className="mt-1 font-display text-2xl font-semibold text-teal-950">{orders.filter((o) => !["completed", "cancelled"].includes(overallStatus(o))).length}</p>
              <p className="text-[9.5px] text-muted">Across {new Set(orders.flatMap((o) => o.groups.map((g) => g.vendorId))).size} stalls</p>
            </div>
            <div className="rounded-2xl border border-line bg-[#FFFFFF] p-3.5">
              <p className="flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wide text-muted"><CheckCircle2 className="h-3 w-3" /> Awaiting your confirmation</p>
              <p className="mt-1 font-display text-2xl font-semibold text-teal-950">{toConfirm}</p>
              <p className="text-[9.5px] text-muted">{toConfirm > 0 ? "Confirm to release seller funds" : "You're all caught up"}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <div className="no-scrollbar mb-4 flex gap-1.5 overflow-x-auto">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[11px] font-bold transition",
                filter === f.id ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-ink hover:border-teal-500"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        {!hydrated ? (
          <div className="space-y-3">
            {[1, 2].map((i) => <div key={i} className="h-40 animate-pulse rounded-2xl bg-sand-2" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Package className="h-6 w-6" />}
            title="No orders in this view"
            body="When you buy from one or more stalls, every order and escrow status will appear here."
            action={<Button href="/search">Browse the market</Button>}
          />
        ) : (
          <div className="space-y-3">
            {filtered.map((order) => {
              const status = overallStatus(order);
              const copy = STATUS_COPY[status];
              const itemCount = order.groups.reduce((sum, g) => sum + g.items.reduce((s, i) => s + i.qty, 0), 0);
              const needsConfirm = order.groups.some((g) => g.status === "delivered" && g.escrowHeld);
              return (
                <article key={order.id} className="overflow-hidden rounded-2xl border border-line bg-[#FFFFFF]">
                  <div className="flex flex-wrap items-center gap-2 border-b border-line bg-sand/50 px-4 py-2.5">
                    <span className="font-mono text-[11px] font-bold text-teal-950">{order.id}</span>
                    <span className="text-[10px] text-muted">Placed {formatDate(order.createdAt)}</span>
                    <Badge tone={copy.tone} className="ml-auto">{copy.label}</Badge>
                    <span className="text-[10px] font-bold text-teal-900">{formatUGX(order.total)}</span>
                  </div>

                  <div className="flex flex-wrap items-start gap-4 p-4">
                    <div className="flex shrink-0 -space-x-2">
                      {order.groups.slice(0, 4).map((group) => (
                        <span key={group.vendorId} className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl border-2 border-[#FFFFFF] text-lg" style={{ backgroundColor: group.items[0]?.bg }}>
                          <ProductArt name={group.items[0]?.name} image={group.items[0]?.image} />
                        </span>
                      ))}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-ink">
                        {itemCount} {itemCount === 1 ? "item" : "items"} from {order.groups.length} {order.groups.length === 1 ? "stall" : "stalls"}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {order.groups.map((group) => (
                          <span key={group.vendorId} className="rounded-full bg-sand px-2 py-1 text-[9.5px] font-semibold text-muted">
                            {group.vendorName} · {STATUS_COPY[group.status]?.label ?? group.status}
                          </span>
                        ))}
                      </div>
                      <p className="mt-1.5 flex items-center gap-1 text-[10px] text-muted">
                        {order.groups[0]?.deliveryMethod === "pickup" ? <MapPin className="h-3 w-3" /> : <Truck className="h-3 w-3" />}
                        {order.groups[0]?.deliveryMethod === "pickup" ? "Market Day pickup" : order.groups[0]?.deliveryMethod === "boda" ? "Boda dispatch" : "Nationwide courier"}
                        {order.groups[0]?.trackingCode && <> · {order.groups[0].trackingCode}</>}
                        {order.groups[0]?.pickupCode && <> · PIN {order.groups[0].pickupCode.slice(-4)}</>}
                      </p>
                    </div>
                    <div className="flex w-full flex-col gap-1.5 sm:w-auto sm:items-end">
                      {needsConfirm && (
                        <Button href={`/orders/${order.id}`} variant="lime" size="sm" className="w-full sm:w-auto">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Confirm delivery
                        </Button>
                      )}
                      <Button href={`/orders/${order.id}`} variant={needsConfirm ? "ghost" : "primary"} size="sm" className={cn("w-full sm:w-auto", needsConfirm && "border border-line bg-white text-teal-900")}>
                        Track order <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 border-t border-line/70 px-4 py-2 text-[9.5px] text-muted">
                    <span className="flex items-center gap-1"><ShieldCheck className="h-3 w-3 text-teal-700" /> {order.groups.filter((g) => g.escrowHeld).length} escrow holds active</span>
                    <span className="flex items-center gap-1"><Clock3 className="h-3 w-3" /> Protection until {formatDate(order.protectionUntil)}</span>
                    <span className="flex items-center gap-1"><Wallet className="h-3 w-3" /> {order.paymentMethod}</span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
