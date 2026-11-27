# Phase 1 audit — UI entities → shared database

Audited from `quonnect-online-market/src` (pages, components, `types/market.ts`, `MarketplaceProvider`) and the Vendor App migration history + `src/types/database.types.ts`.

> The live database could not be introspected without the DB password/service-role key. The audit therefore used the complete migration history (14 files) and the Vendor App's database contract. The Phase 1 migrations are additive and idempotent, so any live drift is handled by `IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`.

## Online Market entities and fields

| UI entity | Fields used by the UI | Shared storage |
|---|---|---|
| Category | id/slug, name, blurb | `categories` |
| Vendor / stall | id, slug, name, tagline, loc, city, initials, phone, whatsapp, desc, avatarBg, banner, rating, reviewCount, followers, trustScore, joined, verified, responseRate, shipsNationwide, badges, categories, pickup, boda | `vendors` (+ `stalls` for accent) |
| Product | id, vendorId, name, priceNum, image, desc, category, condition, stock, sold, rating, reviewCount, trending, featured, dealPercent, acceptsOffers, auction, sizes, colors, bg, accent, delivery {pickup,boda,shipping,shipsFrom,eta}, specs | `products` (+ `market_meta`) |
| Cart line | key, productId, qty, size, color, unitPrice, addedAt, offerId | `cart_items` (guest localStorage until login) |
| Address | id, label, recipient, phone, line1, city, region, isDefault | `customer_addresses` |
| Promo | id, code, vendorId, percent, maxDiscount, minSpend, label | `promo_codes` |
| Order | id, createdAt, buyerName, buyerPhone, address, paymentMethod, groups, timeline, protectionUntil, total | `orders` grouped by `checkout_id` |
| Vendor order group | vendorId, vendorName, vendorSlug, items, subtotal, deliveryFee, discount, commission, payout, deliveryMethod, status, trackingCode, pickupCode, escrowHeld, releasedAt | one `orders` row per vendor |
| Order item | productId, name, image, bg, qty, unitPrice, size, color | `order_items` |
| Offer | id, productId, vendorId, buyerName, amount, listPrice, message, status, counterAmount, createdAt | `offers` |
| Bid | id, productId, amount, buyerName, createdAt | `bids` |
| Review | id, vendorId, productId, author, rating, text, date, verified | `reviews` |
| Claim | id, orderId, vendorId, buyerName, reason, detail, amount, status, createdAt | `claims` |
| Vendor application | id, businessName, owner, phone, city, category, ninStatus, payoutMethod, submittedAt, status, note | `vendor_applications` |
| Message | id, vendorId, from, author, text, at, read | `conversations` + `messages` |
| Notification | id, title, body, at, read, kind | `notifications` |
| User session | name, phone, role, vendorId | `auth.users` + `profiles` + `vendors` |
| Watchlist / follows | product ids / vendor ids | `watchlist_items`, `vendor_follows` |
| Booking (data layer) | vendor, customer, title, date, slot, status, total | `bookings` |
| Commission | rate | `platform_settings` |

## Existing Vendor App tables (untouched or extended)

- **Reused:** `vendors`, `stalls`, `products`, `product_images`, `product_categories`, `finance_entries`, `financial_accounts`, `account_transactions`, `stock_movements`, `sales`, `sale_items`, `customers` (CRM), `payments`, `suppliers`, `purchases`, `purchase_items`, `settlement_*`, `budgets`, `shop_members`, `stores`, `activity_log`, `quotations`, `damaged_items`, `shop_suggestions`.
- **Extended:** `vendors` (owner_id + market columns), `products` (category/currency/feature/condition/market_meta/rating), `finance_entries` (`source_order_id`).
- **New:** the marketplace tables listed above.

## Critical ambiguities and resolutions

1. **`customers` already exists as a vendor CRM.** Repurposing it would break the Vendor App. Buyer identity is `customer_profiles` + `customer_addresses`; existing `customers` is untouched.
2. **`sales` already exists as the POS ledger.** Web orders are `orders`/`order_items`; POS `sales` is untouched.
3. **`finance_entries` is the finance table.** `transactions` in the brief maps to this table, extended with `source_order_id`.
4. **The Vendor App trigger created a vendor for every auth signup.** Replaced with a conditional trigger: profile always, vendor only when signup metadata asks for one.
5. **Public product reads had been deliberately removed in the Vendor App.** Re-added only for published products owned by verified, market-active vendors.
6. **Vendor App field names differ from the brief.** Reused instead of renaming: `stock` = stock_qty, `is_active` = is_published, `photo_urls` = images[], `min_stock_alert` = low_stock_threshold.
