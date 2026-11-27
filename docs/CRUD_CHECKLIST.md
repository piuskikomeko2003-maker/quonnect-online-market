# CRUD checklist — screen → database operation

Every table below has RLS enabled. "C" = insert, "R" = select, "U" = update, "D" = delete/soft-delete.

## Customer screens

| Screen / component | Operation | Table / RPC |
|---|---|---|
| App boot (`MarketplaceProvider`) | R | `categories`, `vendors`, `products`, `reviews`, `promo_codes`, `platform_settings` |
| Header search | R | `products` (name search), `categories` |
| Home | R | `products` (featured/new), `vendors`, `reviews`, `bids` |
| `/stalls` | R | `vendors` (verified + active), `categories` |
| `/stall/[slug]` | R | `vendors` by slug, `products` by vendor, `reviews`, `promo_codes` |
| `/product/[id]` | R | `products`, `vendors`, `reviews`, `bids`, `offers` |
| Watchlist toggle | C/D | `watchlist_items` |
| Follow stall | C/D | `vendor_follows` |
| Add to cart | C/U | `cart_items` (guest: localStorage until login, then merged) |
| Cart quantity / remove | U/D | `cart_items` |
| `/checkout` place order | RPC | `checkout_order` → `orders`, `order_items`, `products`, `stock_movements`, `finance_entries` |
| `/orders` | R | `orders`, `order_items`, `vendors` |
| `/orders/[id]` confirm delivery | RPC | `confirm_order_delivery` |
| `/orders/[id]` cancel | RPC | `cancel_order` |
| `/orders/[id]` open claim | RPC | `open_order_claim` → `claims`, `orders.status` |
| Submit an offer | C | `offers` |
| Accept a counter-offer | U | `offers.status` |
| Place a bid | C | `bids` |
| Write/edit/delete review | C/U/D | `reviews` |
| Send a message | C | `conversations` (get/create), `messages` |
| Mark messages read | RPC | `mark_conversation_read` |
| Notifications | R/U | `notifications` |
| Addresses | C/R/U/D | `customer_addresses` |
| `/account/security` | R/U | `profiles`, `customer_profiles`; Supabase `updateUser` |
| `/signup` | Auth | `auth.users` → `profiles` (trigger) |
| `/login` | Auth | `auth.users` |
| `/forgot-password`, `/reset-password` | Auth | Supabase recovery flow |

## Vendor screens

| Screen / component | Operation | Table / RPC |
|---|---|---|
| `/vendor` guard | R | `auth.getUser()`, `vendors` by `owner_id` |
| Vendor hub overview | R | own `orders`, `products`, `offers`, `claims`, `promo_codes`, `messages`, `bookings`, `finance_entries` |
| Onboarding `/sell/onboarding` | RPC + C | `become_vendor`, `vendor_applications` |
| New listing | C | `products` (+ optional storage upload to `product-images`) |
| Edit listing | U | `products` |
| Update stock | U | `products.stock` (optionally insert `stock_movements`) |
| Delete listing | U | `products.deleted_at`, `is_active=false` |
| Stall branding | U | `vendors.stall_name`, `slug`, `description`, `location`, `logo_url`, `banner_url`, `market_meta`; `stalls` for accent |
| Orders: start packing / dispatch / deliver / cancel | RPC | `advance_order_status` / `cancel_order` |
| Bookings | R/U | `bookings` |
| Reply to customer | C | `messages` (sender_role `vendor`) |
| Offers: accept/counter/decline | U | `offers.status`, `offers.counter_amount` |
| Promotions | C/D | `promo_codes` |
| Finance/transactions | R | `finance_entries`, `vendor_finance_summary` |
| Sales reporting | R | `vendor_sales_summary` |

## Admin screens

| Screen / component | Operation | Table / RPC |
|---|---|---|
| `/admin` guard | R | `auth.getUser()`, `profiles.role` |
| Vendor approvals | R/U | `vendor_applications`, `admin_set_vendor_status` |
| Vendor directory | R/U | `vendors` |
| All orders | R | `orders`, `order_items` |
| Disputes | R/U | `claims`; refund via `cancel_order` |
| Commission | R/U | `platform_settings.commission_rate` |
| Payouts / analytics | R | `orders`, `vendor_sales_summary`, `vendor_finance_summary` |
| Homepage CMS | R/U | local SQLite content store (not shared schema), gated by Supabase admin session |

## Database-only operations

| Operation | Object |
|---|---|
| Public catalogue read | `products` + `vendors` policies |
| Stock & income | triggers on `orders` |
| Rating caches | trigger on `reviews` |
| Notifications | triggers on `orders`, `messages` |
| Storage uploads | `product-images`, `vendor-logos`, `vendor-banners` |
| Realtime | `orders`, `order_items`, `bookings`, `messages`, `conversations`, `products` |

## Manual acceptance tests

1. **Cross-app login** — sign up on the Online Market, then log into the Vendor App with the same email/password; the same `auth.users.id` and profile must appear. Reverse it for an existing Vendor App vendor.
2. **Vendor edits product** — log in as `nakato@quonnect.test`, change a price in `/vendor`; reload the public product page and confirm the new price.
3. **Order → income** — place an order as `sarah@quonnect.test`; confirm:
   - `orders.payment_status = 'paid'`,
   - `products.stock` decreased by qty,
   - exactly one `finance_entries` row with `source_order_id = order.id`,
   - cancelling restores stock and soft-deletes the income row.
4. **Customer isolation** — as a customer, attempt to update another vendor's product or any order status directly; RLS must affect 0 rows. The SQL suite covers this.
5. **Vendor isolation** — as vendor A, query vendor B's products/orders; only public products are visible, private rows are not.
6. **Verification gate** — set a vendor `is_verified = false`; its products disappear from the public catalogue while remaining editable by the owner.
7. **Realtime** — place an order in one browser; the vendor dashboard updates without refresh.
