# Supabase dashboard checklist — Phase 1

Project: `akfktjvckvlfclkwjppn`

## 1. Auth URLs

Dashboard → **Authentication → URL Configuration**

| Setting | Value |
|---|---|
| Site URL | production market URL (e.g. `https://market.quonnect.ug`) |
| Redirect URLs | `https://market.quonnect.ug/auth/confirm` |
| | `https://market.quonnect.ug/reset-password` |
| | `http://localhost:3000/auth/confirm` |
| | `http://localhost:3000/reset-password` |
| | Vendor App production URL(s) already configured |
| | `com.quonnect.vendor:///auth/confirm` (existing Vendor App native scheme) |

## 2. Auth providers / policies

- **Email provider**: enabled.
- **Confirm email**: recommended ON for production. The market handles the `?code=` exchange at `/auth/confirm`.
- **Password minimum**: at least 6 characters (8+ recommended).
- **Leaked password protection**: enable if available.
- **Phone provider**: optional. Phase 1 uses email/password for shared login. If phone login is required later, configure an SMS provider (Twilio/MessageBird) and add phone identity linking in both apps.
- **Rate limits** (Authentication → Rate Limits):
  - Email sign-in: 30/hour/IP or stricter for production.
  - Token refresh: keep the Supabase default.
  - Email sends: tune to your SMTP provider.
  - The app also throttles the login UI client-side; GoTrue is the authoritative limiter.
- **JWT expiry**: 3600s default is fine.
- **SMTP**: configure custom SMTP before production; the built-in mailer is heavily rate-limited.

## 3. Realtime

Dashboard → **Database → Replication** (or **Realtime → Publications**).

Ensure the `supabase_realtime` publication contains:

- `public.orders`
- `public.order_items`
- `public.bookings`
- `public.messages`
- `public.conversations`
- `public.products`

The migration adds them idempotently. If the dashboard shows Realtime disabled for a table, enable it there.

## 4. Storage buckets

Dashboard → **Storage**

| Bucket | Public | Size limit | MIME types |
|---|---|---|---|
| `product-images` | yes | 5 MB | jpeg, png, webp, gif |
| `vendor-logos` | yes | 2 MB | jpeg, png, webp, svg |
| `vendor-banners` | yes | 5 MB | jpeg, png, webp |
| `market-media` | yes | 8 MB | jpeg, png, webp, gif, avif |

Policies are created by `20261127_05_storage_realtime.sql`:

- public `SELECT`
- authenticated `INSERT`/`UPDATE`/`DELETE` only when the first path segment is the user's id or a vendor they own.

Folder convention:

```text
product-images/<vendor_id>/<uuid>.<ext>
vendor-logos/<auth.uid()>/logo.<ext>
vendor-banners/<auth.uid()>/banner.<ext>
```

The existing `vendor-assets` bucket used by the Vendor App is untouched.

## 5. Database

- Apply `20261127_01` … `_05` via `supabase db push`.
- Confirm every new table shows **RLS enabled** (Database → Tables).
- Confirm these functions are `SECURITY DEFINER`:
  - `is_admin`, `is_vendor_owner`, `current_vendor_id`
  - `become_vendor`, `checkout_order`, `advance_order_status`, `confirm_order_delivery`, `cancel_order`, `open_order_claim`, `admin_set_vendor_status`, `mark_conversation_read`
- Confirm `profiles.role` has a `NOT VALID` check constraint (existing rows are not rewritten).
- Never expose the service-role key to either frontend.

## 6. Seed / admin bootstrap

1. Run `supabase/seed.sql` on **staging/local only**.
2. To create the first production admin manually:
   - Create the user through the app or dashboard.
   - Set `profiles.role = 'admin'` with the service role/SQL editor.
   - Sign out and back in so the JWT picks up `app_metadata.role`.
3. Verify the admin can open `/admin` and the customer cannot.

## 7. Vendor verification

- Existing Vendor App vendors start with `is_verified = false` to avoid accidentally publishing every old stall.
- Admin → Vendor approvals, or SQL:
  ```sql
  update public.vendors
  set is_verified = true, is_market_active = true
  where id = '<vendor-id>';
  ```
- Unverified vendors can still log in, manage products and finances; their products simply are not publicly readable.

## 8. Post-deploy smoke test

1. Open `/` anonymously → products and stalls render.
2. Sign in as shopper → cart persists after refresh.
3. Place an order → vendor sees it in realtime; finance gets one income row.
4. Sign in as vendor → edit price/stock → public page updates.
5. Customer attempts `/admin` and `/vendor` → redirected.
6. Password reset email arrives and lands on `/reset-password`.
