# Quonnect Market

A modern, escrow-protected **multi-vendor marketplace** for Quonnect Market Day — where independent Ugandan vendors run digital stalls and shoppers buy from several sellers in one checkout.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4** and **Lucide** icons.

> **Product & technical blueprint:** [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) — discovery, dual buying formats, vendor onboarding, multi-vendor cart architecture, escrow settlement, fulfilment and CTA strategy.
>
> **Implementation & data documentation:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — runtime architecture, seed → localStorage data pipeline, full CRUD reference, order/escrow flows, customisation tokens, production schema mapping and known prototype gaps.

---

## What is included

This repository is a **fully interactive marketplace prototype**. Commerce flows run without a payment backend, persist in `localStorage`, and are ready to be wired to real payment/KYC/notification services. Homepage, navigation and banner content is now managed end-to-end on the server (SQLite + media storage) with draft/publish and server-verified admin sessions.

### Buyer experience
- **Homepage discovery** — live Market Day countdown, autocomplete search, categories, curated deals, trending stalls, auctions ending soon, personalised "picked for you" feed.
- **Product pages** — Buy It Now, Add to cart, **Make an Offer**, **auction bidding**, variants (size/colour), quantity, delivery options, seller trust card, reviews, watchlist, share and messaging.
- **Dual buying formats** — fixed price, private offers with seller accept/counter/decline, and time-limited auctions with increment validation.
- **Vendor stalls** — `stall/[slug]` storefronts with cover banner, logo, bio, trust score, reviews, follower count, internal search/category filters and vendor promos.
- **Multi-vendor cart** — items grouped by stall, per-stall delivery method and fee, vendor-scoped promo codes, "checkout all stalls" or "checkout this stall".
- **Escrow checkout** — address selection, MTN/Airtel/card/bank, per-stall fulfilment, one payment split per seller.
- **Order lifecycle** — Paid (escrow held) → Packing → In transit → Delivered → Completed (released), per-stall sub-orders, tracking, Market Day pickup QR + PIN, buyer protection claims, commission/payout breakdown.
- **Buyer account** — orders, watchlist, followed stalls, offers, addresses, claims, notifications and stall messaging.

### Vendor experience
- **5-step onboarding** — business, NIN identity verification (simulated), stall branding, payout setup, review.
- **Seller hub** — released/escrow balances, sales chart, attention tasks, listings with live stock controls, new listing publishing, per-vendor orders, offer negotiation, vendor promotions, buyer messages and analytics.
- **Stall link** — every vendor gets a public storefront and can preview it from the hub.

### Admin experience
- **Vendor approval queue** — NIN status, payout ownership, approve/reject.
- **Dispute centre** — refund buyer or resolve for seller, with escrow consequences.
- **Commission settings** — live rate control with revenue preview.
- **Payout oversight** — gross/commission/released/pending per stall.
- **Platform analytics** — GMV, take rate, escrow liability, category and stall performance.
- **Homepage & navigation management** — server-backed hero carousel banners, category mega-menu promo content, main navigation ordering/visibility and the All Stalls banner, with draft preview and publishing.

---

## Routes

| Route | Purpose |
|---|---|
| `/` | Homepage, discovery and Market Day deals |
| `/search` | Search results with filters, sort and list/grid views |
| `/stalls` | Stall directory with city/category filters |
| `/stall/[slug]` | Vendor storefront |
| `/product/[id]` | Product detail, offers, auctions, delivery and seller trust |
| `/cart` | Multi-vendor cart grouped by stall |
| `/checkout` | Escrow checkout and payment method |
| `/orders` | Buyer orders list |
| `/orders/[id]` | Order detail, escrow timeline, pickup pass, claims |
| `/account` | Buyer account (orders, watchlist, follows, offers, addresses, claims, notifications, messages) |
| `/sell` | Vendor value proposition, fees, fulfilment and FAQ |
| `/sell/onboarding` | Vendor KYC/onboarding wizard |
| `/vendor` | Seller hub dashboard |
| `/admin` | Super admin panel |
| `/login` | Demo sign-in and role switch |

---

## Getting started

```bash
npm install
npm run dev        # Turbopack dev server on http://localhost:3000
npm run build      # production build
npm start          # production server
npm run lint
```

> **Note:** the project uses Tailwind v4 through `@tailwindcss/turbopack`. Run the default Turbopack scripts (`npm run dev` / `npm run build`). Webpack variants are available but Tailwind utility generation is configured for Turbopack.

### Demo tips

- Use **`/login`** to switch between buyer, vendor and admin demo accounts.
- Seller hub and admin are open in prototype mode for easy review.
- Seed data: **8 stalls, 28 products**, offers, auctions, reviews, seeded orders and disputes.
- State is stored in `localStorage` under `quonnect-market-v3`. Clear it to reset the demo.
- To walk an order through its lifecycle: open an order and use the **demo vendor controls** ("Mark as packed" → "Mark dispatched" → "Mark delivered"), then **Confirm delivery** to release escrow.
- Add items from two or more stalls to see the multi-vendor cart grouping, per-stall delivery/promos and split escrow.

---

## Homepage & navigation content management

The super admin can manage customer-facing promotion content at `/admin` → **Homepage & navigation**:

