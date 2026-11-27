"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  BarChart3,
  Boxes,
  CalendarDays,
  Check,
  ChevronRight,
  DollarSign,
  ExternalLink,
  Eye,
  HandCoins,
  LayoutDashboard,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Store,
  Star,
  Tag,
  Trash2,
  TrendingUp,
  Wallet,
  X,
  Zap,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Badge, Button, Field, Modal, inputClass } from "@/components/ui/primitives";
import { ProductArt } from "@/components/market/ProductArt";
import { CategoryGlyph } from "@/components/market/CategoryGlyph";
import { ListingEditor } from "@/components/vendor/ListingEditor";
import { CATEGORY_OPTIONS } from "@/lib/market-categories";
import { formatUGX } from "@/lib/cart";
import { cn, formatDate, timeAgo } from "@/lib/utils";
import { CategoryId, OrderStatus, Product } from "@/types/market";

const TABS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "listings", label: "Listings", icon: Boxes },
  { id: "orders", label: "Orders", icon: Package },
  { id: "offers", label: "Offers", icon: HandCoins },
  { id: "promotions", label: "Promotions", icon: Tag },
  { id: "bookings", label: "Bookings", icon: CalendarDays },
  { id: "stall", label: "Stall", icon: Store },
  { id: "messages", label: "Messages", icon: MessageCircle },
  { id: "analytics", label: "Analytics", icon: BarChart3 },
];

const STATUS_TONE: Record<OrderStatus, "teal" | "lime" | "amber" | "danger" | "neutral"> = {
  pending_payment: "neutral",
  paid: "lime",
  processing: "teal",
  dispatched: "amber",
  delivered: "teal",
  completed: "teal",
  cancelled: "danger",
  disputed: "danger",
};

const NEXT: Partial<Record<OrderStatus, { next: OrderStatus; label: string }>> = {
  paid: { next: "processing", label: "Start packing" },
  processing: { next: "dispatched", label: "Mark dispatched" },
  dispatched: { next: "delivered", label: "Mark delivered" },
};

