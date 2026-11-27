# Shared Supabase foundation (Phase 1)

This folder contains the Phase 1 shared migrations and seed for the Quonnect
Online Market. They are **also** present in the canonical linked project
history at `quonnect-vendor-app/supabase/migrations/` — apply them from there
so the Vendor App's existing migration order is preserved.

## Apply

```bash
cd ../../quonnect-vendor-app        # or your linked project root
npx supabase link --project-ref akfktjvckvlfclkwjppn
npx supabase db push

# staging/local only
psql "$DATABASE_URL" -f supabase/seed.sql

# verification
psql "$DATABASE_URL" -f supabase/tests/phase1_rls_and_loop.sql
```

Order:

1. `20261127_01_shared_identity.sql`
2. `20261127_02_marketplace_core.sql`
3. `20261127_03_marketplace_rls.sql`
4. `20261127_04_marketplace_triggers_views.sql`
5. `20261127_05_storage_realtime.sql`
6. `20261127_08_cms_content_media.sql`
7. `seed.sql`

All migrations are additive and idempotent. Nothing is dropped or renamed.

## Test accounts

| Role | Email | Password |
|---|---|---|
| Shopper | `sarah@quonnect.test` | `Quonnect123!` |
| Vendor | `nakato@quonnect.test` | `Quonnect123!` |
| Vendor | `aminah@quonnect.test` | `Quonnect123!` |
| Admin | `admin@quonnect.test` | `Quonnect123!` |

See `../docs/ADMIN_DASHBOARD_CHECKLIST.md` for the dashboard steps (Auth URLs,
buckets, Realtime, rate limits) and `../docs/PHASE2_HANDOFF.md` for the Vendor
App adaptation contract.
