# Phase 1 apply log — shared Supabase project

**Project:** `akfktjvckvlfclkwjppn`  
**Applied:** 27 Nov 2026  
**Method:** Supabase Management API SQL endpoint (personal access token). No service-role JWT was used for DDL.

---

## Applied files

| Order | File | Result |
|---|---|---|
| 1 | `20261127_01_shared_identity.sql` | Applied |
| 2 | `20261127_02_marketplace_core.sql` | Applied (adapted to the existing legacy `bookings` table) |
| 3 | `20261127_03_marketplace_rls.sql` | Applied |
| 4 | `20261127_04_marketplace_triggers_views.sql` | Applied after fixing the grouped view expression |
| 5 | `20261127_05_storage_realtime.sql` | Applied |
| 6 | `20261127_06_backfill_vendor_slugs.sql` | Applied |
| 7 | `seed.sql` | Applied (staging/demo data) |

---

## Live schema findings handled

1. **`bookings` already existed** with legacy columns (`service_or_product`, `customer_name`, `total_price`, `booking_time`). The migration reuses it instead of creating a conflicting table:
   - added `booking_no`, `customer_id`, `title`, `time_slot`, `contact_name`, `contact_phone`, `total`;
   - added a trigger that keeps the legacy and market field names in sync;
   - removed the legacy `"Public customers insert bookings"` policy (it allowed anon inserts).
2. **`products.colors` is `jsonb` live**, not `text[]`. The seed was adapted and the app mapper/type now accept JSON color arrays.
3. **Existing vendors had `slug = null`.** Added `20261127_06_backfill_vendor_slugs.sql`; all 12 vendors now have a slug.
4. Existing vendors remain `is_verified = false` by design; the 8 seeded demo vendors are verified and market-active.

---

## Verification results

| Check | Result |
|---|---|
| Migration/seed SQL parsed | Passed |
| SQL verification suite (`phase1_rls_and_loop.sql`) | Passed (transaction rolled back) |
| Seed data | 12 vendors (8 verified demo + 4 existing), 28 public products, 8 categories, 4 orders, 14 reviews, 5 messages, 4 online income rows |
| Anon REST reads | 28 products, 8 vendors, 8 categories |
| Shared login | `sarah@quonnect.test` → customer JWT; `nakato@quonnect.test` → vendor JWT with `is_vendor=true` and the correct `vendor_id` |
| Customer RLS | Customer `PATCH` on a vendor product returned `0` rows |
| Storage | `product-images`, `vendor-logos`, `vendor-banners` exist and are public-read |
| Realtime | `orders`, `order_items`, `bookings`, `messages`, `conversations`, `products` in `supabase_realtime` |
| UI smoke test | Homepage rendered live products/vendors; shopper login + account orders; vendor hub loaded own stall/listings/orders/bookings; admin panel loaded; cart persisted to Supabase |

---

## Notes for future migration runs

- The legacy Vendor App migration files were not recorded in `supabase_migrations.schema_migrations` (the older dashboard-applied migrations use a different version format). If you start using `supabase db push`, run `supabase migration list` first and use `supabase migration repair --status applied <version>` for the Phase 1 files instead of re-running them.
- All Phase 1 migrations are idempotent, so re-running them is safe. **Do not re-run `seed.sql` on production**.
- The personal access token used for this apply was shared in chat. Rotate/revoke it in Supabase → Account → Access Tokens once you are done.
- Existing unverified vendors are intentionally hidden from the public catalogue until an admin verifies them (`admin_set_vendor_status` or Dashboard SQL).

---

## Test accounts

| Role | Email | Password |
|---|---|---|
| Shopper | `sarah@quonnect.test` | `Quonnect123!` |
| Vendor | `nakato@quonnect.test` | `Quonnect123!` |
| Vendor | `aminah@quonnect.test` | `Quonnect123!` |
| Admin | `admin@quonnect.test` | `Quonnect123!` |