export function VendorHub() {
  const {
    user,
    getVendor,
    allProducts,
    categories,
    orders,
    offers,
    promos,
    messages,
    commissionRate,
    hydrated,
    advanceGroup,
    respondToOffer,
    addProduct,
    updateProduct,
    uploadProductPhoto,
    saveStall,
    updateBookingStatus,
    bookings,
    updateStock,
    removeProduct,
    addPromo,
    removePromo,
    replyAsVendor,
    pushToast,
  } = useMarket();

  const vendorId = user.vendorId ?? "v1";
  const vendor = getVendor(vendorId);
  const [tab, setTab] = useState("overview");
  const [listingOpen, setListingOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [promoOpen, setPromoOpen] = useState(false);
  const [flashOpen, setFlashOpen] = useState(false);
  const [flashProductId, setFlashProductId] = useState("");
  const [flashPercent, setFlashPercent] = useState(20);
  const [counterOffer, setCounterOffer] = useState<string | null>(null);
  const [counterAmount, setCounterAmount] = useState(0);
  const [reply, setReply] = useState("");
  const [stallForm, setStallForm] = useState({
    stallName: vendor?.name ?? "",
    description: vendor?.desc ?? "",
    location: vendor?.loc ?? "",
    bannerUrl: vendor?.banner ?? "",
    logoUrl: "",
  });
  const [selectedThread, setSelectedThread] = useState(vendorId);

  const products = useMemo(() => allProducts.filter((p) => p.vendorId === vendorId), [allProducts, vendorId]);
  const vendorOrders = useMemo(
    () =>
      orders.flatMap((order) =>
        order.groups
          .filter((g) => g.vendorId === vendorId)
          .map((group) => ({ order, group }))
      ),
    [orders, vendorId]
  );
  const vendorOffers = useMemo(() => offers.filter((o) => o.vendorId === vendorId), [offers, vendorId]);
  const vendorPromos = useMemo(() => promos.filter((p) => p.vendorId === vendorId), [promos, vendorId]);
  const vendorMessages = useMemo(() => messages.filter((m) => m.vendorId === selectedThread), [messages, selectedThread]);

  const released = vendorOrders.filter((o) => o.group.status === "completed").reduce((s, o) => s + o.group.payout, 0);
  const inEscrow = vendorOrders.filter((o) => o.group.escrowHeld && !["completed", "cancelled"].includes(o.group.status)).reduce((s, o) => s + o.group.payout, 0);
  const completedOrders = vendorOrders.filter((o) => o.group.status === "completed").length;
  const liveListings = products.filter((p) => p.stock > 0).length;
  const pendingOffers = vendorOffers.filter((o) => o.status === "pending").length;
  const lowStock = products.filter((p) => p.stock > 0 && p.stock <= 10).length;
  const awaitingAction = vendorOrders.filter((o) => ["paid", "processing"].includes(o.group.status)).length;
  const views = products.reduce((s, p) => s + p.sold * 14 + 400, 0);

  const [newListing, setNewListing] = useState({
    name: "",
    priceNum: 25000,
    category: "fresh-produce" as CategoryId,
    stock: 20,
    image: "",
    desc: "",
    condition: "New" as Product["condition"],
    acceptsOffers: true,
    pickup: true,
    boda: 6000,
    shipping: 15000,
  });
  const [newPromo, setNewPromo] = useState({ code: "", percent: 10, maxDiscount: 10000, minSpend: 20000 });

  function createListing(e: React.FormEvent) {
    e.preventDefault();
    addProduct({
      name: newListing.name,
      priceNum: newListing.priceNum,
      image: newListing.image.trim() || undefined,
      desc: newListing.desc || `${newListing.name} from ${vendor?.name}.`,
      category: newListing.category,
      condition: newListing.condition,
      stock: newListing.stock,
      bg: "#E8F0D8",
      acceptsOffers: newListing.acceptsOffers,
      trending: false,
      featured: false,
      delivery: {
        pickup: newListing.pickup,
        boda: newListing.boda,
        shipping: newListing.shipping,
        shipsFrom: vendor?.city ?? "Kampala",
        eta: "1–3 days nationwide",
      },
    });
    setListingOpen(false);
    setNewListing({ ...newListing, name: "", desc: "", priceNum: 25000, stock: 20 });
  }

  function createPromo(e: React.FormEvent) {
    e.preventDefault();
    if (!newPromo.code.trim()) return;
    addPromo({ ...newPromo, vendorId, code: newPromo.code.toUpperCase(), label: `${newPromo.percent}% off ${vendor?.name}` });
    setPromoOpen(false);
    setNewPromo({ code: "", percent: 10, maxDiscount: 10000, minSpend: 20000 });
  }

  function openFlashSale(productId?: string) {
    setFlashProductId(productId ?? products.find((product) => product.dealPercent)?.id ?? products[0]?.id ?? "");
    setFlashPercent(20);
    setFlashOpen(true);
  }

  function createFlashSale(e: React.FormEvent) {
    e.preventDefault();
    const target = products.find((product) => product.id === flashProductId);
    if (!target) return;
    const percent = Math.max(0, Math.min(90, Math.round(flashPercent) || 0));
    void updateProduct(target.id, { dealPercent: percent });
    setFlashOpen(false);
  }

  function endFlashSale(product: Product) {
    void updateProduct(product.id, { dealPercent: 0 });
  }

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  if (!vendor) {
    return <div className="mx-auto max-w-3xl px-4 py-16"><p className="text-sm text-muted">No vendor profile linked to this account.</p></div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold text-white shadow-sm" style={{ backgroundColor: vendor.avatarBg }}>
            {vendor.initials}
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h1 className="font-display text-2xl font-semibold text-teal-950">{vendor.name}</h1>
              {vendor.verified && <BadgeCheck className="h-4 w-4 text-teal-500" />}
            </div>
            <p className="text-[11px] text-muted">Seller hub · trust {vendor.trustScore}/100 · commission {(commissionRate * 100).toFixed(0)}%</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button href={`/stall/${vendor.slug}`} variant="outline" size="sm"><ExternalLink className="h-3.5 w-3.5" /> View my stall</Button>
          <Button onClick={() => setListingOpen(true)} variant="primary" size="sm"><Plus className="h-3.5 w-3.5" /> New listing</Button>
        </div>
      </div>

      {user.role !== "vendor" && (
        <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-amber/30 bg-amber/10 px-3 py-2 text-[10.5px] text-[#B42318]">
          <Sparkles className="h-3.5 w-3.5" />
          Prototype mode — you&apos;re previewing <strong>{vendor.name}</strong>&apos;s seller hub. In production this is gated to the vendor&apos;s signed-in account.
          <Link href="/login" className="ml-auto font-bold underline">Sign in as vendor</Link>
        </div>
      )}

      <div className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto border-b border-line pb-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          const count =
            item.id === "orders" ? awaitingAction :
            item.id === "offers" ? pendingOffers :
            item.id === "listings" ? products.length : 0;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={cn(
                "flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-[11.5px] font-bold transition",
                tab === item.id ? "bg-teal-900 text-white" : "text-muted hover:bg-white hover:text-teal-900"
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {item.label}
              {count > 0 && <span className={cn("rounded-full px-1.5 text-[9px]", tab === item.id ? "bg-lime text-teal-950" : "bg-sand-2")}>{count}</span>}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">
            {[
              { label: "Released to you", value: formatUGX(released), sub: `${completedOrders} ${completedOrders === 1 ? "order" : "orders"}`, icon: Wallet, tone: "bg-teal-950 text-white", iconTone: "text-lime" },
              { label: "Held in escrow", value: formatUGX(inEscrow), sub: "releases on delivery", icon: ShieldCheck, tone: "bg-[#FFFFFF]", iconTone: "text-teal-700" },
              { label: "Live listings", value: liveListings.toString(), sub: products.length + " total", icon: Boxes, tone: "bg-[#FFFFFF]", iconTone: "text-teal-700" },
              { label: "Stall views", value: views.toLocaleString(), sub: "last 7 days", icon: Eye, tone: "bg-[#FFFFFF]", iconTone: "text-teal-700" },
            ].map((kpi) => (
              <div key={kpi.label} className={cn("rounded-2xl border border-line p-4", kpi.tone)}>
                <div className="flex items-center justify-between">
                  <kpi.icon className={cn("h-4 w-4", kpi.iconTone)} />
                  <span className={cn("text-[9px] font-bold", kpi.tone.includes("teal-950") ? "text-white/50" : "text-muted")}>{kpi.sub}</span>
                </div>
                <p className="mt-2 font-display text-2xl font-semibold">{kpi.value}</p>
                <p className={cn("text-[9.5px] uppercase tracking-wide", kpi.tone.includes("teal-950") ? "text-white/60" : "text-muted")}>{kpi.label}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
            <div className="card-surface p-4">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-teal-950">Sales this week</h2>
                  <p className="text-[10px] text-muted">Payout after {(commissionRate * 100).toFixed(0)}% commission · Mon–Sun</p>
                </div>
                <Badge tone="lime"><TrendingUp className="h-3 w-3" /> +18.4%</Badge>
              </div>
              <div className="flex h-40 items-end gap-2">
                {[42, 58, 35, 71, 64, 88, 96].map((value, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div className="flex w-full items-end justify-center" style={{ height: "118px" }}>
                      <div
                        className="w-full rounded-t-md bg-gradient-to-t from-teal-900 to-teal-500 transition-all"
                        style={{ height: `${Math.max(14, (value / 100) * 118)}px` }}
                        title={`${["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}: UGX ${value},000`}
                      />
                    </div>
                    <span className="text-[8.5px] font-semibold text-muted">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"][i]}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 border-t border-line pt-2.5 text-center">
                <div><p className="text-[9px] text-muted">Week revenue</p><p className="text-sm font-bold text-teal-950">{formatUGX(428000)}</p></div>
                <div><p className="text-[9px] text-muted">Orders</p><p className="text-sm font-bold text-teal-950">{vendorOrders.length + 18}</p></div>
                <div><p className="text-[9px] text-muted">Avg. order</p><p className="text-sm font-bold text-teal-950">{formatUGX(54000)}</p></div>
              </div>
            </div>

            <div className="card-surface p-4">
              <h2 className="mb-2.5 font-display text-lg font-semibold text-teal-950">Needs your attention</h2>
              <div className="space-y-1.5">
                {[
                  { icon: Package, label: `${awaitingAction} orders to pack`, sub: "Advance to dispatched", tab: "orders", tone: "bg-teal-100 text-teal-700" },
                  { icon: HandCoins, label: `${pendingOffers} offers waiting`, sub: "Respond within 24h", tab: "offers", tone: "bg-lime/30 text-teal-900" },
                  { icon: Boxes, label: `${lowStock} low-stock items`, sub: "Restock before Market Day", tab: "listings", tone: "bg-amber/15 text-[#B42318]" },
                  { icon: MessageCircle, label: `${messages.filter((m) => m.vendorId === vendorId && !m.read).length} unread messages`, sub: "Keep response rate above 90%", tab: "messages", tone: "bg-teal-100 text-teal-700" },
                ].map((task) => (
                  <button key={task.label} onClick={() => setTab(task.tab)} className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-white px-3 py-2.5 text-left transition hover:border-teal-500">
                    <span className={cn("flex h-7 w-7 items-center justify-center rounded-lg", task.tone)}><task.icon className="h-3.5 w-3.5" /></span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[10.5px] font-bold text-ink">{task.label}</span>
                      <span className="block text-[9px] text-muted">{task.sub}</span>
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="font-display text-lg font-semibold text-teal-950">Recent orders</h2>
              <button onClick={() => setTab("orders")} className="text-[10.5px] font-bold text-teal-700 hover:underline">View all</button>
            </div>
            <div className="divide-y divide-line/60">
              {vendorOrders.slice(0, 4).map(({ order, group }) => (
                <div key={order.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg text-[10px] overflow-hidden" style={{ backgroundColor: group.items[0]?.bg }}><ProductArt name={group.items[0]?.name} image={group.items[0]?.image} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-ink">{order.id} · {order.buyerName}</p>
                    <p className="text-[9.5px] text-muted">{group.items.map((i) => `${i.qty}× ${i.name}`).join(", ")}</p>
                  </div>
                  <Badge tone={STATUS_TONE[group.status]}>{group.status}</Badge>
                  <span className="text-[11px] font-bold text-teal-900">{formatUGX(group.payout)}</span>
                  {NEXT[group.status] && (
                    <button onClick={() => advanceGroup(order.id, vendorId, NEXT[group.status]!.next)} className="rounded-lg bg-teal-900 px-2.5 py-1.5 text-[9.5px] font-bold text-white hover:bg-teal-950">
                      {NEXT[group.status]!.label}
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "listings" && (
        <div className="card-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-teal-950">Your listings</h2>
              <p className="text-[10px] text-muted">{products.length} products · {lowStock} need restocking</p>
            </div>
            <Button size="sm" variant="primary" onClick={() => setListingOpen(true)}><Plus className="h-3.5 w-3.5" /> Add product</Button>
          </div>

          <div className="hidden grid-cols-[2fr_1fr_0.9fr_0.9fr_0.8fr_0.6fr] gap-2 border-b border-line bg-sand/60 px-4 py-2 text-[9px] font-bold uppercase tracking-wider text-muted md:grid">
            <span>Product</span><span>Price</span><span>Stock</span><span>Sold</span><span>Status</span><span></span>
          </div>

          <div className="divide-y divide-line/60">
            {products.map((product) => (
              <div key={product.id} className="grid grid-cols-1 gap-2 px-4 py-3 md:grid-cols-[2fr_1fr_0.9fr_0.9fr_0.8fr_0.6fr] md:items-center">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm" style={{ backgroundColor: product.bg }}><ProductArt name={product.name} image={product.image} /></span>
                  <div className="min-w-0">
                    <Link href={`/product/${product.id}`} className="line-clamp-1 text-[11px] font-bold text-ink hover:text-teal-900">{product.name}</Link>
                    <p className="text-[9px] capitalize text-muted">
                      {product.category.replaceAll("-", " ")}
                      {product.acceptsOffers ? " · offers on" : ""}
                      {product.dealPercent ? ` · flash sale −${product.dealPercent}%` : ""}
                    </p>
                  </div>
                </div>
                <input
                  type="number"
                  min={0}
                  defaultValue={product.priceNum}
                  onBlur={(e) => {
                    const next = Number(e.target.value);
                    if (next > 0 && next !== product.priceNum) updateProduct(product.id, { priceNum: next });
                  }}
                  className="w-24 rounded-md border border-line bg-white px-2 py-1 text-[11px] font-bold text-teal-950"
                  aria-label={`Price for ${product.name}`}
                />
                <div className="flex items-center gap-1">
                  <button onClick={() => updateStock(product.id, product.stock - 1)} className="flex h-5 w-5 items-center justify-center rounded border border-line bg-white text-muted hover:text-teal-900" aria-label="Decrease stock"><Minus className="h-2.5 w-2.5" /></button>
                  <span className={cn("min-w-6 text-center text-[10.5px] font-bold", product.stock <= 10 ? "text-danger" : "text-ink")}>{product.stock}</span>
                  <button onClick={() => updateStock(product.id, product.stock + 1)} className="flex h-5 w-5 items-center justify-center rounded border border-line bg-white text-muted hover:text-teal-900" aria-label="Increase stock"><Plus className="h-2.5 w-2.5" /></button>
                </div>
                <span className="text-[10.5px] text-muted">{product.sold.toLocaleString()}</span>
                <Badge tone={product.stock > 10 ? "teal" : product.stock > 0 ? "amber" : "danger"}>
                  {product.stock > 10 ? "Live" : product.stock > 0 ? "Low stock" : "Sold out"}
                </Badge>
                <div className="flex justify-end gap-1">
                  <button onClick={() => setEditingProduct(product)} className="rounded-md p-1.5 text-muted hover:bg-sand hover:text-teal-900" aria-label={`Edit ${product.name}`}><Pencil className="h-3.5 w-3.5" /></button>
                  <Link href={`/product/${product.id}`} className="rounded-md p-1.5 text-muted hover:bg-sand hover:text-teal-900" aria-label="Preview"><Eye className="h-3.5 w-3.5" /></Link>
                  {(
                    <button onClick={() => removeProduct(product.id)} className="rounded-md p-1.5 text-muted hover:bg-danger/5 hover:text-danger" aria-label="Remove listing"><Trash2 className="h-3.5 w-3.5" /></button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "orders" && (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-display text-lg font-semibold text-teal-950">Orders for your stall</h2>
            <p className="text-[10px] text-muted">Escrow releases {formatUGX(inEscrow)} to you as deliveries are confirmed.</p>
          </div>
          <div className="divide-y divide-line/60">
            {vendorOrders.map(({ order, group }) => (
              <div key={`${order.id}-${group.vendorId}`} className="px-4 py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg text-[10px] overflow-hidden" style={{ backgroundColor: group.items[0]?.bg }}><ProductArt name={group.items[0]?.name} image={group.items[0]?.image} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-ink">{order.id} · {order.buyerName}</p>
                    <p className="text-[9px] text-muted">{formatDate(order.createdAt)} · {group.deliveryMethod === "pickup" ? "Market Day pickup" : group.deliveryMethod} · {order.buyerPhone}</p>
                  </div>
                  <Badge tone={STATUS_TONE[group.status]}>{group.status.replace("_", " ")}</Badge>
                  <div className="text-right">
                    <p className="text-[11px] font-bold text-teal-950">{formatUGX(group.payout)}</p>
                    <p className="text-[8.5px] text-muted">payout after fee</p>
                  </div>
                  {NEXT[group.status] ? (
                    <button onClick={() => advanceGroup(order.id, vendorId, NEXT[group.status]!.next)} className="rounded-lg bg-teal-900 px-3 py-1.5 text-[9.5px] font-bold text-white hover:bg-teal-950">{NEXT[group.status]!.label}</button>
                  ) : (
                    <Link href={`/orders/${order.id}`} className="rounded-lg border border-line px-3 py-1.5 text-[9.5px] font-bold text-teal-900">View order</Link>
                  )}
                </div>
                <div className="mt-2 flex flex-wrap gap-1.5 pl-11">
                  {group.items.map((i) => (
                    <span key={i.productId} className="rounded bg-sand px-2 py-0.5 text-[9px] text-muted">{i.qty}× {i.name}</span>
                  ))}
                  {group.pickupCode && <span className="rounded bg-teal-100 px-2 py-0.5 font-mono text-[9px] font-bold text-teal-900">{group.pickupCode}</span>}
                </div>
              </div>
            ))}
            {vendorOrders.length === 0 && <p className="px-4 py-10 text-center text-xs text-muted">No orders yet. Share your stall link to get your first sale.</p>}
          </div>
        </div>
      )}

      {tab === "offers" && (
        <div className="space-y-2.5">
          <div className="card-surface flex flex-wrap items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-lime/30 text-teal-900"><HandCoins className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-teal-950">Make-an-offer is on for {products.filter((p) => p.acceptsOffers).length} listings</p>
              <p className="text-[10px] text-muted">Buyers can negotiate privately. Accepted offers are paid through escrow like any other order.</p>
            </div>
            <Button size="sm" variant="outline" onClick={() => setTab("listings")}>Manage listings</Button>
          </div>
          {vendorOffers.map((offer) => {
            const product = products.find((p) => p.id === offer.productId);
            return (
              <div key={offer.id} className="card-surface p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl text-base" style={{ backgroundColor: product?.bg }}><ProductArt name={product?.name} image={product?.image} /></span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-ink">{product?.name}</p>
                    <p className="text-[9.5px] text-muted">{offer.buyerName} · {timeAgo(offer.createdAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] uppercase text-muted">Offer</p>
                    <p className="text-base font-extrabold text-teal-950">{formatUGX(offer.counterAmount && offer.status === "countered" ? offer.counterAmount : offer.amount)}</p>
                    <p className="text-[8.5px] text-muted">list {formatUGX(offer.listPrice)}</p>
                  </div>
                  <Badge tone={offer.status === "accepted" ? "lime" : offer.status === "declined" ? "danger" : offer.status === "countered" ? "teal" : "amber"}>{offer.status}</Badge>
                </div>
                {offer.message && <p className="mt-2 rounded-lg bg-sand px-3 py-2 text-[10px] italic text-muted">“{offer.message}”</p>}
                {offer.status === "pending" && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <Button size="sm" variant="lime" onClick={() => respondToOffer(offer.id, "accept")}><Check className="h-3 w-3" /> Accept offer</Button>
                    <Button size="sm" variant="outline" onClick={() => { setCounterOffer(offer.id); setCounterAmount(Math.round((offer.amount + offer.listPrice) / 2)); }}>Counter</Button>
                    <Button size="sm" variant="ghost" className="border border-line bg-white text-muted" onClick={() => respondToOffer(offer.id, "decline")}><X className="h-3 w-3" /> Decline</Button>
                    <span className="ml-auto self-center text-[9px] text-muted">Buyer protection applies · escrow on acceptance</span>
                  </div>
                )}
              </div>
            );
          })}
          {vendorOffers.length === 0 && <p className="card-surface py-10 text-center text-xs text-muted">No offers yet. Turn on Make an Offer on more listings to start negotiations.</p>}
        </div>
      )}

      {tab === "promotions" && (
        <div className="space-y-3">
          <div className="card-surface overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <h2 className="flex items-center gap-1.5 font-display text-lg font-semibold text-teal-950">
                  <Zap className="h-4 w-4 text-teal-700" /> Flash sales
                </h2>
                <p className="text-[10px] text-muted">
                  Discounted listings appear in the Flash sales rail on the homepage with a −% badge.
                </p>
              </div>
              <Button size="sm" variant="primary" onClick={() => openFlashSale()} disabled={!products.length}>
                <Zap className="h-3.5 w-3.5" /> Start flash sale
              </Button>
            </div>
            <div className="divide-y divide-line/60">
              {products.filter((product) => product.dealPercent).map((product) => (
                <div key={product.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-lg text-sm" style={{ backgroundColor: product.bg }}>
                    <ProductArt name={product.name} image={product.image} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold text-ink">{product.name}</p>
                    <p className="text-[9.5px] text-muted">
                      {formatUGX(product.priceNum)} sale price · {product.stock} in stock
                    </p>
                  </div>
                  <Badge tone="amber">−{product.dealPercent}%</Badge>
                  <Button size="sm" variant="outline" onClick={() => setEditingProduct(product)}>
                    <Pencil className="h-3 w-3" /> Edit
                  </Button>
                  <Button size="sm" variant="ghost" className="border border-line bg-white text-muted" onClick={() => endFlashSale(product)}>
                    End sale
                  </Button>
                </div>
              ))}
              {products.filter((product) => product.dealPercent).length === 0 && (
                <p className="px-4 py-8 text-center text-xs text-muted">
                  No flash sales running. Start one to feature a product on the homepage.
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-[1fr_320px]">
          <div className="card-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-teal-950">Stall promotions</h2>
                <p className="text-[10px] text-muted">Codes apply only to your stall, at checkout.</p>
              </div>
              <Button size="sm" variant="primary" onClick={() => setPromoOpen(true)}><Plus className="h-3.5 w-3.5" /> Create code</Button>
            </div>
            <div className="divide-y divide-line/60">
              {vendorPromos.map((promo) => (
                <div key={promo.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <span className="rounded-lg border border-dashed border-teal-900/40 bg-sand px-2.5 py-1.5 font-mono text-[11px] font-extrabold tracking-wider text-teal-950">{promo.code}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10.5px] font-bold text-ink">{promo.percent}% off · max {formatUGX(promo.maxDiscount)}</p>
                    <p className="text-[9px] text-muted">Min spend {formatUGX(promo.minSpend)} · vendor-funded</p>
                  </div>
                  <Badge tone="lime">Active</Badge>
                  <button onClick={() => removePromo(promo.id)} className="rounded-md p-1.5 text-muted hover:text-danger" aria-label="Delete promo"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              ))}
              {vendorPromos.length === 0 && <p className="px-4 py-10 text-center text-xs text-muted">No promo codes yet. Create one to boost conversion.</p>}
            </div>
          </div>
          <div className="card-surface h-fit p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-teal-950"><Sparkles className="h-3.5 w-3.5 text-teal-700" /> Promotion tips</h3>
            <ul className="mt-2 space-y-2 text-[10px] leading-relaxed text-muted">
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" /> 10–15% converts best on Market Day.</li>
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" /> Cap discounts to protect your margin.</li>
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" /> Codes are per-stall, so they never discount other sellers.</li>
              <li className="flex gap-1.5"><Check className="mt-0.5 h-3 w-3 shrink-0 text-teal-700" /> Commission is charged after the discount.</li>
            </ul>
            <div className="mt-3 rounded-lg bg-amber/10 px-3 py-2 text-[9.5px] leading-relaxed text-[#B42318]">
              Promo spend this week: <strong>{formatUGX(18400)}</strong>
            </div>
          </div>
        </div>
        </div>
      )}

      {tab === "messages" && (
        <div className="grid gap-3 md:grid-cols-[240px_1fr]">
          <div className="card-surface h-fit overflow-hidden">
            <p className="border-b border-line px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-muted">Buyer conversations</p>
            {Array.from(new Set(messages.map((m) => m.vendorId))).map((id) => (
              <button key={id} onClick={() => setSelectedThread(id)} className={cn("flex w-full items-center gap-2 px-3 py-2.5 text-left hover:bg-sand", selectedThread === id && "bg-teal-100/50")}>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-teal-100 text-[9px] font-bold text-teal-900">{messages.find((m) => m.vendorId === id)?.author.slice(0, 2) ?? "B"}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10.5px] font-bold text-ink">{messages.find((m) => m.vendorId === id)?.author ?? "Buyer"}</span>
                  <span className="block truncate text-[9px] text-muted">{messages.filter((m) => m.vendorId === id).slice(-1)[0]?.text}</span>
                </span>
              </button>
            ))}
          </div>
          <div className="card-surface flex min-h-[420px] flex-col overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[9px] font-bold text-white">{vendor.initials}</span>
              <div><p className="text-[11px] font-bold text-teal-950">Conversation</p><p className="text-[9px] text-muted">Replies are visible in the buyer&apos;s account and inbox.</p></div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto bg-sand/30 p-3">
              {vendorMessages.map((m) => (
                <div key={m.id} className={cn("flex", m.from === "vendor" ? "justify-end" : "justify-start")}>
                  <div className={cn("max-w-[80%] rounded-xl px-3 py-2 text-[10.5px] leading-relaxed", m.from === "vendor" ? "bg-teal-900 text-white" : "border border-line bg-white text-ink")}>
                    {m.text}
                    <span className={cn("mt-1 block text-[8px]", m.from === "vendor" ? "text-white/50" : "text-muted")}>{m.author} · {timeAgo(m.at)}</span>
                  </div>
                </div>
              ))}
              {vendorMessages.length === 0 && <p className="mt-10 text-center text-[10px] text-muted">No messages in this thread.</p>}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!reply.trim()) return;
                replyAsVendor(selectedThread, reply.trim());
                setReply("");
                pushToast("Reply sent");
              }}
              className="flex items-center gap-2 border-t border-line p-2.5"
            >
              <input value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Reply to buyer…" className="min-w-0 flex-1 rounded-lg border border-line bg-white px-3 py-2 text-[11px] outline-none focus:border-teal-500" />
              <button type="submit" className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-900 text-white"><Send className="h-3.5 w-3.5" /></button>
            </form>
          </div>
        </div>
      )}

      {tab === "bookings" && (
        <div className="card-surface overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-display text-lg font-semibold text-teal-950">Bookings</h2>
            <p className="text-[10px] text-muted">Stall visits, services and Market Day slots booked against your stall.</p>
          </div>
          <div className="divide-y divide-line/60">
            {bookings.filter((booking) => booking.vendorId === vendorId).map((booking) => (
              <div key={booking.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold text-ink">{booking.title}</p>
                  <p className="text-[9.5px] text-muted">{booking.bookingDate} {booking.timeSlot} · {booking.contactName} {booking.contactPhone}</p>
                  {booking.notes && <p className="text-[9px] text-muted">{booking.notes}</p>}
                </div>
                <Badge tone={booking.status === "confirmed" ? "lime" : booking.status === "cancelled" ? "danger" : "amber"}>{booking.status}</Badge>
                <div className="flex gap-1">
                  {booking.status === "pending" && <Button size="sm" variant="primary" onClick={() => updateBookingStatus(booking.id, "confirmed")}>Confirm</Button>}
                  {booking.status === "confirmed" && <Button size="sm" variant="lime" onClick={() => updateBookingStatus(booking.id, "completed")}>Complete</Button>}
                  {booking.status !== "cancelled" && <Button size="sm" variant="ghost" className="border border-line bg-white text-muted" onClick={() => updateBookingStatus(booking.id, "cancelled")}>Cancel</Button>}
                </div>
              </div>
            ))}
            {bookings.filter((booking) => booking.vendorId === vendorId).length === 0 && (
              <p className="px-4 py-10 text-center text-xs text-muted">No bookings yet.</p>
            )}
          </div>
        </div>
      )}

      {tab === "stall" && (
        <div className="card-surface p-5">
          <h2 className="font-display text-lg font-semibold text-teal-950">Stall branding</h2>
          <p className="mt-1 text-[10px] text-muted">These fields are the same rows the Vendor App and the public market read.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <Field label="Stall name"><input value={stallForm.stallName} onChange={(e) => setStallForm({ ...stallForm, stallName: e.target.value })} className={inputClass} /></Field>
            <Field label="Location"><input value={stallForm.location} onChange={(e) => setStallForm({ ...stallForm, location: e.target.value })} className={inputClass} /></Field>
            <Field label="Banner image URL"><input value={stallForm.bannerUrl} onChange={(e) => setStallForm({ ...stallForm, bannerUrl: e.target.value })} className={inputClass} placeholder="https://…" /></Field>
            <Field label="Logo image URL"><input value={stallForm.logoUrl} onChange={(e) => setStallForm({ ...stallForm, logoUrl: e.target.value })} className={inputClass} placeholder="https://…" /></Field>
          </div>
          <Field label="Description"><textarea value={stallForm.description} onChange={(e) => setStallForm({ ...stallForm, description: e.target.value })} rows={3} className={inputClass} /></Field>
          <div className="mt-3 flex items-center gap-2">
            <Button variant="primary" size="sm" onClick={() => void saveStall(stallForm)}>Save stall</Button>
            <span className="text-[9px] text-muted">{vendor?.verified ? "Verified stall" : "Verification pending — products are not public yet"}</span>
          </div>
        </div>
      )}

      {tab === "analytics" && (
        <div className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-3">
            {[
              { label: "Conversion rate", value: "4.8%", delta: "+0.6 pts", icon: TrendingUp },
              { label: "Avg. order value", value: formatUGX(54000), delta: "+12%", icon: DollarSign },
              { label: "Repeat buyers", value: "31%", delta: "+4 pts", icon: Star },
            ].map((kpi) => (
              <div key={kpi.label} className="card-surface p-4">
                <div className="flex items-center justify-between"><kpi.icon className="h-4 w-4 text-teal-700" /><span className="flex items-center gap-0.5 text-[9px] font-bold text-teal-700"><ArrowUpRight className="h-2.5 w-2.5" />{kpi.delta}</span></div>
                <p className="mt-2 font-display text-2xl font-semibold text-teal-950">{kpi.value}</p>
                <p className="text-[9.5px] uppercase tracking-wide text-muted">{kpi.label}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <div className="card-surface p-4">
              <h2 className="mb-3 font-display text-lg font-semibold text-teal-950">Revenue by category</h2>
              {CATEGORY_OPTIONS.filter((c) => products.some((p) => p.category === c.id)).map((cat) => {
                const catProducts = products.filter((p) => p.category === cat.id);
                const revenue = catProducts.reduce((s, p) => s + p.sold * p.priceNum, 0);
                const max = products.reduce((s, p) => s + p.sold * p.priceNum, 0) || 1;
                return (
                  <div key={cat.id} className="mb-2">
                    <div className="mb-0.5 flex justify-between text-[10px]"><span className="flex items-center gap-1 font-semibold text-ink"><CategoryGlyph id={cat.id} className="h-3 w-3" /> {cat.name}</span><span className="text-muted">{formatUGX(revenue)}</span></div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-sand-2"><div className="h-full rounded-full bg-teal-700" style={{ width: `${Math.max(6, (revenue / max) * 100)}%` }} /></div>
                  </div>
                );
              })}
            </div>

            <div className="card-surface p-4">
              <h2 className="mb-3 font-display text-lg font-semibold text-teal-950">Funnel this week</h2>
              {[
                { label: "Stall views", value: views, pct: 100 },
                { label: "Product views", value: Math.round(views * 0.62), pct: 62 },
                { label: "Added to cart", value: Math.round(views * 0.12), pct: 12 },
                { label: "Paid orders", value: Math.round(views * 0.048), pct: 4.8 },
              ].map((step) => (
                <div key={step.label} className="mb-2 flex items-center gap-2">
                  <span className="w-20 text-[9.5px] font-semibold text-muted">{step.label}</span>
                  <div className="h-4 flex-1 overflow-hidden rounded bg-sand-2"><div className="flex h-full items-center rounded bg-teal-900 px-1.5 text-[8px] font-bold text-white" style={{ width: `${step.pct}%` }}>{step.value.toLocaleString()}</div></div>
                  <span className="w-8 text-right text-[9px] text-muted">{step.pct}%</span>
                </div>
              ))}
              <div className="mt-3 flex items-center gap-2 rounded-lg bg-lime/20 px-3 py-2 text-[9.5px] font-semibold text-teal-900">
                <Sparkles className="h-3 w-3" /> Add 2 photos to your top listing to lift conversion ~1.4 pts.
              </div>
            </div>
          </div>

          <div className="card-surface overflow-hidden">
            <div className="border-b border-line px-4 py-3"><h2 className="font-display text-lg font-semibold text-teal-950">Top products</h2></div>
            <div className="divide-y divide-line/60">
              {[...products].sort((a, b) => b.sold * b.priceNum - a.sold * a.priceNum).slice(0, 5).map((p, i) => (
                <div key={p.id} className="flex items-center gap-3 px-4 py-2.5">
                  <span className="w-4 text-[10px] font-bold text-muted">{i + 1}</span>
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg text-[10px]" style={{ backgroundColor: p.bg }}><ProductArt name={p.name} image={p.image} /></span>
                  <span className="min-w-0 flex-1 truncate text-[10.5px] font-semibold text-ink">{p.name}</span>
                  <span className="text-[9.5px] text-muted">{p.sold.toLocaleString()} sold</span>
                  <span className="w-20 text-right text-[10px] font-bold text-teal-900">{formatUGX(p.sold * p.priceNum)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* EDIT LISTING */}
      {editingProduct ? (
        <ListingEditor
          key={editingProduct.id}
          product={editingProduct}
          categories={categories}
          onClose={() => setEditingProduct(null)}
          onSave={(patch) => updateProduct(editingProduct.id, patch)}
          onUploadPhoto={uploadProductPhoto}
        />
      ) : null}

      {/* NEW LISTING MODAL */}
      <Modal open={listingOpen} onClose={() => setListingOpen(false)} title="Create a listing" subtitle="Published to your stall immediately. You can edit stock any time." wide>
        <form onSubmit={createListing} className="space-y-3">
          <Field label="Product name"><input value={newListing.name} onChange={(e) => setNewListing({ ...newListing, name: e.target.value })} className={inputClass} required placeholder="e.g. Fresh coriander bunch" /></Field>
          <Field label="Photo URL (optional)"><input value={newListing.image} onChange={(e) => setNewListing({ ...newListing, image: e.target.value })} className={inputClass} placeholder="/products/p1.jpg or https://..." /></Field>
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="Price (UGX)"><input type="number" min={1000} value={newListing.priceNum} onChange={(e) => setNewListing({ ...newListing, priceNum: Number(e.target.value) })} className={inputClass} required /></Field>
            <Field label="Stock"><input type="number" min={0} value={newListing.stock} onChange={(e) => setNewListing({ ...newListing, stock: Number(e.target.value) })} className={inputClass} required /></Field>
            <Field label="Condition">
              <select value={newListing.condition} onChange={(e) => setNewListing({ ...newListing, condition: e.target.value as Product["condition"] })} className={inputClass}>
                {["New", "Used", "Refurbished", "Handmade"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </Field>
          </div>
          <Field label="Category">
            <select value={newListing.category} onChange={(e) => setNewListing({ ...newListing, category: e.target.value as CategoryId })} className={inputClass}>
              {CATEGORY_OPTIONS.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Description"><textarea value={newListing.desc} onChange={(e) => setNewListing({ ...newListing, desc: e.target.value })} rows={2} className={inputClass} placeholder="What makes it special? Include size, origin and what's included." /></Field>
          <div className="grid gap-2 sm:grid-cols-3">
            <Field label="Boda fee"><input type="number" value={newListing.boda} onChange={(e) => setNewListing({ ...newListing, boda: Number(e.target.value) })} className={inputClass} /></Field>
            <Field label="Shipping fee"><input type="number" value={newListing.shipping} onChange={(e) => setNewListing({ ...newListing, shipping: Number(e.target.value) })} className={inputClass} /></Field>
            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-[10.5px] font-semibold text-muted"><input type="checkbox" checked={newListing.pickup} onChange={(e) => setNewListing({ ...newListing, pickup: e.target.checked })} className="h-3.5 w-3.5 accent-teal-900" /> Market Day pickup</label>
            </div>
          </div>
          <label className="flex items-center gap-2 text-[10.5px] font-semibold text-muted"><input type="checkbox" checked={newListing.acceptsOffers} onChange={(e) => setNewListing({ ...newListing, acceptsOffers: e.target.checked })} className="h-3.5 w-3.5 accent-teal-900" /> Accept Make an Offer on this listing</label>
          <div className="rounded-lg bg-teal-100/60 px-3 py-2 text-[9.5px] text-teal-900">Commission of {(commissionRate * 100).toFixed(0)}% is charged on the item subtotal only. You receive the shipping fee in full.</div>
          <Button type="submit" variant="primary" size="lg" full>Publish listing</Button>
        </form>
      </Modal>

      {/* COUNTER MODAL */}
      <Modal open={Boolean(counterOffer)} onClose={() => setCounterOffer(null)} title="Send a counter-offer" subtitle="Buyers see your price instantly and can accept it in one tap.">
        <form onSubmit={(e) => { e.preventDefault(); if (counterOffer) respondToOffer(counterOffer, "counter", counterAmount); setCounterOffer(null); }} className="space-y-3">
          <Field label="Your counter price (UGX)"><input type="number" value={counterAmount} onChange={(e) => setCounterAmount(Number(e.target.value))} className={inputClass} required /></Field>
          <div className="rounded-lg bg-lime/20 px-3 py-2 text-[9.5px] text-teal-900">Escrow and commission apply to the agreed price, exactly like a Buy It Now order.</div>
          <Button type="submit" variant="lime" size="lg" full>Send counter-offer · {formatUGX(counterAmount)}</Button>
        </form>
      </Modal>

      {/* FLASH SALE MODAL */}
      <Modal open={flashOpen} onClose={() => setFlashOpen(false)} title="Start a flash sale" subtitle="Add a time-boxed discount badge to one of your listings. You can end it any time.">
        <form onSubmit={createFlashSale} className="space-y-3">
          <Field label="Product">
            <select value={flashProductId} onChange={(e) => setFlashProductId(e.target.value)} className={inputClass} required>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name} · {formatUGX(product.priceNum)}</option>
              ))}
            </select>
          </Field>
          <Field label="Discount %" hint="Your current price becomes the sale price; the crossed-out original is calculated automatically, and the item joins the homepage Flash sales rail.">
            <input
              type="number"
              min={1}
              max={90}
              value={flashPercent}
              onChange={(e) => setFlashPercent(Number(e.target.value))}
              className={inputClass}
              required
            />
          </Field>
          <Button type="submit" variant="primary" size="lg" full disabled={!products.length}>
            <Zap className="h-4 w-4" /> Apply flash sale
          </Button>
        </form>
      </Modal>

      {/* PROMO MODAL */}
      <Modal open={promoOpen} onClose={() => setPromoOpen(false)} title="Create a stall promo" subtitle="Codes only discount your own items at checkout.">
        <form onSubmit={createPromo} className="space-y-3">
          <Field label="Code"><input value={newPromo.code} onChange={(e) => setNewPromo({ ...newPromo, code: e.target.value.toUpperCase() })} className={cn(inputClass, "font-mono uppercase")} placeholder="MARKET10" required /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="% off"><input type="number" min={1} max={50} value={newPromo.percent} onChange={(e) => setNewPromo({ ...newPromo, percent: Number(e.target.value) })} className={inputClass} /></Field>
            <Field label="Max off"><input type="number" value={newPromo.maxDiscount} onChange={(e) => setNewPromo({ ...newPromo, maxDiscount: Number(e.target.value) })} className={inputClass} /></Field>
            <Field label="Min spend"><input type="number" value={newPromo.minSpend} onChange={(e) => setNewPromo({ ...newPromo, minSpend: Number(e.target.value) })} className={inputClass} /></Field>
          </div>
          <Button type="submit" variant="primary" size="lg" full>Create promotion</Button>
        </form>
      </Modal>
    </div>
  );
}
