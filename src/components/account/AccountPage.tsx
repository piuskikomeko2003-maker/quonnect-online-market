"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  BadgeCheck,
  Bell,
  ChevronRight,
  CreditCard,
  Heart,
  Home,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Send,
  ShieldCheck,
  Store,
  Tag,
  Trash2,
  Wallet,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { useAuthDialog } from "@/components/auth/AuthDialog";
import { ProductCard } from "@/components/market/ProductCard";
import { VendorCard } from "@/components/market/VendorCard";
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Field,
  Modal,
  inputClass,
} from "@/components/ui/primitives";
import { ProductArt } from "@/components/market/ProductArt";
import { formatUGX } from "@/lib/cart";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import { Address, OfferStatus } from "@/types/market";

const NAV = [
  { id: "overview", label: "Overview", icon: Home },
  { id: "orders", label: "Orders", icon: Package },
  { id: "watchlist", label: "Watchlist", icon: Heart },
  { id: "following", label: "Stalls followed", icon: Store },
  { id: "offers", label: "Offers", icon: Tag },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "claims", label: "Buyer protection", icon: ShieldCheck },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "messages", label: "Messages", icon: MessageCircle },
];

const OFFER_META: Record<OfferStatus, { label: string; tone: "teal" | "lime" | "amber" | "danger" | "neutral" }> = {
  pending: { label: "Awaiting seller", tone: "amber" },
  accepted: { label: "Accepted", tone: "lime" },
  countered: { label: "Counter-offer", tone: "teal" },
  declined: { label: "Declined", tone: "danger" },
};

