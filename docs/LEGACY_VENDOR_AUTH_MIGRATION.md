# Legacy vendor authentication migration plan

## Finding

The current Vendor App schema already makes `vendors.user_id` a **NOT NULL unique FK to `auth.users(id)`**, and signup uses Supabase Auth. There is therefore no supported path in the current migrations for a vendor row without an auth user.

However, older prototypes/imports may have:

- a `shops`, `stores` or `users` table with a plaintext/hashed `password` column,
- vendor rows whose `user_id` points to an auth user that was deleted,
- vendors imported directly through SQL with no matching `auth.users` row.

The rules for this migration are: **no rows deleted, no columns dropped, no plaintext passwords retained.**

---

## 1. Inventory (read-only)

Run on a staging clone first.

```sql
-- Vendors whose owner auth user is missing (should be impossible while the FK exists,
-- but useful after a manual import or a disabled constraint).
select v.id, v.business_name, v.email, v.phone, v.user_id
from public.vendors v
left join auth.users u on u.id = v.user_id
where u.id is null;

-- Legacy credential tables, if present.
select table_schema, table_name
from information_schema.columns
where column_name in ('password', 'password_hash', 'encrypted_password')
  and table_schema not in ('auth', 'storage', 'extensions');

-- Duplicate emails/phones across legacy vendor rows.
select lower(email), count(*) from public.vendors where email is not null group by 1 having count(*) > 1;
select regexp_replace(phone, '\D', '', 'g'), count(*) from public.vendors where phone is not null group by 1 having count(*) > 1;
```

## 2. What NOT to do

- Do **not** insert plaintext passwords into `auth.users`.
- Do **not** copy a legacy `password` hash into `auth.users.encrypted_password` unless it is a bcrypt hash compatible with GoTrue (`$2a$`/`$2b$`). Unknown formats must be reset.
- Do **not** create a second users table.
- Do **not** drop legacy tables in Phase 1. Archive them after verification.

## 3. Preferred migration: invite + reset

For each legacy vendor with a unique, valid email:

1. Create the auth user with the Supabase Admin API (service role, server-only):
   ```ts
   await supabaseAdmin.auth.admin.createUser({
     email: vendor.email,
     email_confirm: true,
     user_metadata: {
       full_name: vendor.owner_name ?? vendor.business_name,
       phone: vendor.phone,
       account_type: "vendor",
       business_name: vendor.business_name,
     },
   });
   ```
   The signup triggers create `profiles` and `vendors` automatically. If a vendor row already exists, use the next step instead.
2. Trigger a password recovery email (`resetPasswordForEmail`) so the vendor chooses a new password. Never reveal or migrate an unknown hash.
3. If the vendor already has a `vendors` row with a different/missing `user_id`, link it:
   ```sql
   update public.vendors
   set user_id = '<new-auth-user-id>',
       owner_id = '<new-auth-user-id>',
       updated_at = now()
   where id = '<vendor-id>'
     and user_id is distinct from '<new-auth-user-id>';
   ```
   This is a one-time, reviewed mapping. Do not run it in bulk without a dry-run report.

## 4. Bcrypt-compatible legacy hashes

If and only if the legacy hash is a standard bcrypt hash:

1. Create the user through the Admin API with a random password.
2. Copy the hash:
   ```sql
   update auth.users
   set encrypted_password = '<legacy-bcrypt-hash>'
   where id = '<new-auth-user-id>';
   ```
3. Ask the vendor to change the password after first login.
4. Verify with a staging login before production.

## 5. Vendors without an email

The shared login requires an email or a configured phone provider. Options:

- Collect an email during a forced onboarding step.
- Or configure Supabase phone auth and create the user with `phone` + `phone_confirm: true`, then link the vendor row.

Do not invent synthetic emails that the vendor cannot access unless you also provide a password-reset/support path.

## 6. Verification

For each migrated vendor:

```sql
select v.id, v.business_name, v.user_id, v.owner_id,
       p.role, u.email
from public.vendors v
join auth.users u on u.id = v.user_id
join public.profiles p on p.id = v.user_id
where v.id = '<vendor-id>';
```

Expected: `user_id = owner_id`, one profile, role `vendor` (or `admin` if intentionally promoted).

Then log into both apps with the new credentials and confirm the same vendor, products, orders and finances are visible.

## 7. Cleanup (after sign-off)

- Keep legacy credential tables read-only for one release.
- Revoke app access to them.
- Only after a verified backup, archive or drop them in a later, explicitly approved migration. Phase 1 does none of this.
