"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Search, ShoppingBag, Store, User } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { cn } from "@/lib/utils";

const tabs = [
  { label: "Home", href: "/", icon: Home },
  { label: "Search", href: "/search", icon: Search },
  { label: "Sell", href: "/sell", icon: Store },
  { label: "Cart", href: "/cart", icon: ShoppingBag },
  { label: "Account", href: "/account", icon: User },
];

export function MobileTabBar() {
  const pathname = usePathname();
  const { totalCartQty, hydrated } = useMarket();

  if (
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/vendor") ||
    pathname?.startsWith("/sell/onboarding") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/register") ||
    pathname?.startsWith("/signup")
  ) {
    return null;
  }

  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
      <div className="mx-auto flex max-w-md items-stretch justify-around px-2">
        {tabs.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : pathname?.startsWith(tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "relative flex flex-1 flex-col items-center gap-1 py-2.5 text-[9px] font-semibold",
                active ? "text-brand-dark" : "text-muted"
              )}
            >
              <span className={cn("flex h-7 w-10 items-center justify-center rounded-full transition", active && "bg-brand-soft")}>
                <Icon className={cn("h-[18px] w-[18px]", active && "stroke-[2.4]")} />
              </span>
              {tab.label}
              {tab.href === "/cart" && hydrated && totalCartQty > 0 && (
                <span className="absolute right-2 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-sale px-0.5 text-[8px] font-bold text-white">
                  {totalCartQty}
                </span>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