export function AccountPage() {
  const router = useRouter();
  const { openAuth } = useAuthDialog();
  const params = useSearchParams();
  const active = params.get("tab") ?? "overview";
  const {
    user,
    orders,
    watchlist,
    following,
    offers,
    addresses,
    claims,
    notifications,
    messages,
    allProducts,
    allVendors,
    getProduct,
    getVendor,
    hydrated,
    addToCart,
    acceptCounter,
    removeAddress,
    setDefaultAddress,
    addAddress,
    markNotificationsRead,
    sendMessage,
  } = useMarket();

  const [addressOpen, setAddressOpen] = useState(false);
  const [newAddress, setNewAddress] = useState<Omit<Address, "id">>({
    label: "Home",
    recipient: user.name,
    phone: user.phone,
    line1: "",
    city: "Kampala",
    region: "Central",
  });
  const [threadId, setThreadId] = useState<string>(Object.keys(allVendors)[0]);
  const [chatText, setChatText] = useState("");

  const watchProducts = useMemo(
    () => watchlist.map((id) => getProduct(id)).filter(Boolean),
    [watchlist, getProduct]
  );
  const followedVendors = useMemo(
    () => following.map((id) => getVendor(id)).filter(Boolean),
    [following, getVendor]
  );
  const activeOrders = orders.filter((o) => o.groups.some((g) => !["completed", "cancelled"].includes(g.status)));
  const myOffers = useMemo(
    () => offers.filter((o) => o.buyerName.split(" ")[0].toLowerCase() === user.name.split(" ")[0].toLowerCase()),
    [offers, user.name]
  );
  const unread = notifications.filter((n) => !n.read).length;
  const threadMessages = messages.filter((m) => m.vendorId === threadId);
  const threadVendor = getVendor(threadId);

  function go(tab: string) {
    router.push(tab === "overview" ? "/account" : `/account?tab=${tab}`);
  }

  function saveAddress(e: React.FormEvent) {
    e.preventDefault();
    addAddress(newAddress);
    setAddressOpen(false);
    setNewAddress({ label: "Home", recipient: user.name, phone: user.phone, line1: "", city: "Kampala", region: "Central" });
  }

  function buyOffer(offerId: string, amount: number, productId: string) {
    const product = getProduct(productId);
    if (!product) return;
    addToCart(product, { unitPrice: amount, offerId });
    router.push("/cart");
  }

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6"><div className="h-64 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-teal-700">Buyer account</p>
          <h1 className="mt-1 font-display text-[32px] font-extrabold tracking-tight text-navy">Hi {user.name.split(" ")[0] || "there"}</h1>
          <p className="mt-1 text-xs text-muted">Your orders, saved stalls and protection in one place.</p>
        </div>
        {user.role === "guest" ? (
          <Button onClick={() => openAuth({ next: "/account" })}>Sign in</Button>
        ) : (
          <div className="flex items-center gap-2 rounded-full border border-line bg-white px-3 py-1.5">
            <BadgeCheck className="h-4 w-4 text-teal-500" />
            <span className="text-[10.5px] font-bold text-teal-900">Verified buyer · {user.phone}</span>
          </div>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-[230px_1fr]">
        {/* SIDEBAR */}
        <aside className="lg:sticky lg:top-32">
          <div className="card-surface overflow-hidden">
            <div className="bg-teal-950 p-4 text-white">
              <Avatar initials={user.name ? user.name.slice(0, 2).toUpperCase() : "Q"} bg="#171717" size="lg" />
              <p className="mt-2 text-sm font-bold">{user.name || "Guest shopper"}</p>
              <p className="text-[10px] text-white/55">{user.phone || "Sign in to save your details"}</p>
              <div className="mt-2 flex items-center gap-1 text-[9px] font-bold text-lime"><ShieldCheck className="h-3 w-3" /> Buyer protection active</div>
            </div>
            <nav className="p-2">
              {NAV.map((item) => {
                const count =
                  item.id === "orders" ? activeOrders.length :
                  item.id === "watchlist" ? watchlist.length :
                  item.id === "following" ? following.length :
                  item.id === "offers" ? myOffers.filter((o) => o.status === "pending" || o.status === "countered").length :
                  item.id === "notifications" ? unread :
                  item.id === "claims" ? claims.filter((c) => c.status !== "resolved" && c.status !== "refunded").length : 0;
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => go(item.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11.5px] font-semibold transition",
                      active === item.id ? "bg-teal-900 text-white" : "text-muted hover:bg-sand hover:text-teal-900"
                    )}
                  >
                    <Icon className={cn("h-4 w-4", active === item.id ? "text-lime" : "text-teal-700")} />
                    <span className="flex-1 text-left">{item.label}</span>
                    {count > 0 && (
                      <span className={cn("flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold", active === item.id ? "bg-lime text-teal-950" : "bg-sand-2 text-muted")}>
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-line p-3">
              <Link href="/sell/onboarding" className="flex items-center gap-1.5 rounded-lg bg-lime/25 px-2.5 py-2 text-[10.5px] font-bold text-teal-900 hover:bg-lime/40">
                <Store className="h-3.5 w-3.5" /> Open your own stall <ChevronRight className="ml-auto h-3 w-3" />
              </Link>
              <Link href="/account/security" className="mt-1.5 flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-[10.5px] font-bold text-muted hover:bg-sand">
                <ShieldCheck className="h-3.5 w-3.5" /> Security & password <ChevronRight className="ml-auto h-3 w-3" />
              </Link>
            </div>
          </div>
        </aside>

        {/* CONTENT */}
        <div className="min-w-0">
          {active === "overview" && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {[
                  { label: "Active orders", value: activeOrders.length, icon: Package },
                  { label: "Watchlist", value: watchlist.length, icon: Heart },
                  { label: "Stalls followed", value: following.length, icon: Store },
                  { label: "Open offers", value: myOffers.filter((o) => o.status === "pending" || o.status === "countered").length, icon: Tag },
                ].map((stat) => (
                  <div key={stat.label} className="card-surface p-3.5">
                    <stat.icon className="h-4 w-4 text-teal-700" />
                    <p className="mt-2 font-display text-2xl font-semibold text-teal-950">{stat.value}</p>
                    <p className="text-[9.5px] uppercase tracking-wide text-muted">{stat.label}</p>
                  </div>
                ))}
              </div>

              <div className="card-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-teal-950">Latest order</h2>
                  <button onClick={() => go("orders")} className="text-[10.5px] font-bold text-teal-700 hover:underline">All orders</button>
                </div>
                {orders[0] ? (
                  <Link href={`/orders/${orders[0].id}`} className="block rounded-xl border border-line p-3 transition hover:border-teal-500">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11px] font-bold text-teal-950">{orders[0].id}</span>
                      <Badge tone="teal">{orders[0].groups.length} {orders[0].groups.length === 1 ? "stall" : "stalls"}</Badge>
                      <span className="ml-auto text-[11px] font-bold text-teal-900">{formatUGX(orders[0].total)}</span>
                    </div>
                    <p className="mt-1 text-[10px] text-muted">
                      {orders[0].groups.map((g) => g.vendorName).join(" · ")} · placed {formatDate(orders[0].createdAt)}
                    </p>
                    <div className="mt-2 flex gap-1.5">
                      {orders[0].groups.map((g) => (
                        <span key={g.vendorId} className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg text-[10px]" style={{ backgroundColor: g.items[0]?.bg }}><ProductArt name={g.items[0]?.name} image={g.items[0]?.image} /></span>
                      ))}
                      <span className="ml-auto self-center text-[9.5px] font-bold text-teal-700">Track order →</span>
                    </div>
                  </Link>
                ) : (
                  <p className="text-xs text-muted">No orders yet. Your first escrow-protected order will appear here.</p>
                )}
              </div>

              <div className="card-surface p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="font-display text-lg font-semibold text-teal-950">Recommended for you</h2>
                  <Link href="/search" className="text-[10.5px] font-bold text-teal-700 hover:underline">Browse all</Link>
                </div>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {allProducts.filter((p) => p.trending).slice(0, 4).map((p) => (
                    <ProductCard key={p.id} product={p} compact />
                  ))}
                </div>
              </div>
            </div>
          )}

          {active === "orders" && (
            <div className="space-y-3">
              {orders.map((order) => (
                <Link key={order.id} href={`/orders/${order.id}`} className="card-surface block p-4 transition hover:border-teal-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] font-bold text-teal-950">{order.id}</span>
                    <span className="text-[10px] text-muted">{formatDate(order.createdAt)}</span>
                    <Badge tone="teal" className="ml-auto">{order.groups.length} stalls</Badge>
                    <span className="text-[11px] font-bold text-teal-900">{formatUGX(order.total)}</span>
                  </div>
                  <p className="mt-1 text-[10.5px] text-muted">{order.groups.map((g) => `${g.vendorName} (${g.status})`).join(" · ")}</p>
                </Link>
              ))}
              {orders.length === 0 && <EmptyState icon={<Package className="h-6 w-6" />} title="No orders yet" body="Start with a Market Day deal from any stall." action={<Button href="/search">Browse the market</Button>} />}
            </div>
          )}

          {active === "watchlist" && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-teal-950">Watching {watchProducts.length} items</h2>
                <Link href="/search" className="text-[10.5px] font-bold text-teal-700 hover:underline">Find more</Link>
              </div>
              {watchProducts.length === 0 ? (
                <EmptyState icon={<Heart className="h-6 w-6" />} title="Nothing on your watchlist" body="Tap the heart on any listing to save it here and get price-drop alerts." action={<Button href="/search">Find something to watch</Button>} />
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {watchProducts.map((p) => p && <ProductCard key={p.id} product={p} compact />)}
                </div>
              )}
            </div>
          )}

          {active === "following" && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-teal-950">Stalls you follow</h2>
                <Link href="/stalls" className="text-[10.5px] font-bold text-teal-700 hover:underline">Discover stalls</Link>
              </div>
              {followedVendors.length === 0 ? (
                <EmptyState icon={<Store className="h-6 w-6" />} title="You're not following any stalls" body="Follow a stall to see new drops and Market Day deals first." action={<Button href="/stalls">Browse stalls</Button>} />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {followedVendors.map((v) => v && (
                    <VendorCard key={v.id} vendor={v} productCount={allProducts.filter((p) => p.vendorId === v.id).length} />
                  ))}
                </div>
              )}
            </div>
          )}

          {active === "offers" && (
            <div>
              <h2 className="mb-1 font-display text-xl font-semibold text-teal-950">Your offers</h2>
              <p className="mb-4 text-xs text-muted">Negotiated prices are held for 24 hours after acceptance.</p>
              <div className="space-y-2.5">
                {myOffers.map((offer) => {
                  const product = getProduct(offer.productId);
                  const vendor = getVendor(offer.vendorId);
                  const meta = OFFER_META[offer.status];
                  return (
                    <div key={offer.id} className="card-surface flex flex-wrap items-center gap-3 p-3.5">
                      <span className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl text-lg" style={{ backgroundColor: product?.bg }}><ProductArt name={product?.name} image={product?.image} /></span>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-xs font-bold text-ink">{product?.name}</p>
                        <p className="text-[10px] text-muted">
                          {vendor?.name} · offered {formatUGX(offer.amount)}{" "}
                          <span className="text-[9px]">(list <span className="line-through">{formatUGX(offer.listPrice)}</span>)</span>
                        </p>
                        {offer.message && <p className="mt-0.5 line-clamp-1 text-[9.5px] italic text-muted">“{offer.message}”</p>}
                      </div>
                      <div className="flex flex-col items-end gap-1.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                        {offer.status === "accepted" && product && (
                          <Button size="sm" variant="lime" onClick={() => buyOffer(offer.id, offer.amount, offer.productId)}>Buy at {formatUGX(offer.amount)}</Button>
                        )}
                        {offer.status === "countered" && product && offer.counterAmount && (
                          <div className="flex gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => acceptCounter(offer.id)}>Accept {formatUGX(offer.counterAmount)}</Button>
                            <Button size="sm" variant="lime" onClick={() => buyOffer(offer.id, offer.counterAmount!, offer.productId)}>Buy</Button>
                          </div>
                        )}
                        {(offer.status === "pending" || offer.status === "declined") && product && (
                          <Link href={`/product/${product.id}`} className="text-[9.5px] font-bold text-teal-700 hover:underline">View listing</Link>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {active === "addresses" && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-teal-950">Saved addresses</h2>
                <Button size="sm" variant="outline" onClick={() => setAddressOpen(true)}><Plus className="h-3.5 w-3.5" /> Add address</Button>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {addresses.map((address) => (
                  <div key={address.id} className="card-surface relative p-4">
                    <div className="flex items-start justify-between">
                      <p className="flex items-center gap-1.5 text-xs font-bold text-ink"><MapPin className="h-3.5 w-3.5 text-teal-700" /> {address.label}</p>
                      {address.isDefault && <Badge tone="lime">Default</Badge>}
                    </div>
                    <p className="mt-2 text-[10.5px] leading-relaxed text-muted">{address.recipient}<br />{address.line1}<br />{address.city}, {address.region}<br />{address.phone}</p>
                    <div className="mt-3 flex gap-2 border-t border-line pt-2">
                      {!address.isDefault && <button onClick={() => setDefaultAddress(address.id)} className="text-[9.5px] font-bold text-teal-700 hover:underline">Set as default</button>}
                      <button onClick={() => removeAddress(address.id)} className="ml-auto flex items-center gap-1 text-[9.5px] font-bold text-muted hover:text-danger"><Trash2 className="h-3 w-3" /> Remove</button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="card-surface mt-4 p-4">
                <h3 className="flex items-center gap-1.5 text-xs font-bold text-teal-950"><Wallet className="h-3.5 w-3.5 text-teal-700" /> Payment methods</h3>
                <div className="mt-2 space-y-1.5">
                  {[
                    { label: "MTN Mobile Money", sub: "0772 908 441", icon: CreditCard },
                    { label: "Visa ending 4242", sub: "Expires 09/28", icon: CreditCard },
                  ].map((pm) => (
                    <div key={pm.label} className="flex items-center gap-2.5 rounded-lg bg-sand px-3 py-2">
                      <pm.icon className="h-4 w-4 text-teal-700" />
                      <div><p className="text-[10.5px] font-bold text-ink">{pm.label}</p><p className="text-[9px] text-muted">{pm.sub}</p></div>
                      <Badge tone="teal" className="ml-auto">Saved</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {active === "claims" && (
            <div>
              <div className="card-surface mb-3 flex flex-wrap items-center gap-3 border-teal-700/20 bg-teal-100/50 p-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand text-white"><ShieldCheck className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-teal-950">Quonnect Buyer Protection</p>
                  <p className="text-[10px] leading-relaxed text-teal-900/75">Every order is covered for non-delivery, damage and items not as described. Escrow freezes the moment you open a claim.</p>
                </div>
                <Badge tone="lime" className="bg-white">14-day window</Badge>
              </div>
              <h2 className="mb-2 font-display text-xl font-semibold text-teal-950">Your claims</h2>
              <div className="space-y-2.5">
                {claims.map((claim) => (
                  <div key={claim.id} className="card-surface p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10.5px] font-bold text-teal-950">{claim.id}</span>
                      <Link href={`/orders/${claim.orderId}`} className="text-[10px] font-semibold text-teal-700 hover:underline">Order {claim.orderId}</Link>
                      <Badge tone={claim.status === "refunded" || claim.status === "resolved" ? "teal" : claim.status === "reviewing" ? "amber" : "danger"} className="ml-auto capitalize">{claim.status}</Badge>
                    </div>
                    <p className="mt-1.5 text-[11px] font-bold text-ink">{claim.reason}</p>
                    <p className="text-[10px] leading-relaxed text-muted">{claim.detail}</p>
                    <p className="mt-1.5 text-[9.5px] font-semibold text-teal-900">Protected amount: {formatUGX(claim.amount)} · opened {timeAgo(claim.createdAt)}</p>
                  </div>
                ))}
                {claims.length === 0 && <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="No claims" body="That's the way it should be. If an order goes wrong, open a claim from the order page." />}
              </div>
            </div>
          )}

          {active === "notifications" && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-teal-950">Notifications</h2>
                <button onClick={markNotificationsRead} className="text-[10.5px] font-bold text-teal-700 hover:underline">Mark all read</button>
              </div>
              <div className="space-y-2">
                {notifications.map((n) => (
                  <div key={n.id} className={cn("card-surface flex items-start gap-3 p-3.5", !n.read && "border-teal-500/40 bg-teal-100/20")}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-teal-100 text-teal-700">
                      {n.kind === "order" ? <Package className="h-4 w-4" /> : n.kind === "offer" ? <Tag className="h-4 w-4" /> : n.kind === "auction" ? <Tag className="h-4 w-4" /> : <Bell className="h-4 w-4" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-bold text-ink">{n.title}</p>
                      <p className="text-[10px] leading-relaxed text-muted">{n.body}</p>
                      <p className="mt-0.5 text-[9px] text-muted">{timeAgo(n.at)}</p>
                    </div>
                    {!n.read && <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-danger" />}
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "messages" && (
            <div className="grid gap-3 md:grid-cols-[220px_1fr]">
              <div className="card-surface h-fit overflow-hidden">
                <p className="border-b border-line px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">Stall conversations</p>
                {Object.values(allVendors).slice(0, 6).map((vendor) => {
                  const last = messages.filter((m) => m.vendorId === vendor.id).slice(-1)[0];
                  return (
                    <button
                      key={vendor.id}
                      onClick={() => setThreadId(vendor.id)}
                      className={cn("flex w-full items-center gap-2 px-3 py-2.5 text-left transition hover:bg-sand", threadId === vendor.id && "bg-teal-100/50")}
                    >
                      <span className="flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: vendor.avatarBg }}>{vendor.initials}</span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[10.5px] font-bold text-ink">{vendor.name}</span>
                        <span className="block truncate text-[9px] text-muted">{last?.text ?? "No messages yet"}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="card-surface flex min-h-[420px] flex-col overflow-hidden">
                <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: threadVendor?.avatarBg }}>{threadVendor?.initials}</span>
                  <div>
                    <p className="text-[11px] font-bold text-teal-950">{threadVendor?.name}</p>
                    <p className="text-[9px] text-muted">Usually replies within {threadVendor?.responseRate}% SLA · escrow protected</p>
                  </div>
                  <Link href={`/stall/${threadVendor?.slug}`} className="ml-auto text-[9.5px] font-bold text-teal-700 hover:underline">Visit stall</Link>
                </div>
                <div className="flex-1 space-y-2 overflow-y-auto bg-sand/30 p-3">
                  {threadMessages.length === 0 && <p className="mt-10 text-center text-[10px] text-muted">Say hello to {threadVendor?.name}. Ask about stock, pickup or custom orders.</p>}
                  {threadMessages.map((m) => (
                    <div key={m.id} className={cn("flex", m.from === "buyer" ? "justify-end" : "justify-start")}>
                      <div className={cn("max-w-[80%] rounded-xl px-3 py-2 text-[10.5px] leading-relaxed", m.from === "buyer" ? "bg-teal-900 text-white" : "border border-line bg-white text-ink")}>
                        {m.text}
                        <span className={cn("mt-1 block text-[8px]", m.from === "buyer" ? "text-white/50" : "text-muted")}>{timeAgo(m.at)}</span>
                      </div>
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!chatText.trim()) return;
                    sendMessage(threadId, chatText.trim());
                    setChatText("");
                  }}
                  className="flex items-center gap-2 border-t border-line p-2.5"
                >
                  <input value={chatText} onChange={(e) => setChatText(e.target.value)} placeholder="Write a message…" className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500" />
                  <button type="submit" className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-900 text-white hover:bg-teal-950"><Send className="h-3.5 w-3.5" /></button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>

      <Modal open={addressOpen} onClose={() => setAddressOpen(false)} title="Add an address" subtitle="Save it once and it appears at checkout.">
        <form onSubmit={saveAddress} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Field label="Label"><input value={newAddress.label} onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })} className={inputClass} required /></Field>
            <Field label="City"><input value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} className={inputClass} required /></Field>
          </div>
          <Field label="Recipient"><input value={newAddress.recipient} onChange={(e) => setNewAddress({ ...newAddress, recipient: e.target.value })} className={inputClass} required /></Field>
          <Field label="Phone"><input value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} className={inputClass} required /></Field>
          <Field label="Address"><input value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} className={inputClass} required /></Field>
          <Button type="submit" variant="primary" size="lg" full>Save address</Button>
        </form>
      </Modal>
    </div>
  );
}
