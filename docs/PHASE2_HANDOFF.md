# Phase 2 handoff — Vendor App adaptation

This document is the contract the Vendor App must adopt. It does **not** ask the Vendor App to change its existing `sales`, `customers` CRM, purchases, settlements or accounts modules. Phase 1 added new tables and columns alongside them.

---

## 1. Shared identity

### Tables

`auth.users` — the only identity store.

`public.profiles`
| Column | Type | Notes |
|---|---|---|
| `id` | uuid PK → `auth.users(id)` ON DELETE CASCADE | one row per account |
| `full_name` | text | |
| `phone` | text | |
| `role` | text | `customer` \| `vendor` \| `admin`; default `customer` |
| `avatar_url` | text | |
| `created_at`, `updated_at` | timestamptz | |

`public.vendors.owner_id` — uuid → `auth.users(id)`, unique. Backfilled from `user_id`; a BEFORE trigger keeps it aligned. `user_id` remains for backward compatibility. **Use `owner_id` in new code.**

### Signup behaviour

- `handle_new_user` creates the `profiles` row for every signup, always as `customer`.
- `handle_new_vendor` now creates a `vendors` row **only** when signup metadata contains `business_name`, `account_type = vendor`, or `is_vendor = true`.
- Creating a vendor row promotes `profiles.role` to `vendor` and mirrors `is_vendor` + `vendor_id` into JWT `app_metadata`.
- An admin must never be created from signup metadata.

### ⚠ Required Vendor App change

`quonnect-vendor-app/src/lib/vendor.ts` → `ensureVendorProfile()` currently creates a vendor row for **every** signed-in user. That would turn shoppers who open the Vendor App into vendors.

Phase 2 should:
1. On login, load `profiles` and the vendor row (if any).
2. If `profiles.role = 'admin'` → admin route.
3. If a vendor row exists → vendor app.
4. If no vendor row → treat as customer and show "Open a stall" (call `become_vendor`), or sign the user out with a "use the Online Market" message.
5. Never auto-insert a vendor on login.

Use the shared RPC:

```sql
select public.become_vendor(
  p_business_name := 'Nakato Fresh Foods',
  p_category := 'fresh-produce',
  p_location := 'Nakawa Market, Kampala',
  p_phone := '+256 700 112 233',
  p_description := '...',
  p_logo_url := null,
  p_banner_url := null
);
-- returns vendors.id
```

---

## 2. Canonical vendor fields

`public.vendors` now also has:

| Column | Type | Notes |
|---|---|---|
| `owner_id` | uuid unique | auth owner |
| `stall_name` | text | public stall name; falls back to `business_name` |
| `slug` | text unique | public URL slug |
| `banner_url` | text | |
| `description` | text | |
| `location` | text | |
| `is_market_active` | bool default true | stall is open on the web |
| `is_verified` | bool default false | admin-verified; required for public products |
| `market_meta` | jsonb | public display extras (badges, followers, delivery flags, colours) |
| `rating_average`, `review_count`, `followers_count` | numeric/int | maintained by review/follow triggers |
| existing `logo_url`, `phone`, `email`, `motto`, socials, `month_start_day`, `features_enabled` | unchanged | |

Public visibility = `is_market_active AND is_verified AND deleted_at IS NULL`.

---

## 3. Product mapping

`public.products` keeps every existing column. New/used columns:

| Public model | Actual column | Rule |
|---|---|---|
| `stock_qty` | `stock` | canonical; never add a duplicate |
| `images[]` | `photo_urls` | `photo_url` remains the cover |
| `is_published` | `is_active` | canonical |
| `low_stock_threshold` | `low_stock_threshold` | synced both ways with `min_stock_alert` |
| `category_id` | `category_id` → `categories(id)` | new global category |
| category text | `category` | Vendor App's per-vendor string, untouched |
| `currency` | `currency` default `UGX` | |
| `is_featured` | `is_featured` | |
| `condition` | `condition` | |
| `rating_average`, `review_count` | same | maintained by review trigger |
| extra UI fields | `market_meta` jsonb | `bg`, `accent`, `sold`, `trending`, `acceptsOffers`, `auction`, `delivery`, `specs`, `colors` |

