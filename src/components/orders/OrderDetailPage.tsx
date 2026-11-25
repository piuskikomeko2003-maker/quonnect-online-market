"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock3,
  Copy,
  Download,
  MapPin,
  MessageCircle,
  Package,
  ShieldCheck,
  ShoppingBag,
  Store,
  Truck,
  Wallet,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { ProductArt } from "@/components/market/ProductArt";
import {
  Badge,
  Button,
  EmptyState,
  Field,
  Modal,
  inputClass,
} from "@/components/ui/primitives";
import { formatUGX } from "@/lib/cart";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import { OrderStatus, VendorOrderGroup } from "@/types/market";

const STAGES: { id: OrderStatus; label: string; short: string }[] = [
  { id: "paid", label: "Paid · held in escrow", short: "Paid" },
  { id: "processing", label: "Packing & processing", short: "Packed" },
  { id: "dispatched", label: "Dispatched / in transit", short: "In transit" },
  { id: "delivered", label: "Delivered", short: "Delivered" },
  { id: "completed", label: "Completed · funds released", short: "Released" },
];

const STATUS_META: Record<OrderStatus, { label: string; tone: "teal" | "lime" | "amber" | "danger" | "neutral" }> = {
  pending_payment: { label: "Pending payment", tone: "neutral" },
  paid: { label: "Paid · escrow held", tone: "lime" },
  processing: { label: "Packing", tone: "teal" },
  dispatched: { label: "In transit", tone: "amber" },
  delivered: { label: "Delivered", tone: "teal" },
  completed: { label: "Completed", tone: "teal" },
  cancelled: { label: "Cancelled / refunded", tone: "danger" },
  disputed: { label: "Disputed · frozen", tone: "danger" },
};

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  paid: "Mark as packed",
  processing: "Mark as dispatched",
  dispatched: "Mark as delivered",
};

const CLAIM_REASONS = [
  "Item not as described",
  "Order never delivered",
  "Damaged on arrival",
  "Wrong item received",
  "Seller not responding",
];

