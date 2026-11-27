"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  CreditCard,
  Landmark,
  Lock,
  MapPin,
  Package,
  Plus,
  ShieldCheck,
  Smartphone,
  Tag,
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
import { PaymentBadges } from "@/components/ui/PaymentBadges";
import {
  deliveryFeeFor,
  deliveryLabel,
  discountFor,
  formatUGX,
  methodAvailable,
} from "@/lib/cart";
import { cn } from "@/lib/utils";
import { Address, DeliveryMethod, OrderDraft } from "@/types/market";

const PAYMENT_METHODS = [
  { id: "MTN Mobile Money", label: "MTN Mobile Money", sub: "Approve the prompt on your phone", icon: Smartphone, accent: "#F5C542" },
  { id: "Airtel Money", label: "Airtel Money", sub: "Approve the prompt on your phone", icon: Wallet, accent: "#D94A3D" },
  { id: "Card", label: "Visa / Mastercard", sub: "Secure 3-D Secure checkout", icon: CreditCard, accent: "#1F3A5F" },
  { id: "Bank transfer", label: "Bank transfer", sub: "Centenary, Stanbic, DFCU", icon: Landmark, accent: "#171717" },
];

export function CheckoutPage() {
  const router = useRouter();
  const params = useSearchParams();
  const {
    cartGroups,
    allVendors,
    getProduct,
    addresses,
    user,
    promos,
    checkoutVendorIds,
    placeOrder,
    addAddress,
    hydrated,
    pushToast,
  } = useMarket();

  const [addressId, setAddressId] = useState<string>(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "");
  const [addOpen, setAddOpen] = useState(false);
  const [newAddress, setNewAddress] = useState<Omit<Address, "id">>({
    label: "Home",
    recipient: user.name,
    phone: user.phone,
    line1: "",
    city: "Kampala",
    region: "Central",
  });
  const [payment, setPayment] = useState("MTN Mobile Money");
  const [momoNumber, setMomoNumber] = useState(user.phone);
  const [buyerName, setBuyerName] = useState(user.name);
  const [buyerPhone, setBuyerPhone] = useState(user.phone);
  const [accepted, setAccepted] = useState(true);
  const [notes, setNotes] = useState("");
  const [placing, setPlacing] = useState(false);

  const vendorParam = params.get("vendors");
  const requestedIds = vendorParam
    ? vendorParam.split(",")
    : checkoutVendorIds.length > 0
    ? checkoutVendorIds
    : Array.from(cartGroups.keys());

  const groups = useMemo(
    () =>
      requestedIds
        .map((id) => ({ id, lines: cartGroups.get(id) ?? [] }))
        .filter((g) => g.lines.length > 0),
    [requestedIds, cartGroups]
  );

  const draft = useMemo<OrderDraft>(() => {
    const fulfillment: Record<string, DeliveryMethod> = {};
    const promoMap: Record<string, string> = {};
    for (const group of groups) {
      const fromQuery = params.get(`fulfill.${group.id}`) as DeliveryMethod | null;
      const products = group.lines.map((l) => getProduct(l.productId));
      const fallback: DeliveryMethod = products.every((p) => methodAvailable(p, "pickup"))
        ? "pickup"
        : products.every((p) => methodAvailable(p, "boda"))
        ? "boda"
        : "shipping";
      fulfillment[group.id] = fromQuery ?? fallback;
      const promoCode = params.get(`promo.${group.id}`);
      if (promoCode) promoMap[group.id] = promoCode;
    }
    return { vendorIds: groups.map((g) => g.id), fulfillment, promos: promoMap };
  }, [groups, params, getProduct]);

  const [fulfillment, setFulfillment] = useState<Record<string, DeliveryMethod>>({});
  const [promoEdits, setPromoEdits] = useState<Record<string, string>>({});

  const rows = useMemo(
    () =>
      groups.map((group) => {
        const vendor = allVendors[group.id];
        const products = group.lines.map((l) => getProduct(l.productId));
        const method = fulfillment[group.id] ?? draft.fulfillment[group.id];
        const promoCode = (promoEdits[group.id] ?? draft.promos[group.id] ?? "").toUpperCase();
        const promo = promos.find((p) => p.vendorId === group.id && p.code === promoCode);
        const subtotal = group.lines.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
        const deliveryFee = deliveryFeeFor(group.lines, products, method);
        const discount = discountFor(subtotal, promo);
        return { ...group, vendor, products, method, promo, subtotal, deliveryFee, discount, total: subtotal + deliveryFee - discount };
      }),
    [groups, allVendors, getProduct, fulfillment, draft, promoEdits, promos]
  );

  const totals = useMemo(() => {
    const subtotal = rows.reduce((sum, r) => sum + r.subtotal, 0);
    const deliveryFee = rows.reduce((sum, r) => sum + r.deliveryFee, 0);
    const discount = rows.reduce((sum, r) => sum + r.discount, 0);
    return { subtotal, deliveryFee, discount, total: subtotal + deliveryFee - discount };
  }, [rows]);

  const selectedAddress = addresses.find((a) => a.id === addressId) ?? null;
  const allPickup = rows.length > 0 && rows.every((r) => r.method === "pickup");
  const effectivePayment = payment === "MTN Mobile Money" || payment === "Airtel Money" ? `${payment} · ${momoNumber}` : payment;

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="h-72 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  if (groups.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title="Nothing to check out"
          body="Your selected stalls have no items. Go back to your cart and choose the items you want to pay for."
          action={<Button href="/cart">Back to cart</Button>}
        />
      </div>
    );
  }

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!accepted) return;
    setPlacing(true);
    try {
      const orderId = await placeOrder({
        vendorIds: rows.map((r) => r.id),
        fulfillment: Object.fromEntries(rows.map((r) => [r.id, r.method])),
        promos: Object.fromEntries(rows.filter((r) => r.promo).map((r) => [r.id, r.promo!.code])),
        address: selectedAddress,
        paymentMethod: effectivePayment,
        buyerName,
        buyerPhone,
      });
      setTimeout(() => router.push(`/orders/${orderId}?new=1`), 400);
    } catch (cause) {
      pushToast("Checkout failed", cause instanceof Error ? cause.message : "Try again", "error");
      setPlacing(false);
    }
  }

  async function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    const id = await addAddress(newAddress);
    setAddressId(id);
    setAddOpen(false);
    setNewAddress({ label: "Home", recipient: buyerName, phone: buyerPhone, line1: "", city: "Kampala", region: "Central" });
  }

  return (
    <div>
      <div className="border-b border-line bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
          <nav className="mb-3 flex flex-wrap items-center gap-1.5 text-[11px] text-muted">
            <Link href="/cart" className="flex items-center gap-1 hover:text-teal-900"><ArrowLeft className="h-3 w-3" /> Cart</Link>
            <ChevronRight className="h-3 w-3" />
            <span className="font-semibold text-ink">Checkout</span>
            <ChevronRight className="h-3 w-3" />
            <span>Escrow</span>
          </nav>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] font-extrabold tracking-tight text-navy">Secure checkout</h1>
              <p className="mt-1 text-xs text-muted">Paying for {rows.length} {rows.length === 1 ? "stall" : "stalls"} in one protected transaction.</p>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-teal-700/20 bg-teal-100 px-3 py-1.5 text-[10px] font-bold text-teal-900">
              <Lock className="h-3 w-3" /> 256-bit secure · escrow protected
            </div>
          </div>
        </div>
      </div>

      <form onSubmit={handlePlaceOrder} className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid items-start gap-5 lg:grid-cols-[1fr_360px]">
          <div className="space-y-4">
            {/* CONTACT */}
            <section className="card-surface p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-teal-950">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">1</span>
                  Contact details
                </h2>
                {user.role !== "guest" && <Badge tone="teal"><BadgeCheck className="h-3 w-3" /> Signed in</Badge>}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Full name">
                  <input value={buyerName} onChange={(e) => setBuyerName(e.target.value)} className={inputClass} required />
                </Field>
                <Field label="Phone for delivery updates" hint="We'll send SMS at each status change.">
                  <input value={buyerPhone} onChange={(e) => setBuyerPhone(e.target.value)} className={inputClass} required />
                </Field>
              </div>
            </section>

            {/* ADDRESS */}
            <section className="card-surface p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-teal-950">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">2</span>
                  Delivery address
                </h2>
                <button type="button" onClick={() => setAddOpen(true)} className="flex items-center gap-1 text-[10.5px] font-bold text-teal-700 hover:underline">
                  <Plus className="h-3 w-3" /> Add address
                </button>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {addresses.map((address) => (
                  <button
                    type="button"
                    key={address.id}
                    onClick={() => setAddressId(address.id)}
                    className={cn(
                      "relative flex items-start gap-2.5 rounded-xl border p-3 text-left transition",
                      addressId === address.id ? "border-teal-700 bg-teal-100/40" : "border-line bg-white hover:border-teal-500"
                    )}
                  >
                    <span className={cn("mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border", addressId === address.id ? "border-teal-900 bg-teal-900" : "border-line")}>
                      {addressId === address.id && <Check className="h-2.5 w-2.5 text-white" />}
                    </span>
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 text-[11px] font-bold text-ink">
                        {address.label}
                        {address.isDefault && <Badge tone="lime" className="px-1.5 py-0.5 text-[8px]">Default</Badge>}
                      </span>
                      <span className="mt-0.5 block text-[10px] leading-relaxed text-muted">
                        {address.line1}, {address.city}<br />{address.phone}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
              {allPickup && (
                <div className="mt-2 flex items-start gap-2 rounded-xl bg-lime/15 px-3 py-2.5 text-[10.5px] leading-relaxed text-teal-900">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  Every stall you selected is set to <strong>Market Day pickup</strong>. Your address is only used for receipts and as a fallback contact.
                </div>
              )}
            </section>

            {/* PER STALL */}
            <section className="card-surface p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-teal-950">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">3</span>
                  Review by stall
                </h2>
                <Link href="/cart" className="text-[10.5px] font-bold text-teal-700 hover:underline">Edit cart</Link>
              </div>

              <div className="space-y-3">
                {rows.map((row) => {
                  const vendor = row.vendor;
                  return (
                    <div key={row.id} className="overflow-hidden rounded-xl border border-line">
                      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-sand/60 px-3 py-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: vendor?.avatarBg }}>
                          {vendor?.initials}
                        </span>
                        <div>
                          <p className="text-[11px] font-bold text-teal-950">{vendor?.name}</p>
                          <p className="text-[9px] text-muted">{row.lines.length} items · {vendor?.city}</p>
                        </div>
                        <span className="ml-auto flex items-center gap-1 text-[9px] font-bold text-teal-700">
                          <ShieldCheck className="h-3 w-3" /> Escrow protected
                        </span>
                      </div>
                      <div className="space-y-1.5 p-3">
                        {row.lines.map((line) => {
                          const product = getProduct(line.productId);
                          return (
                            <div key={line.key} className="flex items-center gap-2.5">
                              <span className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-lg text-sm" style={{ backgroundColor: product?.bg }}>
                                <ProductArt name={product?.name} image={product?.image} />
                              </span>
                              <div className="min-w-0 flex-1">
                                <p className="line-clamp-1 text-[10.5px] font-semibold text-ink">{product?.name}</p>
                                <p className="text-[9px] text-muted">
                                  Qty {line.qty}{line.size ? ` · ${line.size}` : ""}{line.color ? ` · ${line.color}` : ""}
                                </p>
                              </div>
                              <p className="text-[10.5px] font-bold text-teal-950">{formatUGX(line.unitPrice * line.qty)}</p>
                            </div>
                          );
                        })}
                      </div>
                      <div className="border-t border-line/70 bg-white px-3 py-2.5">
                        <p className="mb-1.5 text-[9px] font-bold uppercase tracking-wider text-muted">Fulfilment for this stall</p>
                        <div className="grid gap-1.5 sm:grid-cols-3">
                          {(["pickup", "boda", "shipping"] as DeliveryMethod[]).map((method) => {
                            const available = row.products.every((p) => methodAvailable(p, method));
                            if (!available) return null;
                            const fee = method === "pickup" ? 0 : Math.max(...row.products.map((p) => (method === "boda" ? p?.delivery.boda ?? 0 : p?.delivery.shipping ?? 0)));
                            return (
                              <button
                                type="button"
                                key={method}
                                onClick={() => setFulfillment((prev) => ({ ...prev, [row.id]: method }))}
                                className={cn(
                                  "flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[9.5px] font-bold transition",
                                  row.method === method ? "border-teal-700 bg-teal-100" : "border-line bg-white text-muted hover:border-teal-500"
                                )}
                              >
                                {method === "pickup" ? <MapPin className="h-3 w-3" /> : method === "boda" ? <Truck className="h-3 w-3" /> : <Package className="h-3 w-3" />}
                                <span className="min-w-0 flex-1 truncate">{deliveryLabel(method)}</span>
                                <span>{fee === 0 ? "Free" : formatUGX(fee)}</span>
                              </button>
                            );
                          })}
                        </div>
                        <div className="mt-2 flex items-center justify-between border-t border-line/60 pt-2 text-[10.5px]">
                          <span className="flex items-center gap-1 text-muted">
                            <Tag className="h-3 w-3" />
                            {row.promo ? (
                              <span className="font-bold text-teal-800">{row.promo.code} · −{formatUGX(row.discount)}</span>
                            ) : (
                              <input
                                value={promoEdits[row.id] ?? draft.promos[row.id] ?? ""}
                                onChange={(e) => setPromoEdits((prev) => ({ ...prev, [row.id]: e.target.value.toUpperCase() }))}
                                placeholder="Promo code"
                                className="w-28 rounded border border-line px-1.5 py-1 text-[9.5px] uppercase outline-none"
                              />
                            )}
                          </span>
                          <span className="font-bold text-teal-950">Stall total {formatUGX(row.total)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <Field label="Note for the sellers (optional)">
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Please call when the rider arrives. I'll collect the basket at Stall B12."
                  className={inputClass}
                />
              </Field>
            </section>

            {/* PAYMENT */}
            <section className="card-surface p-4 sm:p-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-teal-950">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">4</span>
                  Payment method
                </h2>
                <Badge tone="teal"><Lock className="h-3 w-3" /> Held in escrow</Badge>
              </div>
              <PaymentBadges className="mb-3" />
              <div className="grid gap-2 sm:grid-cols-2">
                {PAYMENT_METHODS.map((method) => {
                  const Icon = method.icon;
                  return (
                    <button
                      type="button"
                      key={method.id}
                      onClick={() => setPayment(method.id)}
                      className={cn(
                        "flex items-center gap-2.5 rounded-xl border p-3 text-left transition",
                        payment === method.id ? "border-teal-700 bg-teal-100/40" : "border-line bg-white hover:border-teal-500"
                      )}
                    >
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg text-white" style={{ backgroundColor: method.accent }}>
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold text-ink">{method.label}</span>
                        <span className="block text-[9px] text-muted">{method.sub}</span>
                      </span>
                      <span className={cn("flex h-4 w-4 items-center justify-center rounded-full border", payment === method.id ? "border-teal-900 bg-teal-900" : "border-line")}>
                        {payment === method.id && <Check className="h-2.5 w-2.5 text-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              {(payment === "MTN Mobile Money" || payment === "Airtel Money") && (
                <div className="mt-3">
                  <Field label="Mobile money number" hint="You'll receive a prompt to approve this payment.">
                    <input value={momoNumber} onChange={(e) => setMomoNumber(e.target.value)} className={inputClass} required />
                  </Field>
                </div>
              )}

              <div className="mt-3 rounded-xl border border-teal-700/15 bg-teal-100/60 p-3">
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-teal-950"><ShieldCheck className="h-3.5 w-3.5 text-teal-700" /> Your money is protected</p>
                <p className="mt-1 text-[10px] leading-relaxed text-teal-900/80">
                  We hold {formatUGX(totals.total)} in escrow. Sellers see the order but no money moves until you
                  confirm delivery — or 48 hours after a tracked delivery with no dispute. Each stall is paid
                  separately after the platform commission is deducted.
                </p>
              </div>
            </section>
          </div>

          {/* SUMMARY */}
          <aside className="lg:sticky lg:top-32">
            <div className="overflow-hidden rounded-2xl border border-line bg-[#FFFFFF]">
              <div className="border-b border-line bg-teal-950 px-4 py-3 text-white">
                <p className="text-[10px] font-bold uppercase tracking-wider text-lime">Escrow checkout</p>
                <p className="mt-0.5 text-xs text-white/65">{rows.length} stalls · {rows.reduce((sum, r) => sum + r.lines.reduce((s, l) => s + l.qty, 0), 0)} items</p>
              </div>
              <div className="space-y-2 p-4 text-xs">
                <div className="flex justify-between text-muted"><span>Items</span><span className="font-semibold text-ink">{formatUGX(totals.subtotal)}</span></div>
                <div className="flex justify-between text-muted"><span>Delivery</span><span className="font-semibold text-ink">{totals.deliveryFee === 0 ? "Free" : formatUGX(totals.deliveryFee)}</span></div>
                {totals.discount > 0 && <div className="flex justify-between text-teal-700"><span>Promo discounts</span><span className="font-semibold">−{formatUGX(totals.discount)}</span></div>}
                <div className="flex justify-between text-muted"><span>Buyer protection</span><span className="font-semibold text-teal-700">Included</span></div>
                <div className="mt-2 flex items-end justify-between border-t border-line pt-3">
                  <span className="text-[11px] font-bold text-ink">Total to hold in escrow</span>
                  <span className="font-display text-2xl font-semibold text-teal-950">{formatUGX(totals.total)}</span>
                </div>

                <div className="mt-2 space-y-2">
                  {rows.map((row) => (
                    <div key={row.id} className="flex items-center justify-between rounded-lg bg-sand px-2.5 py-1.5 text-[9.5px]">
                      <span className="truncate font-semibold text-teal-900">{row.vendor?.name}</span>
                      <span className="font-bold text-ink">{formatUGX(row.total)}</span>
                    </div>
                  ))}
                </div>

                <label className="mt-2 flex cursor-pointer items-start gap-2 rounded-lg bg-sand px-2.5 py-2 text-[9.5px] leading-relaxed text-muted">
                  <input type="checkbox" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} className="mt-0.5 h-3.5 w-3.5 accent-teal-900" required />
                  <span>
                    I agree to the marketplace terms and understand funds are held in escrow until delivery is
                    confirmed. Perishable items are covered only if not as described.
                  </span>
                </label>

                <Button type="submit" variant="primary" size="lg" full disabled={!accepted || placing} className="bg-cta-dark font-extrabold hover:bg-cta-dark-hover">
                  {placing ? "Holding payment…" : <><Lock className="h-4 w-4" /> Pay {formatUGX(totals.total)}</>}
                </Button>
                <p className="flex items-center justify-center gap-1 text-center text-[9px] text-muted">
                  <Lock className="h-2.5 w-2.5" /> You will not be charged twice. One payment, split per stall.
                </p>
              </div>
            </div>

            <div className="mt-3 space-y-2 rounded-2xl border border-line bg-[#FFFFFF] p-4">
              {[
                { icon: ShieldCheck, title: "Escrow held", body: "Money leaves your account but waits with Quonnect." },
                { icon: Truck, title: "Sellers fulfil", body: "Each stall packs, dispatches or prepares pickup separately." },
                { icon: CheckCircle2, title: "You confirm", body: "On delivery, each seller is paid automatically." },
              ].map((step, i) => (
                <div key={step.title} className="flex gap-2.5">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700"><step.icon className="h-3 w-3" /></span>
                  <div>
                    <p className="text-[10.5px] font-bold text-ink">{i + 1}. {step.title}</p>
                    <p className="text-[9.5px] leading-relaxed text-muted">{step.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>
        </div>
      </form>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add a delivery address" subtitle="Saved addresses make checkout faster next time.">
        <form onSubmit={saveAddress} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Label"><input value={newAddress.label} onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })} className={inputClass} required /></Field>
            <Field label="City"><input value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} className={inputClass} required /></Field>
          </div>
          <Field label="Recipient"><input value={newAddress.recipient} onChange={(e) => setNewAddress({ ...newAddress, recipient: e.target.value })} className={inputClass} required /></Field>
          <Field label="Phone"><input value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} className={inputClass} required /></Field>
          <Field label="Address line"><input value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} placeholder="Plot, street, area" className={inputClass} required /></Field>
          <Field label="Region"><input value={newAddress.region} onChange={(e) => setNewAddress({ ...newAddress, region: e.target.value })} className={inputClass} required /></Field>
          <Button type="submit" variant="primary" size="lg" full>Save address</Button>
        </form>
      </Modal>
    </div>
  );
}
