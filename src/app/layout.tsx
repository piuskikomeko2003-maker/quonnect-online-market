import type { Metadata } from "next";
import "./globals.css";
import { MarketplaceProvider } from "@/components/providers/MarketplaceProvider";
import { AuthDialogProvider } from "@/components/auth/AuthDialog";
import { SiteContentProvider } from "@/components/providers/SiteContentProvider";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ToastViewport } from "@/components/ui/ToastViewport";
import { MobileTabBar } from "@/components/layout/MobileTabBar";

export const metadata: Metadata = {
  title: "Quonnect Market — Uganda's online market day",
  description:
    "Shop independent Ugandan stalls in one marketplace. Buy It Now, make an offer, or bid in an auction — with escrow protection on every order.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen bg-white text-ink antialiased">
        <MarketplaceProvider>
          <AuthDialogProvider>
            <SiteContentProvider>
              <Header />
              <main className="min-h-[60vh] pb-16 md:pb-0">{children}</main>
              <Footer />
              <ToastViewport />
              <MobileTabBar />
            </SiteContentProvider>
          </AuthDialogProvider>
        </MarketplaceProvider>
      </body>
    </html>
  );
}
