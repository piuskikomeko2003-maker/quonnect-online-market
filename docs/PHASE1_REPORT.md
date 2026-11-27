# Phase 1 report — Shared database + Online Market wiring

**Date:** 27 Nov 2026  
**Project:** Quonnect system (`quonnect-vendor-app` + `quonnect-online-market`)  
**Supabase project:** `akfktjvckvlfclkwjppn`

---

## 1. What had to be done

| Area | Requirement | Outcome |
|---|---|---|
| Audit | Inventory every entity/field used by the Online Market UI and the existing Vendor App schema | Done from the full migration history + generated DB contract. Live DB introspection was not possible without the DB password; REST health confirmed the project is reachable. |
| Identity | One `auth.users` account shared by both apps, one profile, one vendor per account | Done. `profiles`, `handle_new_user`, `handle_new_vendor` (conditional), `vendors.owner_id`, role→JWT trigger. |
| Shared schema | Extend `vendors`/`products`/`finance_entries`; add categories, buyers, cart, orders, bookings, chat, reviews | Done without dropping or renaming any Vendor App object. |
| Connected loop | Auto income row on paid order, stock decrement/restore, realtime, views | Done via triggers + `vendor_sales_summary` / `vendor_finance_summary`. |
| Security | RLS on every table, route guards, verification before public publishing | Done. Public catalogue is gated by `vendors.is_verified AND is_market_active`. |
| Storage/seed | Buckets + mock data → real seed rows | Done. 8 vendors, 28 products, orders, reviews, messages, offers, promos, claims, applications, notifications. |
| App wiring | Replace localStorage mock with real CRUD queries | Done. Marketplace provider rewritten on top of a typed Supabase data layer. |
| Delivery | Docs, tests, Phase 2 handoff | Done in this `docs/` folder. |

---

## 2. What was changed

### New migration files

Canonical location (linked project): `quonnect-vendor-app/supabase/migrations/`  
Delivered copy: `quonnect-online-market/supabase/migrations/`

| File | Purpose |
|---|---|
| `20261127_01_shared_identity.sql` | `profiles`, roles, JWT mirror, `vendors.owner_id`, marketplace vendor columns, signup triggers, RLS helpers. |
| `20261127_02_marketplace_core.sql` | Categories, product extensions, buyer profiles/addresses, cart, orders/items, bookings, conversations/messages, reviews, offers, claims, applications, promos, bids, watchlist/follows/notifications, platform settings, finance ledger link. |
| `20261127_03_marketplace_rls.sql` | RLS for every new table, public catalogue read policies, vendor/customer/admin isolation, order-field guard. |
| `20261127_04_marketplace_triggers_views.sql` | Order numbering, stock commit/restore, automatic income, rating counters, notifications, RPCs, reporting views. |
| `20261127_05_storage_realtime.sql` | `product-images`, `vendor-logos`, `vendor-banners` buckets + policies; Realtime publication. |

### Existing objects reused (not duplicated)

| Requested | Actual object | Mapping |
|---|---|---|
| `vendors` | `public.vendors` | Extended with market fields; `business_name` remains canonical. |
| products | `public.products` | `stock_qty` = `stock`; `images[]` = `photo_urls`; `is_published` = `is_active`; `low_stock_threshold` ↔ `min_stock_alert`. |
| transactions | `public.finance_entries` | Extended with `source_order_id`; unique partial index prevents duplicate income. |
| stall branding | `public.stalls` | Remains the Vendor App's accent/tagline row; market uses `vendors.stall_name` + `market_meta`. |
| categories | `public.categories` | New global taxonomy; Vendor App's `products.category` text and `product_categories` are untouched. |
| customers | `public.customer_profiles` | New buyer identity table. The Vendor App's `customers` table is a vendor-scoped CRM and was **not** repurposed. |
| orders | `public.orders` | New web order table. The Vendor App's POS `sales` table was **not** modified. |

### Online Market code