Public product visibility additionally requires the owning vendor to be verified + market-active.

`is_low_stock` is a generated column (`stock <= low_stock_threshold`).

---

## 4. Web orders vs POS sales

Do **not** merge `orders` into `sales` yet. They have different semantics:

| Table | Purpose |
|---|---|
| `public.sales` + `sale_items` | Vendor App POS / in-person sales; unchanged |
| `public.orders` + `order_items` | Online Market orders, one row per vendor group, grouped by `checkout_id` |

`orders` columns:

```text
id, checkout_id, checkout_ref, order_no, customer_id → auth.users,
vendor_id → vendors, status, payment_status, payment_method, delivery_method,
currency, subtotal, delivery_fee, discount, commission, total, payout,
delivery_address jsonb, buyer_name, buyer_phone, notes, tracking_code,
pickup_code, escrow_held, stock_committed, paid_at, confirmed_at, cancelled_at,
created_at, updated_at
```

Statuses: `pending_payment`, `paid`, `processing`, `dispatched`, `delivered`, `completed`, `cancelled`, `disputed`.

The Vendor App's Orders screen should query `orders` filtered by `vendor_id` and use the RPCs below, not update `status` columns directly.

### RPCs

| Function | Caller | Purpose |
|---|---|---|
| `checkout_order(...)` | customer | atomic order creation + stock + income |
| `advance_order_status(order_id, status)` | vendor owner/admin | paid→processing→dispatched→delivered / cancelled |
| `confirm_order_delivery(order_id)` | customer/admin | delivered→completed, escrow released |
| `cancel_order(order_id)` | customer/vendor/admin | cancel, restore stock, reverse income |
| `open_order_claim(order_id, reason, detail)` | customer | dispute order, create claim |
| `become_vendor(...)` | authenticated | create vendor profile on same account |
| `admin_set_vendor_status(vendor_id, verified, active)` | admin | verify/activate stall |
| `mark_conversation_read(conversation_id)` | participant | clear unread |

A database trigger prevents vendors from changing totals, ownership or payment fields on `orders`. Vendors may change fulfilment fields only.

---

## 5. Finance / transactions

`transactions` === `public.finance_entries`.

New column: `source_order_id uuid → orders(id) ON DELETE SET NULL`, with a unique partial index.

When an order becomes paid, the trigger inserts:

```text
type         = 'income'
category     = 'Online order'
amount       = orders.total
source       = 'auto_order'
entry_date   = paid date (Africa/Kampala)
source_order_id = orders.id
```

The existing account-movement trigger posts the matching `account_transactions` row (Cash by default, or the chosen account).

Cancel/refund sets `deleted_at`, which reverses the account movement. Re-paying reuses the same row — no duplicates.

The Vendor App finance dashboard can keep reading `finance_entries` unchanged; online orders will appear as income category `Online order`. Add a filter/breakdown if desired.

---

## 6. New shared tables (RLS enabled)

| Table | Key columns |
|---|---|
| `categories` | `slug` unique, `name`, `blurb`, `sort_order`, `is_active` |
| `customer_profiles` | `id → auth.users`, `full_name`, `phone`, `default_address`, `city`, `region` |
| `customer_addresses` | `customer_id`, `label`, `line1`, `city`, `region`, `is_default` |
| `cart_items` | `customer_id`, `product_id`, `vendor_id`, `qty`, `size`, `color`, `unit_price`, `offer_id` |
| `booking_no`-based `bookings` | `vendor_id`, `customer_id`, `title`, `booking_date`, `time_slot`, `status`, `total` |
| `conversations` | `customer_id`, `vendor_id` unique pair, `order_id`, `last_message_at` |
| `messages` | `conversation_id`, `sender_id`, `sender_role`, `body`, `read_at` |
| `reviews` | `product_id`, `vendor_id`, `customer_id`, `rating` 1–5, `comment`, unique per product/customer |
| `offers` | negotiation: `amount`, `list_price`, `status`, `counter_amount` |
| `bids` | auction bids |
| `claims` | buyer protection |
| `vendor_applications` | onboarding/approval queue |
| `promo_codes` | `vendor_id`, `code` unique per vendor, `percent`, caps |
| `watchlist_items`, `vendor_follows`, `notifications` | customer engagement |
| `platform_settings` | `commission_rate` = `{"rate": 0.08}` |