export function OrderDetailPage() {
  const params = useParams<{ id: string }>();
  const {
    orders,
    claims,
    hydrated,
    getVendor,
    confirmDelivery,
    advanceGroup,
    openClaim,
    toggleWatch,
    watchlist,
  } = useMarket();

  const order = orders.find((o) => o.id === params.id);
  const isNew = useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get("new") === "1",
    () => false
  );
  const [claimGroup, setClaimGroup] = useState<VendorOrderGroup | null>(null);
  const [reason, setReason] = useState(CLAIM_REASONS[0]);
  const [detail, setDetail] = useState("");
  const [copied, setCopied] = useState(false);

  const escrowHeld = useMemo(
    () => (order ? order.groups.filter((g) => g.escrowHeld && g.status !== "cancelled").reduce((s, g) => s + g.payout, 0) : 0),
    [order]
  );
  const releasedTotal = useMemo(
    () => (order ? order.groups.filter((g) => g.status === "completed").reduce((s, g) => s + g.payout, 0) : 0),
    [order]
  );
  const commissionTotal = useMemo(
    () => (order ? order.groups.filter((g) => g.status !== "cancelled").reduce((s, g) => s + g.commission, 0) : 0),
    [order]
  );

  if (!hydrated) {
    return <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6"><div className="h-64 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Order not found"
          body="This order doesn't exist in your account yet. If you just checked out, open your orders list."
          action={<Button href="/orders">View all orders</Button>}
        />
      </div>
    );
  }

  const itemCount = order.groups.reduce((sum, g) => sum + g.items.reduce((s, i) => s + i.qty, 0), 0);
  const needsConfirm = order.groups.some((g) => g.status === "delivered" && g.escrowHeld);

  function submitClaim(e: React.FormEvent) {
    e.preventDefault();
    if (!claimGroup) return;
    openClaim(order!.id, claimGroup.vendorId, reason, detail);
    setClaimGroup(null);
    setDetail("");
  }

  function copyTracking(code: string) {
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
    if (typeof navigator !== "undefined" && navigator.clipboard) navigator.clipboard.writeText(code).catch(() => {});
  }

  return (
    <div>
      <div className="border-b border-line bg-[#FFFFFF]">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6">
          <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
            <Link href="/" className="hover:text-teal-900">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <Link href="/orders" className="hover:text-teal-900">Orders</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-ink">{order.id}</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <h1 className="font-display text-2xl font-semibold text-teal-950 sm:text-3xl">Order {order.id}</h1>
                <Badge tone={STATUS_META[order.groups[0].status]?.tone ?? "neutral"}>
                  {order.groups.length > 1 ? `${order.groups.length} stalls` : STATUS_META[order.groups[0].status]?.label}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted">
                Placed {formatDate(order.createdAt)} · {itemCount} items · {order.paymentMethod}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Download className="h-3.5 w-3.5" /> Receipt
              </Button>
              <Button href="/search" variant="primary" size="sm">Buy again</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        {isNew && (
          <div className="mb-4 overflow-hidden rounded-2xl border border-teal-700/20 bg-teal-100/70">
            <div className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand text-white"><CheckCircle2 className="h-6 w-6" /></span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-teal-950">Payment held safely in escrow</p>
                <p className="text-[11px] leading-relaxed text-teal-900/75">
                  We&apos;ve notified {order.groups.length} {order.groups.length === 1 ? "stall" : "stalls"}. You&apos;ll get an SMS at every
                  status change. Confirm delivery at the end to release each seller&apos;s payout.
                </p>
              </div>
              <Badge tone="lime" className="border-teal-900/20 bg-white">{formatUGX(escrowHeld)} protected</Badge>
            </div>
            <div className="grid grid-cols-3 border-t border-teal-700/15 bg-white/50 text-center text-[9.5px] font-semibold text-teal-900">
              <div className="border-r border-teal-700/10 py-2">1. Seller packs</div>
              <div className="border-r border-teal-700/10 py-2">2. You receive</div>
              <div className="py-2">3. Escrow releases</div>
            </div>
          </div>
        )}

        {needsConfirm && (
          <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-lime bg-lime/20 p-4">
            <AlertTriangle className="h-5 w-5 shrink-0 text-[#7a5a10]" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-teal-950">Your order was delivered — please confirm</p>
              <p className="text-[10.5px] text-teal-900/75">Confirming releases each stall&apos;s payout. If something is wrong, open a claim instead and escrow stays frozen.</p>
            </div>
            <Button
              variant="dark"
              size="sm"
              onClick={() => {
                for (const group of order.groups) {
                  if (group.status === "delivered" && group.escrowHeld) confirmDelivery(order.id, group.vendorId);
                }
              }}
            >
              <Check className="h-3.5 w-3.5" /> Confirm all deliveries
            </Button>
          </div>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-[1fr_320px]">
          <div className="space-y-4">
            {/* OVERALL PROGRESS */}
            <section className="card-surface p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-teal-950">Order journey</h2>
                <span className="flex items-center gap-1 text-[10px] font-semibold text-teal-700">
                  <ShieldCheck className="h-3 w-3" /> Protection until {formatDate(order.protectionUntil)}
                </span>
              </div>
              <div className="flex items-start">
                {STAGES.map((stage, i) => {
                  const groupStatuses = order.groups.map((g) => g.status);
                  const indexes = groupStatuses
                    .map((s) => STAGES.findIndex((st) => st.id === s))
                    .filter((idx) => idx >= 0);
                  const currentIndex = indexes.length ? Math.min(...indexes) : 0;
                  const done = currentIndex > i || currentIndex === i;
                  const isCurrent = currentIndex === i;
                  return (
                    <div key={stage.id} className="flex flex-1 flex-col items-center">
                      <div className="flex w-full items-center">
                        <div className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : currentIndex >= i ? "bg-teal-700" : "bg-line")} />
                        <span
                          className={cn(
                            "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[10px] font-bold",
                            done ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-muted",
                            isCurrent && "ring-4 ring-teal-100"
                          )}
                        >
                          {done ? <Check className="h-3.5 w-3.5" /> : i + 1}
                        </span>
                        <div className={cn("h-0.5 flex-1", i === STAGES.length - 1 ? "bg-transparent" : currentIndex > i ? "bg-teal-700" : "bg-line")} />
                      </div>
                      <p className={cn("mt-1.5 hidden text-center text-[9px] font-bold sm:block", done ? "text-teal-900" : "text-muted")}>{stage.short}</p>
                    </div>
                  );
                })}
              </div>
              <p className="mt-2 text-center text-[10px] text-muted sm:hidden">
                {STAGES[Math.max(0, Math.min(STAGES.length - 1, Math.min(...order.groups.map((g) => STAGES.findIndex((s) => s.id === g.status)).filter((i) => i >= 0))))]?.label}
              </p>

              <div className="mt-4 rounded-xl bg-sand p-3">
                <p className="mb-2 text-[9.5px] font-bold uppercase tracking-wider text-muted">Latest updates</p>
                <div className="space-y-2">
                  {[...order.timeline].slice(-4).reverse().map((event, i) => (
                    <div key={`${event.at}-${i}`} className="flex gap-2.5">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-700" />
                      <div className="min-w-0">
                        <p className="text-[10.5px] font-semibold text-ink">{event.note}</p>
                        <p className="text-[9px] text-muted">{timeAgo(event.at)} · {new Date(event.at).toLocaleTimeString("en-UG", { hour: "2-digit", minute: "2-digit" })}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* VENDOR GROUPS */}
            {order.groups.map((group) => {
              const vendor = getVendor(group.vendorId);
              const groupClaim = claims.find((c) => c.orderId === order.id && c.vendorId === group.vendorId);
              const isPickup = group.deliveryMethod === "pickup";
              return (
                <section key={group.vendorId} className="overflow-hidden rounded-2xl border border-line bg-[#FFFFFF]">
                  <div className="flex flex-wrap items-center gap-2.5 border-b border-line bg-sand/50 px-4 py-3">
                    <Link href={`/stall/${vendor?.slug}`} className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ backgroundColor: vendor?.avatarBg }}>
                        {vendor?.initials}
                      </span>
                      <span>
                        <span className="flex items-center gap-1 text-xs font-bold text-teal-950 hover:underline">
                          {group.vendorName} {vendor?.verified && <BadgeCheck className="h-3 w-3 text-teal-500" />}
                        </span>
                        <span className="block text-[9px] text-muted">Stall · {vendor?.city}</span>
                      </span>
                    </Link>
                    <Badge tone={STATUS_META[group.status]?.tone ?? "neutral"} className="ml-auto">
                      {STATUS_META[group.status]?.label ?? group.status}
                    </Badge>
                    <span className="text-[10px] font-bold text-teal-950">{formatUGX(group.subtotal + group.deliveryFee - group.discount)}</span>
                  </div>

                  <div className="divide-y divide-line/60">
                    {group.items.map((item) => (
                      <div key={`${item.productId}-${item.size ?? ""}-${item.color ?? ""}`} className="flex items-center gap-3 px-4 py-3">
                        <Link href={`/product/${item.productId}`} className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl text-lg" style={{ backgroundColor: item.bg }}>
                          <ProductArt name={item.name} image={item.image} />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link href={`/product/${item.productId}`} className="line-clamp-1 text-[11.5px] font-bold text-ink hover:text-teal-900">{item.name}</Link>
                          <p className="text-[9.5px] text-muted">
                            Qty {item.qty}{item.size ? ` · ${item.size}` : ""}{item.color ? ` · ${item.color}` : ""}
                          </p>
                          <button
                            onClick={() => toggleWatch(item.productId)}
                            className={cn(
                              "mt-1 flex items-center gap-1 text-[9px] font-semibold",
                              watchlist.includes(item.productId) ? "text-danger" : "text-teal-700 hover:underline"
                            )}
                          >
                            <ShoppingBag className="h-2.5 w-2.5" /> {watchlist.includes(item.productId) ? "In watchlist" : "Buy again / watch"}
                          </button>
                        </div>
                        <p className="text-[11px] font-bold text-teal-950">{formatUGX(item.unitPrice * item.qty)}</p>
                      </div>
                    ))}
                  </div>

                  {/* pickup / tracking */}
                  {isPickup ? (
                    <div className="border-t border-line bg-teal-950 p-4 text-white">
                      <div className="flex flex-wrap items-center gap-4">
                        <PickupCode code={group.pickupCode ?? "QM-PICK-0000"} />
                        <div className="min-w-0 flex-1">
                          <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-lime"><MapPin className="h-3 w-3" /> Market Day pickup pass</p>
                          <p className="mt-1 text-sm font-semibold">{group.vendorName} stall · Lugogo Grounds</p>
                          <p className="mt-0.5 text-[10px] leading-relaxed text-white/60">
                            Show this QR code and PIN at the stall. The seller scans it, hands over your items, and the
                            escrow release is triggered.
                          </p>
                          <div className="mt-2 flex items-center gap-2">
                            <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-sm font-bold tracking-widest text-lime">{group.pickupCode}</span>
                            <button onClick={() => copyTracking(group.pickupCode ?? "")} className="rounded-lg bg-white/10 p-1.5 text-white/70 hover:bg-white/20">
                              {copied ? <Check className="h-3.5 w-3.5 text-lime" /> : <Copy className="h-3.5 w-3.5" />}
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 border-t border-line bg-sand/60 px-4 py-3">
                      <Truck className="h-4 w-4 text-teal-700" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[10.5px] font-bold text-ink">{group.courier ?? "Quonnect courier"} · {group.trackingCode ?? "Awaiting tracking"}</p>
                        <p className="text-[9.5px] text-muted">{group.deliveryMethod === "boda" ? "Same-city boda dispatch · 60–90 mins" : "Nationwide courier · 1–3 days"}</p>
                      </div>
                      {group.trackingCode && (
                        <button onClick={() => copyTracking(group.trackingCode!)} className="flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-[9.5px] font-bold text-teal-900">
                          {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />} Copy tracking
                        </button>
                      )}
                    </div>
                  )}

                  {/* escrow split */}
                  <div className="border-t border-line px-4 py-3">
                    <p className="mb-2 flex items-center gap-1.5 text-[9.5px] font-bold uppercase tracking-wider text-muted">
                      <Wallet className="h-3 w-3" /> Payment split for this stall
                    </p>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[10px] sm:grid-cols-4">
                      <div><p className="text-muted">Items</p><p className="font-bold text-ink">{formatUGX(group.subtotal)}</p></div>
                      <div><p className="text-muted">Delivery</p><p className="font-bold text-ink">{group.deliveryFee === 0 ? "Free" : formatUGX(group.deliveryFee)}</p></div>
                      <div><p className="text-muted">Platform fee (8%)</p><p className="font-bold text-ink">−{formatUGX(group.commission)}</p></div>
                      <div><p className="text-muted">Seller payout</p><p className="font-bold text-teal-800">{formatUGX(group.payout)}</p></div>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-teal-100/60 px-2.5 py-2 text-[9.5px] font-semibold text-teal-900">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      {group.escrowHeld
                        ? `${formatUGX(group.payout)} is held in escrow. It releases when you confirm delivery.`
                        : group.status === "completed"
                        ? `Released to ${group.vendorName}${group.releasedAt ? ` on ${formatDate(group.releasedAt)}` : ""}.`
                        : "This hold has been closed."}
                    </div>
                  </div>

                  {groupClaim && (
                    <div className="border-t border-danger/20 bg-danger/5 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-[10px] font-bold text-danger"><AlertTriangle className="h-3.5 w-3.5" /> Buyer protection claim · {groupClaim.status}</p>
                      <p className="mt-0.5 text-[9.5px] text-muted">{groupClaim.reason} — {groupClaim.detail}</p>
                    </div>
                  )}

                  {/* actions */}
                  <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-4 py-3">
                    {group.status === "delivered" && group.escrowHeld && (
                      <Button variant="lime" size="sm" onClick={() => confirmDelivery(order.id, group.vendorId)}>
                        <CheckCircle2 className="h-3.5 w-3.5" /> Confirm delivery & release
                      </Button>
                    )}
                    {["paid", "processing", "dispatched"].includes(group.status) && NEXT_LABEL[group.status] && (
                      <button
                        onClick={() => advanceGroup(order.id, group.vendorId, group.status === "paid" ? "processing" : group.status === "processing" ? "dispatched" : "delivered")}
                        className="rounded-lg border border-dashed border-teal-700/40 bg-teal-100/30 px-2.5 py-1.5 text-[9.5px] font-bold text-teal-800 hover:bg-teal-100"
                        title="Prototype control — in production the seller advances this from their hub"
                      >
                        Demo: {NEXT_LABEL[group.status]}
                      </button>
                    )}
                    {!["completed", "cancelled", "disputed"].includes(group.status) && (
                      <button onClick={() => setClaimGroup(group)} className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-[9.5px] font-bold text-muted hover:border-danger/40 hover:text-danger">
                        <AlertTriangle className="mr-1 inline h-3 w-3" /> Open a claim
                      </button>
                    )}
                    <Link href={`/stall/${vendor?.slug}`} className="ml-auto flex items-center gap-1 text-[9.5px] font-bold text-teal-700 hover:underline">
                      <Store className="h-3 w-3" /> Visit stall
                    </Link>
                  </div>
                </section>
              );
            })}

            <div className="flex items-start gap-2 rounded-2xl border border-line bg-sand px-4 py-3 text-[10.5px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <p>
                <strong className="text-ink">How escrow works:</strong> when you paid, Quonnect captured the full
                amount but did not pay any seller. Each vendor&apos;s share is calculated separately (items +
                delivery − commission) and released only when you confirm that stall&apos;s delivery. If a claim is
                opened, that share freezes immediately.
              </p>
            </div>
          </div>

          {/* SIDEBAR */}
          <aside className="space-y-3 lg:sticky lg:top-32">
            <div className="rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted">Escrow summary</h3>
              <div className="mt-2 flex items-end justify-between">
                <span className="text-[11px] font-semibold text-ink">Still held</span>
                <span className="font-display text-2xl font-semibold text-teal-950">{formatUGX(escrowHeld)}</span>
              </div>
              <div className="mt-2 space-y-1 border-t border-line pt-2 text-[10px]">
                <div className="flex justify-between text-muted"><span>Order total</span><span className="font-semibold text-ink">{formatUGX(order.total)}</span></div>
                <div className="flex justify-between text-muted"><span>Held in escrow</span><span className="font-semibold text-ink">{formatUGX(escrowHeld)}</span></div>
                <div className="flex justify-between text-muted"><span>Released to sellers</span><span className="font-semibold text-ink">{formatUGX(releasedTotal)}</span></div>
                <div className="flex justify-between text-muted"><span>Platform fee (8%)</span><span className="font-semibold text-ink">{formatUGX(commissionTotal)}</span></div>
                <div className="flex justify-between text-muted"><span>Stalls</span><span className="font-semibold text-ink">{order.groups.length}</span></div>
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted">Delivery address</h3>
              <p className="mt-2 text-[11px] font-bold text-ink">{order.address?.recipient ?? order.buyerName}</p>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted">
                {order.address ? `${order.address.line1}, ${order.address.city}, ${order.address.region}` : "Market Day pickup only"}
                <br />{order.buyerPhone}
              </p>
              <p className="mt-2 flex items-center gap-1 text-[9.5px] font-semibold text-teal-700"><MapPin className="h-3 w-3" /> {order.groups.some((g) => g.deliveryMethod === "pickup") ? "Includes Market Day pickup" : "Home delivery"}</p>
            </div>

            <div className="rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted">Payment</h3>
              <p className="mt-2 flex items-center gap-1.5 text-[11px] font-bold text-ink"><Wallet className="h-3.5 w-3.5 text-teal-700" /> {order.paymentMethod}</p>
              <p className="mt-0.5 text-[9.5px] text-muted">Charged once at checkout · split per stall on release.</p>
              <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-lime/20 px-2 py-1.5 text-[9px] font-bold text-teal-900">
                <ShieldCheck className="h-3 w-3" /> PCI-DSS · 3-D Secure
              </div>
            </div>

            <div className="rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted">Need help?</h3>
              <div className="mt-2 space-y-1.5">
                {[
                  { icon: <MessageCircle className="h-3.5 w-3.5" />, label: "Message the seller", href: `/stall/${getVendor(order.groups[0].vendorId)?.slug}` },
                  { icon: <ShieldCheck className="h-3.5 w-3.5" />, label: "Buyer protection policy", href: "/account?tab=claims" },
                  { icon: <Clock3 className="h-3.5 w-3.5" />, label: "Delivery & pickup help", href: "/sell#delivery" },
                ].map((item) => (
                  <Link key={item.label} href={item.href} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[10px] font-semibold text-muted hover:bg-sand hover:text-teal-900">
                    <span className="text-teal-700">{item.icon}</span> {item.label}
                  </Link>
                ))}
              </div>
            </div>

            <Button href="/orders" variant="ghost" size="sm" full className="border border-line bg-white">
              <ArrowLeft className="h-3.5 w-3.5" /> All orders
            </Button>
          </aside>
        </div>
      </div>

      <Modal
        open={Boolean(claimGroup)}
        onClose={() => setClaimGroup(null)}
        title="Open a buyer protection claim"
        subtitle="Escrow freezes immediately. Our resolution team reviews within 24 hours and may ask for photos."
      >
        <form onSubmit={submitClaim} className="space-y-3">
          <div className="rounded-xl border border-line bg-sand p-3 text-[10.5px]">
            <p className="font-bold text-ink">{claimGroup?.vendorName}</p>
            <p className="text-muted">{claimGroup?.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
            <p className="mt-1 font-bold text-teal-900">{formatUGX((claimGroup?.subtotal ?? 0) + (claimGroup?.deliveryFee ?? 0))} protected</p>
          </div>
          <Field label="What went wrong?">
            <select value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass}>
              {CLAIM_REASONS.map((r) => <option key={r}>{r}</option>)}
            </select>
          </Field>
          <Field label="Tell us more" hint="Include dates, rider details and any photos you can share.">
            <textarea value={detail} onChange={(e) => setDetail(e.target.value)} rows={3} className={inputClass} required placeholder="Describe what happened…" />
          </Field>
          <div className="rounded-xl bg-danger/5 p-3 text-[10px] leading-relaxed text-danger">
            <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
            Only open a claim if the item is genuinely missing, damaged or not as described. False claims can suspend your account.
          </div>
          <Button type="submit" variant="danger" size="lg" full>Freeze escrow & submit claim</Button>
        </form>
      </Modal>
    </div>
  );
}

function PickupCode({ code }: { code: string }) {
  const cells = useMemo(() => {
    const seed = code.split("").reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
    return Array.from({ length: 49 }, (_, i) => (seed * (i + 3) + i * 7) % 5 < 2);
  }, [code]);
  return (
    <div className="grid h-24 w-24 shrink-0 grid-cols-7 gap-0.5 rounded-lg bg-white p-1.5">
      {cells.map((filled, i) => (
        <span key={i} className={cn("rounded-[1px]", filled ? "bg-teal-950" : "bg-transparent")} />
      ))}
    </div>
  );
}
