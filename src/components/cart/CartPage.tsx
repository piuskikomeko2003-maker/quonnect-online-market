"use client";

import { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChevronRight,
  Info,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Tag,
  Truck,
  Trash2,
  X,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { ProductArt } from "@/components/market/ProductArt";
import { Badge, Button, EmptyState } from "@/components/ui/primitives";
import {
  deliveryLabel,
  formatUGX,
  groupTotals,
  methodAvailable,
} from "@/lib/cart";
import { cn } from "@/lib/utils";
import { CartLine, DeliveryMethod, PromoCode } from "@/types/market";

const METHOD_ICONS: Record<DeliveryMethod, React.ReactNode> = {
  pickup: <MapPin className="h-3.5 w-3.5" />,
  boda: <Truck className="h-3.5 w-3.5" />,
  shipping: <Package className="h-3.5 w-3.5" />,
};

export function CartPage() {
  const router = useRouter();
  const {
    cart,
    cartGroups,
    allVendors,
    getProduct,
    hydrated,
    setQty,
    removeLine,
    promos,
    following,
    toggleFollow,
    setCheckoutVendorIds,
    pushToast,
    totalCartQty,
  } = useMarket();

  const [deselected, setDeselected] = useState<string[]>([]);
  const [delivery, setDelivery] = useState<Record<string, DeliveryMethod>>({});
  const [promoInput, setPromoInput] = useState<Record<string, string>>({});
  const [appliedPromos, setAppliedPromos] = useState<Record<string, PromoCode>>({});
  const [promoError, setPromoError] = useState<Record<string, string>>({});

  const vendorGroups = useMemo(() => Array.from(cartGroups.entries()), [cartGroups]);

  const defaultMethod = useCallback(
    (lines: CartLine[]): DeliveryMethod => {
      const products = lines.map((l) => getProduct(l.productId));
      if (products.every((p) => methodAvailable(p, "pickup"))) return "pickup";
      if (products.every((p) => methodAvailable(p, "boda"))) return "boda";
      return "shipping";
    },
    [getProduct]
  );

  const summary = useMemo(() => {
    let subtotal = 0;
    let deliveryFees = 0;
    let discounts = 0;
    let count = 0;
    const selectedVendorIds: string[] = [];
    for (const [vendorId, lines] of vendorGroups) {
      if (deselected.includes(vendorId)) continue;
      selectedVendorIds.push(vendorId);
      const method = delivery[vendorId] ?? defaultMethod(lines);
      const products = lines.map((l) => getProduct(l.productId));
      const totals = groupTotals(lines, products, method, appliedPromos[vendorId], 0.08);
      subtotal += totals.subtotal;
      deliveryFees += totals.deliveryFee;
      discounts += totals.discount;
      count += lines.reduce((sum, l) => sum + l.qty, 0);
    }
    return {
      subtotal,
      deliveryFees,
      discounts,
      total: subtotal + deliveryFees - discounts,
      count,
      selectedVendorIds,
      stalls: selectedVendorIds.length,
    };
  }, [vendorGroups, deselected, delivery, appliedPromos, getProduct, defaultMethod]);

  function applyPromo(vendorId: string) {
    const code = (promoInput[vendorId] ?? "").trim().toUpperCase();
    if (!code) return;
    const promo = promos.find((p) => p.vendorId === vendorId && p.code === code);
    if (!promo) {
      setPromoError((prev) => ({ ...prev, [vendorId]: "That code isn't valid for this stall." }));
      return;
    }
    const lines = cartGroups.get(vendorId) ?? [];
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
    if (subtotal < promo.minSpend) {
      setPromoError((prev) => ({
        ...prev,
        [vendorId]: `Spend ${formatUGX(promo.minSpend)} at this stall to use ${promo.code}.`,
      }));
      return;
    }
    setAppliedPromos((prev) => ({ ...prev, [vendorId]: promo }));
    setPromoError((prev) => ({ ...prev, [vendorId]: "" }));
    pushToast("Promo applied", `${promo.code} · ${promo.percent}% off ${allVendors[vendorId]?.name ?? "this stall"}.`);
  }

  function removePromo(vendorId: string) {
    setAppliedPromos((prev) => {
      const next = { ...prev };
      delete next[vendorId];
      return next;
    });
    setPromoInput((prev) => ({ ...prev, [vendorId]: "" }));
  }

  function toggleVendor(vendorId: string) {
    setDeselected((prev) =>
      prev.includes(vendorId) ? prev.filter((id) => id !== vendorId) : [...prev, vendorId]
    );
  }

  function goToCheckout(vendorIds: string[]) {
    if (vendorIds.length === 0) return;
    const params = new URLSearchParams();
    params.set("vendors", vendorIds.join(","));
    for (const id of vendorIds) {
      const lines = cartGroups.get(id) ?? [];
      params.set(`fulfill.${id}`, delivery[id] ?? defaultMethod(lines));
      if (appliedPromos[id]) params.set(`promo.${id}`, appliedPromos[id].code);
    }
    setCheckoutVendorIds(vendorIds);
    router.push(`/checkout?${params.toString()}`);
  }

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="h-64 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  if (cart.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your market basket is empty"
          body="Browse every stall and add items from as many vendors as you like. You still pay once, with escrow protection on every item."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button href="/search" variant="primary" size="lg">Start shopping</Button>
              <Button href="/search?deal=market-day" variant="outline" size="lg">See Market Day deals</Button>
            </div>
          }
        />
      </div>
    );
  }

  const allSelected = vendorGroups.every(([id]) => !deselected.includes(id));

  return (
    <div>
      <div className="border-b border-line bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <nav className="mb-2 flex items-center gap-1.5 text-[11px] text-muted">
            <Link href="/" className="hover:text-teal-900">Home</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-ink">Cart</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] font-extrabold tracking-tight text-navy">Your market basket</h1>
              <p className="mt-1 text-xs text-muted">
                {totalCartQty} items from {vendorGroups.length} {vendorGroups.length === 1 ? "stall" : "stalls"} · one secure checkout
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-line bg-sand px-3 py-1.5 text-[10px] font-bold text-teal-900">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-700" /> Escrow protected
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex items-center justify-between rounded-2xl border border-line bg-teal-100/50 px-4 py-3">
          <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-teal-950">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={() => setDeselected(allSelected ? vendorGroups.map(([id]) => id) : [])}
              className="h-4 w-4 accent-teal-900"
            />
            Select all {vendorGroups.length} stalls
          </label>
          <button
            onClick={() => setDeselected(vendorGroups.map(([id]) => id))}
            className="text-[10.5px] font-bold text-teal-700 hover:underline"
          >
            Clear selection
          </button>
        </div>

        <div className="grid items-start gap-5 lg:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            {vendorGroups.map(([vendorId, lines]) => {
              const vendor = allVendors[vendorId];
              const selected = !deselected.includes(vendorId);
              const method = delivery[vendorId] ?? defaultMethod(lines);
              const products = lines.map((l) => getProduct(l.productId));
              const totals = groupTotals(lines, products, method, appliedPromos[vendorId], 0.08);
              const isFollowing = following.includes(vendorId);
              const vendorPromos = promos.filter((p) => p.vendorId === vendorId);

              return (
                <section
                  key={vendorId}
                  className={cn(
                    "overflow-hidden rounded-2xl border bg-[#FFFFFF] transition",
                    selected ? "border-line" : "border-line/60 opacity-60"
                  )}
                >
                  <div className="flex flex-wrap items-center gap-2.5 border-b border-line bg-sand/60 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleVendor(vendorId)}
                      className="h-4 w-4 accent-teal-900"
                      aria-label={`Select ${vendor?.name}`}
                    />
                    <Link href={`/stall/${vendor?.slug}`} className="flex items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full text-[9px] font-bold text-white" style={{ backgroundColor: vendor?.avatarBg }}>
                        {vendor?.initials}
                      </span>
                      <span>
                        <span className="flex items-center gap-1 text-xs font-bold text-teal-950 hover:underline">
                          {vendor?.name} {vendor?.verified && <BadgeCheck className="h-3 w-3 text-teal-500" />}
                        </span>
                        <span className="block text-[9.5px] text-muted">
                          Stall · {vendor?.city} · {lines.length} {lines.length === 1 ? "item" : "items"}
                        </span>
                      </span>
                    </Link>
                    <div className="ml-auto flex items-center gap-2">
                      <button
                        onClick={() => toggleFollow(vendorId)}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[9.5px] font-bold transition",
                          isFollowing ? "border-teal-700 bg-teal-100 text-teal-900" : "border-line text-teal-900 hover:border-teal-500"
                        )}
                      >
                        {isFollowing ? "Following" : "+ Follow"}
                      </button>
                      <Badge tone="teal" className="hidden sm:inline-flex"><ShieldCheck className="h-2.5 w-2.5" /> Escrow</Badge>
                    </div>
                  </div>

                  <div className="divide-y divide-line/60">
                    {lines.map((line) => {
                      const product = getProduct(line.productId);
                      if (!product) return null;
                      return (
                        <div key={line.key} className="flex gap-3 px-4 py-3.5">
                          <Link href={`/product/${product.id}`} className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl text-2xl" style={{ backgroundColor: product.bg }}>
                            <ProductArt name={product.name} image={product.image} />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link href={`/product/${product.id}`} className="line-clamp-2 text-xs font-bold leading-snug text-ink hover:text-teal-900">
                              {product.name}
                            </Link>
                            <p className="mt-0.5 text-[10px] text-muted">
                              {line.size ? `Size: ${line.size}` : ""}{line.size && line.color ? " · " : ""}{line.color ? `Colour: ${line.color}` : ""}
                              {!line.size && !line.color ? product.condition : ""}
                            </p>
                            {line.offerId && <Badge tone="lime" className="mt-1"><Tag className="h-2.5 w-2.5" /> Negotiated price</Badge>}
                            <div className="mt-1 flex items-center gap-2">
                              <p className="text-sm font-extrabold text-teal-950">{formatUGX(line.unitPrice)}</p>
                              {line.unitPrice < product.priceNum && (
                                <span className="text-[10px] text-muted line-through">{formatUGX(product.priceNum)}</span>
                              )}
                            </div>
                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="flex items-center rounded-md border border-line bg-white">
                                <button onClick={() => setQty(line.key, line.qty - 1)} className="px-2 py-1 text-muted hover:text-teal-900" aria-label="Decrease">
                                  <Minus className="h-3 w-3" />
                                </button>
                                <span className="min-w-6 text-center text-[11px] font-bold">{line.qty}</span>
                                <button onClick={() => setQty(line.key, Math.min(product.stock, line.qty + 1))} className="px-2 py-1 text-muted hover:text-teal-900" aria-label="Increase">
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <span className="text-[9.5px] text-muted">{product.stock} in stock</span>
                              <button onClick={() => removeLine(line.key)} className="ml-1 flex items-center gap-1 text-[9.5px] font-semibold text-muted hover:text-danger">
                                <Trash2 className="h-3 w-3" /> Remove
                              </button>
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-[9px] uppercase tracking-wide text-muted">Line total</p>
                            <p className="text-sm font-extrabold text-teal-950">{formatUGX(line.unitPrice * line.qty)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Delivery + promo */}
                  <div className="border-t border-line bg-sand/30 px-4 py-3.5">
                    <p className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted">
                      <Truck className="h-3 w-3" /> Delivery for this stall
                    </p>
                    <div className="grid gap-1.5 sm:grid-cols-3">
                      {(["pickup", "boda", "shipping"] as DeliveryMethod[]).map((m) => {
                        const available = products.every((p) => methodAvailable(p, m));
                        if (!available) return null;
                        const fee = m === "pickup" ? 0 : Math.max(...products.map((p) => (m === "boda" ? p?.delivery.boda ?? 0 : p?.delivery.shipping ?? 0)));
                        return (
                          <button
                            key={m}
                            onClick={() => setDelivery((prev) => ({ ...prev, [vendorId]: m }))}
                            className={cn(
                              "flex items-center gap-2 rounded-xl border px-3 py-2 text-left transition",
                              method === m ? "border-teal-700 bg-teal-100/70" : "border-line bg-white hover:border-teal-500"
                            )}
                          >
                            <span className={cn("flex h-6 w-6 items-center justify-center rounded-full", method === m ? "bg-teal-900 text-white" : "bg-sand text-teal-700")}>
                              {METHOD_ICONS[m]}
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[10.5px] font-bold text-ink">{deliveryLabel(m)}</span>
                              <span className="block text-[9px] text-muted">{m === "pickup" ? "QR + PIN at stall" : m === "boda" ? "Same city, same day" : "1–3 days"}</span>
                            </span>
                            <span className="text-[10.5px] font-bold text-teal-900">{fee === 0 ? "Free" : formatUGX(fee)}</span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {appliedPromos[vendorId] ? (
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-lime bg-lime/20 px-2.5 py-1.5 text-[10.5px] font-bold text-teal-950">
                          <Tag className="h-3 w-3" /> {appliedPromos[vendorId].code} applied · −{formatUGX(totals.discount)}
                          <button onClick={() => removePromo(vendorId)} aria-label="Remove promo"><X className="h-3 w-3" /></button>
                        </span>
                      ) : (
                        <>
                          <div className="flex items-center gap-1.5 rounded-lg border border-line bg-white px-2 py-1">
                            <Tag className="h-3 w-3 text-muted" />
                            <input
                              value={promoInput[vendorId] ?? ""}
                              onChange={(e) => setPromoInput((prev) => ({ ...prev, [vendorId]: e.target.value.toUpperCase() }))}
                              placeholder="Stall promo code"
                              className="w-32 bg-transparent text-[10.5px] font-semibold uppercase outline-none placeholder:normal-case placeholder:text-muted/60"
                            />
                            <button onClick={() => applyPromo(vendorId)} className="rounded bg-teal-900 px-2 py-1 text-[9.5px] font-bold text-white">Apply</button>
                          </div>
                          {vendorPromos[0] && (
                            <button
                              onClick={() => { setPromoInput((prev) => ({ ...prev, [vendorId]: vendorPromos[0].code })); }}
                              className="text-[9.5px] font-semibold text-teal-700 hover:underline"
                            >
                              Try {vendorPromos[0].code} · {vendorPromos[0].percent}% off
                            </button>
                          )}
                        </>
                      )}
                      {promoError[vendorId] && <span className="text-[9.5px] font-semibold text-danger">{promoError[vendorId]}</span>}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3">
                    <div className="text-[10.5px] text-muted">
                      Items {formatUGX(totals.subtotal)} · Delivery {totals.deliveryFee === 0 ? "Free" : formatUGX(totals.deliveryFee)}
                      {totals.discount > 0 && <> · Promo −{formatUGX(totals.discount)}</>}
                      <span className="ml-2 text-sm font-extrabold text-teal-950">{formatUGX(totals.total)}</span>
                    </div>
                    <button
                      onClick={() => goToCheckout([vendorId])}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-900 px-3 py-2 text-[10.5px] font-bold text-teal-900 transition hover:bg-teal-900 hover:text-white"
                    >
                      Checkout this stall <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </section>
              );
            })}

            <div className="flex items-start gap-2 rounded-2xl border border-line bg-sand px-4 py-3 text-[11px] leading-relaxed text-muted">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <p>
                <strong className="text-ink">One cart, many stalls.</strong> Items stay grouped by seller so each
                stall sets its own delivery fee and promo. Pay for everything at once, or check out a single
                stall — either way each seller is paid separately from escrow after delivery.
              </p>
            </div>
          </div>

          {/* SUMMARY */}
          <aside className="lg:sticky lg:top-32">
            <div className="overflow-hidden rounded-2xl border border-line bg-[#FFFFFF]">
              <div className="border-b border-line bg-teal-950 px-4 py-3 text-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-lime">Order summary</p>
                <p className="mt-0.5 text-xs text-white/65">{summary.stalls} of {vendorGroups.length} stalls selected · {summary.count} items</p>
              </div>
              <div className="space-y-2 p-4 text-xs">
                <div className="flex justify-between text-muted"><span>Items subtotal</span><span className="font-semibold text-ink">{formatUGX(summary.subtotal)}</span></div>
                <div className="flex justify-between text-muted"><span>Delivery (per stall)</span><span className="font-semibold text-ink">{summary.deliveryFees === 0 ? "Free" : formatUGX(summary.deliveryFees)}</span></div>
                {summary.discounts > 0 && (
                  <div className="flex justify-between text-teal-700"><span>Stall promos</span><span className="font-semibold">−{formatUGX(summary.discounts)}</span></div>
                )}
                <div className="flex justify-between text-muted"><span>Buyer protection</span><span className="font-semibold text-teal-700">Included</span></div>
                <div className="flex justify-between text-muted"><span>Platform fee</span><span className="font-semibold text-teal-700">Paid by seller</span></div>
                <div className="mt-2 flex items-end justify-between border-t border-line pt-3">
                  <span className="text-[11px] font-bold text-ink">Total to pay</span>
                  <span className="font-display text-2xl font-semibold text-teal-950">{formatUGX(summary.total)}</span>
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  full
                  disabled={summary.stalls === 0}
                  onClick={() => goToCheckout(summary.selectedVendorIds)}
                  className="mt-1 font-extrabold"
                >
                  <ShieldCheck className="h-4 w-4" /> Checkout {summary.stalls} {summary.stalls === 1 ? "stall" : "stalls"}
                </Button>
                <p className="text-center text-[9.5px] leading-relaxed text-muted">
                  Funds are held in escrow and split automatically per stall after delivery.
                </p>
                <div className="flex items-center justify-center gap-2 pt-1 opacity-70">
                  <span className="rounded-md border border-line px-2 py-1 text-[8.5px] font-bold">MTN MoMo</span>
                  <span className="rounded-md border border-line px-2 py-1 text-[8.5px] font-bold">Airtel</span>
                  <span className="rounded-md border border-line px-2 py-1 text-[8.5px] font-bold">VISA</span>
                  <span className="rounded-md border border-line px-2 py-1 text-[8.5px] font-bold">Cash</span>
                </div>
              </div>
            </div>

            <div className="mt-3 rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal-950"><ShieldCheck className="h-3.5 w-3.5 text-teal-700" /> Quonnect Buyer Protection</p>
              <ul className="mt-2 space-y-1.5 text-[10px] leading-relaxed text-muted">
                {["Money held until delivery is confirmed", "Full refund if an item never arrives", "14 days to report not-as-described", "Escrow frozen during any claim"].map((line) => (
                  <li key={line} className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" /> {line}</li>
                ))}
              </ul>
            </div>

            <div className="mt-3 rounded-2xl border border-line bg-[#FFFFFF] p-4">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal-950"><Sparkles className="h-3.5 w-3.5 text-teal-700" /> Pay per stall</p>
              <p className="mt-1 text-[10px] leading-relaxed text-muted">
                Need one item sooner? Use <strong className="text-ink">Checkout this stall</strong> on any group
                to create a separate escrow order for that vendor only.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