The Vendor App's `customers` table remains the vendor CRM. Do not map online buyers into it automatically unless you intentionally want CRM records; if you do, create a separate sync job and never overwrite existing CRM rows.

---

## 7. Triggers and views

### Triggers

| Trigger | Table | Effect |
|---|---|---|
| `on_auth_user_created_profile` | `auth.users` | create `profiles` |
| `on_auth_user_created_vendor` | `auth.users` | create vendor only when requested |
| `profiles_sync_role` | `profiles` | mirror role to `app_metadata.role` |
| `vendors_sync_auth_meta` | `vendors` | mirror `is_vendor`/`vendor_id`; promote profile to vendor |
| `vendors_market_defaults` | `vendors` | fill `owner_id`, `stall_name`, `slug`, `location` |
| `orders_set_number` | `orders` | `QM-YYMMDD-NNNNNN` |
| `orders_commit_stock` | `orders` | stock down on paid, up on cancel, `stock_movements` |
| `orders_sync_income` | `orders` | one income row; soft-delete on cancel/refund |
| `orders_guard_vendor_update` | `orders` | vendors cannot edit totals/ownership/payment |
| `reviews_refresh_ratings` | `reviews` | refresh product/vendor rating caches |
| `messages_touch_conversation` | `messages` | bump `last_message_at` |
| `orders_notify`, `messages_notify` | orders/messages | in-app notifications |

### Views (`security_invoker = true`)

- `vendor_sales_summary` — vendor/day/month revenue, order count, commission, payout, top product.
- `vendor_finance_summary` — income, expenses, profit, entry count.

---

## 8. RLS summary

| Role | Access |
|---|---|
| anon | read `categories`, published products of verified active vendors, verified active vendors, reviews, active promos, platform settings |
| customer | own `profiles`/`customer_profiles`/addresses/cart/orders/reviews/messages/offers/claims/watchlist/follows/notifications; insert own orders; **no order status updates** (RPC only) |
| vendor | `vendors` own row, own products, own orders (read + fulfilment fields), own bookings, own transactions, own promos, own conversations/messages, own reviews |
| admin | all of the above via `public.is_admin()` |

Helper functions: `is_admin()`, `is_vendor_owner(uuid)`, `current_vendor_id()`, `is_uuid(text)` — all SECURITY DEFINER.

---

## 9. Storage and Realtime

Buckets (public read, authenticated write inside owner folder):

- `product-images` → path `<vendor_id>/<uuid>.<ext>`
- `vendor-logos` → path `<auth.uid()>/logo.<ext>`
- `vendor-banners` → path `<auth.uid()>/banner.<ext>`

Realtime publication includes `orders`, `order_items`, `bookings`, `messages`, `conversations`, `products`.

The Vendor App should subscribe to the same publication for order alerts.

---

## 10. Phase 2 checklist

- [ ] Stop auto-creating vendors on login.
- [ ] Load `profiles` + vendor row; route customers/admin correctly.
- [ ] Read `owner_id` instead of `user_id` (or keep both during transition).
- [ ] Read online orders from `orders` / `order_items`; keep POS `sales` separate.
- [ ] Use `advance_order_status` / `cancel_order` RPCs, not direct status updates.
- [ ] Add `Online order` to finance categories/breakdown.
- [ ] Show `is_verified` / `is_market_active` state and let admin verify.
- [ ] Add Realtime subscriptions for `orders` and `messages`.
- [ ] Use `market_meta` only for display extras; never as a source of truth for price/stock.
- [ ] Run the shared SQL tests before deploying.
