"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BarChart3,
  Check,
  ChevronRight,
  Clock3,
  LayoutTemplate,
  Landmark,
  LogOut,
  Percent,
  ShieldCheck,
  Store,
  TrendingUp,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { Badge, Button, EmptyState, Field, inputClass } from "@/components/ui/primitives";
import { ProductArt } from "@/components/market/ProductArt";
import { HomepageContentManager } from "@/components/admin/HomepageContentManager";
import { formatUGX } from "@/lib/cart";
import { cn, timeAgo } from "@/lib/utils";

const TABS = [
  { id: "overview", label: "Overview", icon: BarChart3 },
  { id: "content", label: "Homepage & navigation", icon: LayoutTemplate },
  { id: "vendors", label: "Vendor approvals", icon: Store },
  { id: "disputes", label: "Disputes", icon: AlertTriangle },
  { id: "commission", label: "Commission", icon: Percent },
  { id: "payouts", label: "Payouts", icon: Wallet },
];

export function AdminPanel({ adminEmail = "" }: { adminEmail?: string }) {
  const {
    orders,
    applications,
    claims,
    commissionRate,
    allVendors,
    allProducts,
    hydrated,
    setCommissionRate,
    updateApplication,
    resolveClaim,
    signOut: authSignOut,
  } = useMarket();

  const router = useRouter();
  const [tab, setTab] = useState("overview");
  const [rate, setRate] = useState(Math.round(commissionRate * 1000) / 10);

  const gmv = orders.reduce((sum, o) => sum + o.total, 0);
  const commission = orders.reduce((sum, o) => sum + o.groups.filter((g) => g.status !== "cancelled").reduce((s, g) => s + g.commission, 0), 0);
  const escrowHeld = orders.reduce((sum, o) => sum + o.groups.filter((g) => g.escrowHeld && g.status !== "cancelled").reduce((s, g) => s + g.payout, 0), 0);
  const pendingApps = applications.filter((a) => a.status === "pending");
  const openClaims = claims.filter((c) => c.status === "open" || c.status === "reviewing");

  const payoutsByVendor = useMemo(() => {
    return Object.values(allVendors)
      .map((vendor) => {
        const groups = orders.flatMap((o) => o.groups.filter((g) => g.vendorId === vendor.id));
        const gross = groups.reduce((s, g) => s + g.subtotal - g.discount + g.deliveryFee, 0);
        const fee = groups.reduce((s, g) => s + g.commission, 0);
        const released = groups.filter((g) => g.status === "completed").reduce((s, g) => s + g.payout, 0);
        const pending = groups.filter((g) => g.escrowHeld && g.status !== "completed" && g.status !== "cancelled").reduce((s, g) => s + g.payout, 0);
        return { vendor, gross, fee, net: gross - fee, released, pending, orders: groups.length };
      })
      .sort((a, b) => b.gross - a.gross);
  }, [allVendors, orders]);

  const categoryGmv = useMemo(() => {
    const map = new Map<string, number>();
    for (const group of orders.flatMap((o) => o.groups)) {
      for (const item of group.items) {
        const product = allProducts.find((p) => p.id === item.productId);
        const cat = product?.category ?? "other";
        map.set(cat, (map.get(cat) ?? 0) + item.unitPrice * item.qty);
      }
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [orders, allProducts]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const group of orders.flatMap((o) => o.groups)) {
      counts[group.status] = (counts[group.status] ?? 0) + 1;
    }
    return counts;
  }, [orders]);

  async function signOut() {
    await authSignOut();
    router.push("/");
  }

  if (!hydrated) {
    return <div className="mx-auto max-w-7xl px-4 py-10"><div className="h-64 animate-pulse rounded-3xl bg-sand-2" /></div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-950 text-lime"><ShieldCheck className="h-5 w-5" /></span>
            <div>
              <h1 className="font-display text-2xl font-semibold text-teal-950">Super admin</h1>
              <p className="text-[10.5px] text-muted">Platform control · Quonnect Market Day</p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 text-[10px]">
          <span className="flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1.5 font-bold text-teal-900"><span className="h-1.5 w-1.5 rounded-full bg-lime" /> All systems operational</span>
          <span className="flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1.5 font-bold text-muted"><Clock3 className="h-3 w-3" /> {pendingApps.length} approvals waiting</span>
        </div>
      </div>

      <div className="no-scrollbar mb-5 flex gap-1.5 overflow-x-auto border-b border-line pb-2">
        {TABS.map((item) => {
          const Icon = item.icon;
          const count = item.id === "vendors" ? pendingApps.length : item.id === "disputes" ? openClaims.length : 0;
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

      {tab === "content" && <HomepageContentManager adminEmail={adminEmail} />}

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-5">
            {[
              { label: "Platform GMV", value: formatUGX(gmv), sub: `${orders.length} orders`, icon: TrendingUp },
              { label: "Commission revenue", value: formatUGX(commission), sub: `${(commissionRate * 100).toFixed(1)}% rate`, icon: Percent },
              { label: "Escrow liability", value: formatUGX(escrowHeld), sub: "held for buyers", icon: ShieldCheck },
              { label: "Active stalls", value: Object.keys(allVendors).length.toString(), sub: `${pendingApps.length} pending`, icon: Store },
              { label: "Open disputes", value: openClaims.length.toString(), sub: `${claims.length} all time`, icon: AlertTriangle },
            ].map((kpi, i) => (
              <div key={kpi.label} className={cn("rounded-2xl border border-line p-3.5", i === 0 ? "col-span-2 bg-teal-950 text-white lg:col-span-1" : "bg-[#FFFFFF]")}>
                <div className="flex items-center justify-between">
                  <kpi.icon className={cn("h-4 w-4", i === 0 ? "text-lime" : "text-teal-700")} />
                  <span className={cn("text-[8.5px] font-bold", i === 0 ? "text-white/50" : "text-muted")}>{kpi.sub}</span>
                </div>
                <p className={cn("mt-2 font-display text-xl font-semibold", i === 0 ? "text-white" : "text-teal-950")}>{kpi.value}</p>
                <p className={cn("text-[9px] uppercase tracking-wide", i === 0 ? "text-white/60" : "text-muted")}>{kpi.label}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-3 lg:grid-cols-[1.3fr_1fr]">
            <div className="card-surface overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-4 py-3">
                <h2 className="font-display text-lg font-semibold text-teal-950">Marketplace activity</h2>
                <button onClick={() => setTab("disputes")} className="text-[10px] font-bold text-teal-700 hover:underline">View disputes</button>
              </div>
              <div className="divide-y divide-line/60">
                {orders.slice(0, 5).map((order) => (
                  <Link key={order.id} href={`/orders/${order.id}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-sand/50">
                    <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-lg text-[10px]" style={{ backgroundColor: order.groups[0]?.items[0]?.bg }}><ProductArt name={order.groups[0]?.items[0]?.name} image={order.groups[0]?.items[0]?.image} /></span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[10.5px] font-bold text-ink">{order.id} · {order.buyerName}</p>
                      <p className="text-[9px] text-muted">{order.groups.map((g) => g.vendorName).join(" · ")}</p>
                    </div>
                    <span className="text-[10px] font-bold text-teal-900">{formatUGX(order.total)}</span>
                    <ChevronRight className="h-3.5 w-3.5 text-muted" />
                  </Link>
                ))}
              </div>
            </div>

            <div className="card-surface p-4">
              <h2 className="mb-3 font-display text-lg font-semibold text-teal-950">Vendor approval queue</h2>
              <div className="space-y-2">
                {pendingApps.slice(0, 3).map((app) => (
                  <div key={app.id} className="rounded-xl border border-line bg-sand/50 p-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-[10.5px] font-bold text-ink">{app.businessName}</p>
                      <Badge tone={app.ninStatus === "verified" ? "lime" : "amber"}>{app.ninStatus}</Badge>
                    </div>
                    <p className="text-[9px] text-muted">{app.owner} · {app.city} · {timeAgo(app.submittedAt)}</p>
                    <div className="mt-1.5 flex gap-1.5">
                      <button onClick={() => updateApplication(app.id, "approved")} className="flex-1 rounded-md bg-teal-900 py-1 text-[9px] font-bold text-white">Approve</button>
                      <button onClick={() => updateApplication(app.id, "rejected", "KYC documents incomplete")} className="rounded-md border border-line bg-white px-2 py-1 text-[9px] font-bold text-muted">Reject</button>
                    </div>
                  </div>
                ))}
                {pendingApps.length === 0 && <p className="py-6 text-center text-[10px] text-muted">No applications waiting. Nice.</p>}
              </div>
              <button onClick={() => setTab("vendors")} className="mt-2 w-full rounded-lg border border-line py-1.5 text-[9.5px] font-bold text-teal-900 hover:border-teal-500">Open full queue</button>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Orders awaiting dispatch", value: (statusCounts.paid ?? 0) + (statusCounts.processing ?? 0), href: "/vendor" },
              { label: "In transit", value: statusCounts.dispatched ?? 0, href: "/orders" },
              { label: "Delivered, awaiting confirm", value: statusCounts.delivered ?? 0, href: "/orders" },
              { label: "Completed & released", value: statusCounts.completed ?? 0, href: "/orders" },
            ].map((item) => (
              <Link key={item.label} href={item.href} className="card-surface flex items-center justify-between p-3.5 transition hover:border-teal-500">
                <div><p className="text-[9.5px] uppercase tracking-wide text-muted">{item.label}</p><p className="mt-0.5 font-display text-xl font-semibold text-teal-950">{item.value}</p></div>
                <ChevronRight className="h-4 w-4 text-muted" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {tab === "vendors" && (
        <div className="space-y-3">
          <div className="card-surface p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-teal-950">Vendor approval queue</h2>
                <p className="text-[10px] text-muted">Approve after checking NIN, business details and payout ownership.</p>
              </div>
              <Badge tone="amber">{pendingApps.length} pending</Badge>
            </div>
          </div>

          {pendingApps.map((app) => (
            <div key={app.id} className="card-surface p-4">
              <div className="flex flex-wrap items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-100 text-sm font-bold text-teal-900">{app.businessName.slice(0, 2).toUpperCase()}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-bold text-ink">{app.businessName}</p>
                    <Badge tone={app.ninStatus === "verified" ? "lime" : app.ninStatus === "pending" ? "amber" : "danger"}>NIN {app.ninStatus}</Badge>
                    <span className="text-[9px] text-muted">submitted {timeAgo(app.submittedAt)}</span>
                  </div>
                  <p className="mt-1 text-[10px] text-muted">{app.owner} · {app.phone} · {app.city} · {app.category}</p>
                  <p className="mt-0.5 flex items-center gap-1 text-[10px] text-teal-900"><Landmark className="h-3 w-3" /> {app.payoutMethod}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="sm" variant="primary" onClick={() => updateApplication(app.id, "approved")}><Check className="h-3 w-3" /> Approve stall</Button>
                  <Button size="sm" variant="ghost" className="border border-line bg-white text-muted" onClick={() => updateApplication(app.id, "rejected", "KYC documents incomplete")}><X className="h-3 w-3" /> Reject</Button>
                </div>
              </div>
              <div className="mt-2 grid gap-1.5 text-[9.5px] sm:grid-cols-3">
                <div className="rounded-lg bg-sand px-2 py-1.5"><span className="text-muted">ID document</span><span className="float-right font-bold text-teal-900">National ID · front/back</span></div>
                <div className="rounded-lg bg-sand px-2 py-1.5"><span className="text-muted">Stall branding</span><span className="float-right font-bold text-teal-900">Uploaded</span></div>
                <div className="rounded-lg bg-sand px-2 py-1.5"><span className="text-muted">Payout owner</span><span className="float-right font-bold text-teal-900">Matches NIN</span></div>
              </div>
            </div>
          ))}
          {pendingApps.length === 0 && <EmptyState icon={<Store className="h-6 w-6" />} title="Queue is clear" body="New vendor applications will appear here for NIN and payout verification." />}

          <div className="card-surface overflow-hidden">
            <div className="border-b border-line px-4 py-2.5"><h3 className="text-[10px] font-bold uppercase tracking-wider text-muted">All applications</h3></div>
            <div className="divide-y divide-line/60">
              {applications.map((app) => (
                <div key={app.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[10px]">
                  <span className="font-bold text-ink">{app.businessName}</span>
                  <span className="text-muted">{app.owner} · {app.city}</span>
                  <Badge tone={app.status === "approved" ? "teal" : app.status === "rejected" ? "danger" : "amber"} className="ml-auto capitalize">{app.status}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "disputes" && (
        <div className="space-y-3">
          <div className="card-surface flex flex-wrap items-center gap-3 p-4">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-danger/10 text-danger"><AlertTriangle className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-teal-950">Dispute resolution centre</p>
              <p className="text-[10px] text-muted">Escrow is frozen on every open claim. Aim to resolve within 24 hours.</p>
            </div>
            <Badge tone="danger">{openClaims.length} open</Badge>
          </div>

          {claims.map((claim) => {
            const vendor = allVendors[claim.vendorId];
            return (
              <div key={claim.id} className="card-surface p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[10px] font-bold text-teal-950">{claim.id}</span>
                  <Link href={`/orders/${claim.orderId}`} className="text-[10px] font-semibold text-teal-700 hover:underline">Order {claim.orderId}</Link>
                  <span className="text-[9px] text-muted">opened {timeAgo(claim.createdAt)}</span>
                  <Badge tone={claim.status === "refunded" || claim.status === "resolved" ? "teal" : claim.status === "reviewing" ? "amber" : "danger"} className="ml-auto capitalize">{claim.status}</Badge>
                </div>
                <div className="mt-2 grid gap-2 sm:grid-cols-[1fr_200px]">
                  <div>
                    <p className="text-[11px] font-bold text-ink">{claim.reason}</p>
                    <p className="text-[10px] leading-relaxed text-muted">{claim.detail}</p>
                    <p className="mt-1 text-[9.5px] text-muted">Buyer: {claim.buyerName} · Seller: {vendor?.name}</p>
                  </div>
                  <div className="rounded-lg bg-sand p-2 text-[9.5px]">
                    <div className="flex justify-between"><span className="text-muted">Protected</span><span className="font-bold text-teal-950">{formatUGX(claim.amount)}</span></div>
                    <div className="flex justify-between"><span className="text-muted">Escrow</span><span className="font-bold text-teal-900">Frozen</span></div>
                  </div>
                </div>
                {(claim.status === "open" || claim.status === "reviewing") && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <Button size="sm" variant="danger" onClick={() => resolveClaim(claim.id, "refunded")}><Wallet className="h-3 w-3" /> Refund buyer</Button>
                    <Button size="sm" variant="outline" onClick={() => resolveClaim(claim.id, "resolved")}><ShieldCheck className="h-3 w-3" /> Resolve for seller</Button>
                    <span className="ml-auto self-center text-[9px] text-muted">Refunds reverse from the seller&apos;s pending payout.</span>
                  </div>
                )}
              </div>
            );
          })}
          {claims.length === 0 && <EmptyState icon={<ShieldCheck className="h-6 w-6" />} title="No disputes" body="Buyer protection claims will appear here for review and refund." />}
        </div>
      )}

      {tab === "commission" && (
        <div className="grid gap-3 lg:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            <div className="card-surface p-4">
              <h2 className="font-display text-lg font-semibold text-teal-950">Commission settings</h2>
              <p className="mt-0.5 text-[10px] leading-relaxed text-muted">Charged on the item subtotal after any vendor-funded promo. Delivery fees are passed through in full. Applied to new orders only.</p>
              <div className="mt-4 flex flex-wrap items-end gap-3">
                <Field label="Platform fee (%)">
                  <div className="flex items-center gap-1">
                    <input type="number" min={0} max={20} step={0.5} value={rate} onChange={(e) => setRate(Number(e.target.value))} className={cn(inputClass, "w-28 text-lg font-bold")} />
                    <span className="text-sm font-bold text-muted">%</span>
                  </div>
                </Field>
                <Button variant="primary" onClick={() => setCommissionRate(rate / 100)}>Save commission</Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {[5, 8, 10, 12].map((preset) => (
                  <button key={preset} onClick={() => { setRate(preset); setCommissionRate(preset / 100); }} className={cn("rounded-lg border px-3 py-1.5 text-[10px] font-bold", rate === preset ? "border-teal-900 bg-teal-900 text-white" : "border-line bg-white text-teal-900 hover:border-teal-500")}>{preset}%</button>
                ))}
              </div>
            </div>

            <div className="card-surface overflow-hidden">
              <div className="border-b border-line px-4 py-3"><h3 className="text-[10px] font-bold uppercase tracking-wider text-muted">Live preview on recent orders</h3></div>
              <div className="divide-y divide-line/60">
                {orders.slice(0, 4).map((order) => {
                  const subtotal = order.groups.reduce((s, g) => s + g.subtotal - g.discount, 0);
                  return (
                    <div key={order.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-[10px]">
                      <span className="font-mono font-bold text-teal-950">{order.id}</span>
                      <span className="text-muted">subtotal {formatUGX(subtotal)}</span>
                      <span className="ml-auto text-muted">fee at {rate}%</span>
                      <span className="w-20 text-right font-bold text-teal-900">{formatUGX((subtotal * rate) / 100)}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="card-surface h-fit p-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-teal-950"><Percent className="h-3.5 w-3.5 text-teal-700" /> Revenue model</h3>
            <div className="mt-3 space-y-2 text-[10px]">
              <div className="flex justify-between"><span className="text-muted">Current rate</span><span className="font-bold text-teal-950">{(commissionRate * 100).toFixed(1)}%</span></div>
              <div className="flex justify-between"><span className="text-muted">Commission earned</span><span className="font-bold text-teal-950">{formatUGX(commission)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Vendor payouts</span><span className="font-bold text-teal-950">{formatUGX(gmv - commission)}</span></div>
              <div className="flex justify-between"><span className="text-muted">Payment processing</span><span className="font-bold text-teal-950">~2.5% absorbed</span></div>
            </div>
            <div className="mt-3 rounded-lg bg-teal-100/60 p-3 text-[9.5px] leading-relaxed text-teal-900">
              <ShieldCheck className="mr-1 inline h-3 w-3" />
              Commission is only recognised when escrow releases, not at checkout. Refunds reverse the commission entry.
            </div>
          </div>
        </div>
      )}

      {tab === "payouts" && (
        <div className="card-surface overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-teal-950">Vendor payouts</h2>
              <p className="text-[10px] text-muted">Released and pending balances per stall · mobile money & bank.</p>
            </div>
            <Badge tone="teal">Next run: Friday 5pm</Badge>
          </div>
          <div className="hidden grid-cols-[1.5fr_1fr_1fr_1fr_1fr] gap-2 border-b border-line bg-sand/60 px-4 py-2 text-[9px] font-bold uppercase tracking-wider text-muted md:grid">
            <span>Stall</span><span>Gross</span><span>Commission</span><span>Released</span><span>Pending</span>
          </div>
          <div className="divide-y divide-line/60">
            {payoutsByVendor.map((row) => (
              <div key={row.vendor.id} className="grid grid-cols-2 gap-1 px-4 py-2.5 text-[10px] md:grid-cols-[1.5fr_1fr_1fr_1fr_1fr] md:items-center">
                <div className="col-span-2 flex items-center gap-2 md:col-span-1">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: row.vendor.avatarBg }}>{row.vendor.initials}</span>
                  <div><p className="font-bold text-ink">{row.vendor.name}</p><p className="text-[8.5px] text-muted">{row.orders} order lines</p></div>
                </div>
                <span className="text-muted">{formatUGX(row.gross)}</span>
                <span className="text-muted">−{formatUGX(row.fee)}</span>
                <span className="font-bold text-teal-900">{formatUGX(row.released)}</span>
                <span className="font-bold text-[#B42318]">{formatUGX(row.pending)}</span>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-line bg-sand/40 px-4 py-3 text-[9.5px] text-muted">
            <Landmark className="h-3.5 w-3.5 text-teal-700" /> Payouts settle to MTN/Airtel mobile money or bank. KYC name must match the payout owner.
          </div>
        </div>
      )}

      {tab === "overview" && (
        <div className="mt-4 grid gap-3 lg:grid-cols-2">
          <div className="card-surface p-4">
            <h2 className="mb-3 font-display text-lg font-semibold text-teal-950">GMV by category</h2>
            {categoryGmv.map(([cat, value]) => {
              const max = Math.max(...categoryGmv.map(([, v]) => v)) || 1;
              return (
                <div key={cat} className="mb-2">
                  <div className="mb-0.5 flex justify-between text-[10px]"><span className="font-semibold capitalize text-ink">{cat.replace("-", " ")}</span><span className="text-muted">{formatUGX(value)}</span></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-sand-2"><div className="h-full rounded-full bg-teal-700" style={{ width: `${Math.max(5, (value / max) * 100)}%` }} /></div>
                </div>
              );
            })}
          </div>
          <div className="card-surface p-4">
            <h2 className="mb-3 font-display text-lg font-semibold text-teal-950">Top stalls by GMV</h2>
            {payoutsByVendor.slice(0, 6).map((row) => (
              <div key={row.vendor.id} className="flex items-center gap-2 border-b border-line/50 py-1.5 last:border-0 text-[10px]">
                <span className="flex h-6 w-6 items-center justify-center rounded-full text-[7px] font-bold text-white" style={{ backgroundColor: row.vendor.avatarBg }}>{row.vendor.initials}</span>
                <span className="min-w-0 flex-1 truncate font-semibold text-ink">{row.vendor.name}</span>
                <span className="text-muted">{row.vendor.rating} rating</span>
                <span className="w-20 text-right font-bold text-teal-900">{formatUGX(row.gross)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-[#FFFFFF] px-4 py-2.5 text-[9.5px] text-muted">
        <span className="flex items-center gap-1.5">
          <Users className="h-3.5 w-3.5" /> Signed in as {adminEmail || "platform admin"} · server-verified session
        </span>
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => void signOut()} className="flex items-center gap-1 font-bold text-danger hover:underline">
            <LogOut className="h-3 w-3" /> Sign out
          </button>
          <Link href="/" className="font-bold text-teal-700 hover:underline">Back to marketplace</Link>
        </div>
      </div>
    </div>
  );
}