- Homepage hero carousel banners (upload, copy, CTA destination, enable/disable, drag-to-reorder, slide duration)
- Category mega-menu promo banners, copy and visible subcategory links
- Main navigation categories and links (labels, ordering, enable/disable, add/remove)
- Independent All Stalls page banner

Content is stored server-side in SQLite with **draft** and **published** copies. Customers only receive the published copy through `/api/content`; draft preview requires an authenticated admin session. Uploaded images are written to `.data/uploads` and served through `/api/media/:id`; only the media URL/path is stored in the database.

### Admin authentication

`/admin` now requires a server-verified session. All admin content, publish and upload APIs validate the signed `HttpOnly` session cookie and same-origin mutations on the server.

Local demo credentials:

```text
admin@quonnect.ug / quonnect-admin
```

Set these environment variables before deployment:

```bash
QUONNECT_ADMIN_EMAIL=you@example.com
QUONNECT_ADMIN_PASSWORD=a-long-random-password
# Optional storage locations
QUONNECT_DATA_DIR=/var/lib/quonnect
QUONNECT_DB_PATH=/var/lib/quonnect/quonnect.db
```

> **Storage note:** this repository had no pre-existing database or object store, so the implementation uses Node 24's built-in `node:sqlite` and a filesystem media store behind an API. The data layer is isolated in `src/lib/server/db.ts` and `src/lib/server/media.ts`, so it can be swapped for Supabase/Postgres + Supabase Storage without touching the admin UI or customer components.

---

## Design system

| Token | Value | Usage |
|---|---|---|
| White | `#FFFFFF` | Dominant surface and product cards |
| Teal | `#0D9488` | Brand identity, buttons, selected states |
| Teal dark | `#0F766E` | Primary action hover / depth |
| Teal soft | `#E5F5F3` | Promotional and selected surfaces |
| Red | `#D93636` | Discounts, alerts, limited-time offers |
| Red soft | `#FCEBEC` | Promotional callouts |
| Midnight navy | `#20243A` | Headings, top bar, footer |
| Soft background | `#F0F5F7` | Section bands and neutral surfaces |
| Light grey | `#F5F6F8` | Inputs and quiet surfaces |
| Line | `#E8ECEF` | Borders and dividers |

Typography: **Plus Jakarta Sans** (display / headings) + **Inter** (UI/body). White-dominant surfaces, 16–20px rounded cards, restrained shadows, teal-led hierarchy and red used sparingly for promotions.

---

## Project structure

```text
src/
├── app/
│   ├── layout.tsx                  # Root layout, fonts, providers, header/footer
│   ├── page.tsx                    # Homepage
│   ├── search/                     # Search results
│   ├── stalls/                     # Stall directory
│   ├── stall/[slug]/               # Vendor storefront
│   ├── product/[id]/               # Product detail
│   ├── cart/                       # Multi-vendor cart
│   ├── checkout/                   # Escrow checkout
│   ├── orders/                     # Orders list + detail
│   ├── account/                    # Buyer account
│   ├── sell/                       # Vendor landing + onboarding
│   ├── vendor/                     # Seller hub
│   ├── admin/                      # Super admin
│   └── login/                      # Demo auth
├── components/
│   ├── providers/                  # Marketplace state (cart, offers, orders, escrow)
│   ├── layout/                     # Header, footer, mobile tab bar
│   ├── market/                     # Product card, vendor card, search, countdown
│   ├── product/                    # Product page + purchase panel
│   ├── stall/                      # Storefront
│   ├── cart/ checkout/ orders/     # Commerce flows
│   ├── account/ vendor/ admin/     # Role workspaces
│   ├── onboarding/                 # Vendor KYC wizard
│   └── ui/                         # Primitive components + toasts
├── data/seed.ts                    # Stalls, products, promos, reviews, orders
├── lib/                            # Formatting, cart math, utils
└── types/market.ts                 # Domain types
```

---

## Commerce logic

Money is integer UGX. Per vendor group:

```
subtotal      = Σ (unit price × qty)
discount      = min(subtotal × promo %, promo cap) if subtotal ≥ min spend
delivery fee  = highest applicable fee in the group (pickup = 0)
commission    = round((subtotal − discount) × 8%)
vendor payout = subtotal − discount − commission + delivery fee
buyer total   = subtotal − discount + delivery fee
```

Escrow holds the buyer's payment per vendor sub-order and releases only that vendor's payout when delivery is confirmed (or 48h after a tracked delivery with no dispute). Claims freeze only the affected vendor's hold.

See [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) for the full production architecture, schema, ledger design, API surface, notification matrix and roadmap.

---

## Prototype scope

Commerce flows in this build are intentionally front-end only. The app does **not** process real payments, send SMS/email, verify real NINs, reserve real inventory, or persist marketplace commerce data to a server. The blueprint documents exactly how each capability maps to production services (Postgres, Redis, MTN/Airtel, Smile ID, Africa's Talking, courier APIs, etc.).

The **Homepage & Navigation Management** feature is the exception: its draft/published content, admin sessions and uploaded media are stored server-side. For multi-instance production deployment, set the environment variables above and point `src/lib/server/db.ts` / `src/lib/server/media.ts` at your managed Postgres and object storage.

---

© 2026 Quonnect Market — Kampala · Jinja · Mbarara · Mbale · Moroto.
