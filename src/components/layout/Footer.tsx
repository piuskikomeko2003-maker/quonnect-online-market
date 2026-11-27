"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Mail, ShieldCheck, Truck, Undo2, Wallet } from "lucide-react";

const columns = [
  {
    title: "Shop",
    links: [
      { label: "Market Day deals", href: "/search?deal=market-day" },
      { label: "Live auctions", href: "/search?format=auction" },
      { label: "All stalls", href: "/stalls" },
      { label: "Fresh produce", href: "/search?category=fresh-produce" },
      { label: "Coffee & pantry", href: "/search?category=foods-snacks" },
    ],
  },
  {
    title: "Sell",
    links: [
      { label: "Open your stall", href: "/sell" },
      { label: "Seller hub", href: "/vendor" },
      { label: "Vendor onboarding", href: "/sell/onboarding" },
      { label: "Fees & payouts", href: "/sell#fees" },
      { label: "Seller protection", href: "/sell#protection" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Track an order", href: "/orders" },
      { label: "Buyer protection", href: "/account?tab=claims" },
      { label: "Make a claim", href: "/orders" },
      { label: "Delivery & pickup", href: "/sell#delivery" },
      { label: "Contact us", href: "mailto:hello@quonnect.ug" },
    ],
  },
];

export function Footer() {
  const pathname = usePathname();
  if (
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register") ||
    pathname?.startsWith("/signup")
  ) {
    return null;
  }

  return (
    <footer className="mt-20 bg-black text-white">
      <div className="mx-auto max-w-7xl px-4 pb-24 pt-14 sm:px-6 md:pb-12">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_2fr]">
          <div>
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-lg font-extrabold text-white">Q</span>
              <span className="font-display text-2xl font-extrabold tracking-tight">Quonnect</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/60">
              One online market day for Uganda&apos;s independent vendors. Shop every stall, pay once,
              and let escrow protect every shilling until your order arrives.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/80">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-300" /> Escrow protected
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/80">
                <Truck className="h-3.5 w-3.5 text-teal-300" /> Boda & nationwide
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/80">
                <Wallet className="h-3.5 w-3.5 text-teal-300" /> MoMo payouts
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-[11px] font-medium text-white/80">
                <Undo2 className="h-3.5 w-3.5 text-teal-300" /> 14-day returns
              </span>
            </div>

            <div className="mt-7">
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-300">
                Market Day drops
              </p>
              <p className="mt-1 text-xs text-white/50">New stalls, deals and auctions — once a week.</p>
              <form className="mt-3 flex max-w-sm overflow-hidden rounded-full border border-white/15 bg-white/[0.07] p-1">
                <Mail className="ml-3 mt-2.5 h-4 w-4 shrink-0 text-white/50" />
                <input
                  type="email"
                  placeholder="Your email address"
                  className="min-w-0 flex-1 bg-transparent px-2.5 text-sm text-white outline-none placeholder:text-white/40"
                  aria-label="Email address"
                />
                <button type="button" className="flex items-center gap-1 rounded-full bg-brand px-4 text-xs font-semibold text-white transition hover:bg-teal-500">
                  Join <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
            {columns.map((col) => (
              <div key={col.title}>
                <h4 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white">{col.title}</h4>
                <ul className="mt-3.5 space-y-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="text-[12.5px] text-white/55 transition hover:text-teal-300">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-[11px] text-white/40 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Quonnect Market. Kampala · Jinja · Mbarara · Mbale · Moroto.</p>
          <div className="flex flex-wrap gap-4">
            <Link href="/sell#terms" className="transition hover:text-white">Marketplace terms</Link>
            <Link href="/sell#privacy" className="transition hover:text-white">Privacy</Link>
            <span>Built for Quonnect Market Day</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