- Added `@supabase/supabase-js` and `@supabase/ssr`.
- Added browser/server clients (`src/lib/supabase/`), `src/proxy.ts` route guards, and `src/types/database.types.ts`.
- Added a full data layer:
  - `src/lib/data/catalog.ts` — categories, vendors, products, promos, reviews, bids, storage.
  - `src/lib/data/commerce.ts` — cart, orders, order items, bookings, checkout RPCs.
  - `src/lib/data/account.ts` — profile, addresses, watchlist, follows, notifications, offers, claims, applications, platform settings.
  - `src/lib/data/messaging.ts` — conversations/messages.
  - `src/lib/data/mappers.ts` — DB rows → existing UI types.
  - `src/lib/data/admin.ts` — admin vendor status.
- Rewrote `MarketplaceProvider.tsx` to load from Supabase, subscribe to Realtime, persist cart/watchlist/follows, and implement every existing UI action as a real query/RPC.
- Added real auth pages: `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/auth/confirm`, `/account/security`.
- `/vendor` and `/admin` are now server-guarded by Supabase identity and profile role.
- Admin CMS auth uses Supabase admin role. Content and media now live in Supabase (`market_site_content`, `market_media`, `market-media` bucket), so `/admin` edits persist on Vercel.
- Deleted `src/data/seed.ts`; navigation taxonomy moved to `src/lib/market-categories.ts`.
- Seed `.env.local` now points at the same Supabase URL/anon key as the Vendor App.

---

## 3. How it works

```text
Browser (Next.js)
  └─ @supabase/ssr cookie session
       ├─ Auth pages ──────────────► Supabase Auth
       ├─ Data layer ──────────────► PostgREST (RLS)
       └─ checkout_order / status RPCs (SECURITY DEFINER)
                                      │
                                      ├─ orders + order_items
                                      ├─ stock trigger → products + stock_movements
                                      ├─ income trigger → finance_entries
                                      └─ Realtime → both apps
Vendor App (Phase 2)
  └─ same auth.users + vendors + products + finance_entries
```

### Order loop

1. Customer checks out → `checkout_order(...)` validates the vendor, locks product rows, prices items server-side, applies the vendor promo, computes commission from `platform_settings`, inserts the order + items.
2. The same function marks the order paid → `orders_commit_stock` decrements stock and writes `stock_movements`; `orders_sync_income` inserts exactly one `finance_entries` income row (`source_order_id` unique).
3. Vendor advances status via `advance_order_status`; customer confirms via `confirm_order_delivery`.
4. Cancel/refund → stock restored, income row soft-deleted (account movement reversed).
5. Realtime publishes order/product/message changes to both apps.

---

## 4. Verification performed

- `npx tsc --noEmit` — passes.
- `npm run build` — passes (26 routes, Proxy middleware detected).
- Dev server serves `/` with HTTP 200.
- SQL verification suite written at `supabase/tests/phase1_rls_and_loop.sql` (identity, vendor edit, customer isolation, stock + income + cancel/restore, views).
- Seed SQL was generated from the original mock objects, then reviewed for fixed IDs/FKs.

**Live apply:** the migrations and seed were applied to `akfktjvckvlfclkwjppn` on 27 Nov 2026 through the Supabase Management API. See [`APPLY_LOG.md`](APPLY_LOG.md) for the exact files, adaptations (legacy `bookings`, JSONB `colors`, slug backfill), verification results and caveats.

**Still open:** dashboard-level Auth URL/rate-limit configuration and rotating the access token used for the apply.

---

## 5. Follow-up required

1. Complete `docs/ADMIN_DASHBOARD_CHECKLIST.md` (Auth URLs, rate limits, SMTP).
2. Rotate the access token used for the live apply.
3. Phase 2: adapt the Vendor App using `docs/PHASE2_HANDOFF.md`.
4. Replace the simulated payment step in `checkout_order` with the real gateway callback.
5. Verify existing unverified vendors and seed data policy for production.
