# Quonnect Market

A modern, escrow-protected **multi-vendor marketplace** for Quonnect Market Day — where independent Ugandan vendors run digital stalls and shoppers buy from several sellers in one checkout.

Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4** and **Lucide** icons.

> **Product & technical blueprint:** [`docs/BLUEPRINT.md`](docs/BLUEPRINT.md) — discovery, dual buying formats, vendor onboarding, multi-vendor cart architecture, escrow settlement, fulfilment and CTA strategy.
>
**Phase 1 status:** the marketplace is now wired to the **shared Quonnect Supabase project** used by the Vendor App. Authentication, profiles, stalls, products, cart, orders, bookings, reviews, chat and finance are real database rows protected by RLS. See [`docs/PHASE1_REPORT.md`](docs/PHASE1_REPORT.md) and [`docs/PHASE2_HANDOFF.md`](docs/PHASE2_HANDOFF.md).

---

## What is included

This repository is **Phase 1 of the Quonnect Online Market**: a fully interactive marketplace backed by Supabase. Business data (vendors, products, cart, orders, bookings, reviews, messages, finance) is shared with the Vendor App. Payments are simulated at the order-confirmation boundary, so no real money moves yet. Homepage/navigation CMS content and media also live in Supabase, gated by Supabase admin identity, so the app persists state on serverless hosts such as Vercel.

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
| `/login` | Unified Quonnect sign-in / registration experience (modal + full page) |
| `/register` | Same unified experience, opened as a full page |
| `/signup` | Alias that redirects to `/register` |
| `/terms` · `/privacy` | Consent pages linked from the auth footer |
| `/forgot-password` | Supabase recovery email |
| `/reset-password` | Set a new password from the recovery link |
| `/auth/confirm` | Email / recovery link exchange |
| `/account/security` | Profile, password and session settings |

---

## Getting started

```bash
npm install
npm run dev        # Turbopack dev server on http://localhost:3000
npm run build      # production build
npm start          # production server
npm run lint
```

### Environment

Copy `.env.example` to `.env.local` and use the **same Supabase project** as the Vendor App:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

Never put `SUPABASE_SERVICE_ROLE_KEY` in this app. It is only needed by developer migration/seed scripts.

### Apply migrations

The canonical migration history lives in the Vendor App (`quonnect-vendor-app/supabase/migrations/`). Phase 1 adds five new ordered files (also copied into this repo under `supabase/migrations/`):

```text
20261127_01_shared_identity.sql
20261127_02_marketplace_core.sql
20261127_03_marketplace_rls.sql
20261127_04_marketplace_triggers_views.sql
20261127_05_storage_realtime.sql
20261127_08_cms_content_media.sql
```

From the linked project:

```bash
cd ../quonnect-vendor-app
npx supabase link --project-ref <ref>
npx supabase db push
```

Then seed the marketplace demo data:

```bash
psql "$DATABASE_URL" -f supabase/seed.sql
# or, from this repo:
psql "$DATABASE_URL" -f supabase/seed.sql
```

Run the SQL verification suite:

```bash
psql "$DATABASE_URL" -f supabase/tests/phase1_rls_and_loop.sql
```

> The migrations are idempotent and additive. They never drop, rename or rewrite existing Vendor App tables or rows. Read `docs/ADMIN_DASHBOARD_CHECKLIST.md` before enabling Realtime/buckets in production.

### Demo accounts (seeded)

| Role | Email | Password |
|---|---|---|
| Shopper | `sarah@quonnect.test` | `Quonnect123!` |
| Vendor | `nakato@quonnect.test` | `Quonnect123!` |
| Vendor | `aminah@quonnect.test` | `Quonnect123!` |
| Admin | `admin@quonnect.test` | `Quonnect123!` |

The same credentials work in the Vendor App once its Phase 2 adaptation is applied.

### Demo tips

- Use the seeded demo accounts from the table above (for example `sarah@quonnect.test` / `Quonnect123!`) in the unified sign-in flow.
- Add items from two or more stalls to see the multi-vendor cart grouping and split escrow.
- Vendor hub → Orders: move an order from paid → processing → dispatched → delivered. The customer then confirms delivery.
- Place an order and check the vendor's `finance_entries` (transactions) — an `Online order` income row is created automatically and de-duplicated.
- Cart, watchlist, follows, addresses, reviews and messages now persist in Supabase, not localStorage.

## Authentication and roles

- Supabase Auth (`auth.users`) is the only identity store.
- `profiles` is created for every signup by `handle_new_user`; roles are `customer`, `vendor`, `admin`.
- A profile becomes a vendor when it owns a `vendors` row. "Become a vendor" / onboarding uses the `become_vendor` RPC, on the same account.
- The role is mirrored into `auth.users.raw_app_meta_data.role`; vendor ownership is mirrored as `is_vendor` + `vendor_id`.
- `/vendor/*` requires a vendor row; `/admin/*` requires `profiles.role = 'admin'`. RLS is the real enforcement boundary.
- Email/password, email confirmation, recovery and password change use Supabase built-in flows only.

## Homepage & navigation content management

The super admin can manage customer-facing promotion content at `/admin` → **Homepage & navigation**:

- Homepage hero carousel banners (upload, copy, CTA destination, enable/disable, drag-to-reorder, slide duration)
- Category mega-menu promo banners, copy and visible subcategory links
- Main navigation categories and links (labels, ordering, enable/disable, add/remove)
- Independent All Stalls page banner

Content is stored in Supabase (`market_site_content`) with **draft** and **published** copies. Customers only receive the published copy through `/api/content`; the draft column is not granted to the `anon` role, and draft preview requires an authenticated admin session. Uploaded images are written to the public `market-media` Storage bucket and recorded in `market_media`; only admins can upload, while anyone can read. Legacy `/api/media/:id` links redirect to the Storage object URL.

Admin authentication is **Supabase identity + `profiles.role = 'admin'`**. RLS enforces the same rule server-side.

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
├── lib/
│   ├── data/                       # Supabase data layer (catalog, commerce, account, messaging)
│   ├── supabase/                   # Browser + server clients
│   ├── market-categories.ts        # Static navigation taxonomy
│   └── cart.ts                     # Cart maths
├── types/database.types.ts         # Shared DB contract
└── types/market.ts                 # UI domain types

supabase/
├── migrations/                     # Phase 1 shared migrations (copied from Vendor App)
├── seed.sql                        # Mock data converted to real rows
└── tests/phase1_rls_and_loop.sql   # RLS + income + stock verification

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

Phase 1 persists all marketplace commerce data to Supabase. What is still simulated or out of scope:

- No real payment gateway: checkout calls `checkout_order`, which marks payment as paid and triggers inventory + finance. Replace the payment step with the real gateway in Phase 2.
- NIN verification is a UI state, not a Smile ID integration.
- Email/SMS delivery is handled by Supabase Auth for verification/recovery only.
- Homepage/navigation CMS content and media live in Supabase (`market_site_content`, `market_media`, `market-media` Storage bucket); the Vendor App does not read them.
- The Vendor App still needs its Phase 2 adaptation to read `orders` and the new marketplace columns directly.

---

© 2026 Quonnect Market — Kampala · Jinja · Mbarara · Mbale · Moroto.
