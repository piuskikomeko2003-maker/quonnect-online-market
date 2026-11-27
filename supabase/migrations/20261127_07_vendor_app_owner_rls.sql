-- ====================================================================
-- Phase 2 · Vendor App adaptation (additive only)
--
-- The shared Phase 1 schema is already applied. This migration makes the
-- Vendor App's legacy tables explicitly owner_id-aware, backfills identity
-- rows for existing auth users, and grants the shared reporting views to
-- authenticated users.
--
-- It never drops or renames a table, column, row or existing policy.
-- Existing policies stay in place; the policies below are additional and
-- OR-ed with them by Postgres.
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. Every existing auth user gets a shared profile row
-- --------------------------------------------------------------------
INSERT INTO public.profiles (id, full_name, phone, role, avatar_url)
SELECT
  u.id,
  COALESCE(
    NULLIF(u.raw_user_meta_data ->> 'full_name', ''),
    NULLIF(u.raw_user_meta_data ->> 'owner_name', ''),
    NULLIF(u.raw_user_meta_data ->> 'name', '')
  ),
  COALESCE(
    NULLIF(u.raw_user_meta_data ->> 'phone', ''),
    NULLIF(u.raw_user_meta_data ->> 'phone_number', '')
  ),
  'customer',
  NULLIF(u.raw_user_meta_data ->> 'avatar_url', '')
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

-- Vendor owners are vendors, not shoppers. Never touches admins.
UPDATE public.profiles p
SET role = 'vendor'
WHERE p.role = 'customer'
  AND EXISTS (
    SELECT 1 FROM public.vendors v
    WHERE v.owner_id = p.id OR v.user_id = p.id
  );

-- Re-assert owner_id for any legacy row created before the Phase 1 trigger.
UPDATE public.vendors
SET owner_id = user_id
WHERE owner_id IS NULL AND user_id IS NOT NULL;

-- --------------------------------------------------------------------
-- 2. Owner-aware policies on the Vendor App's existing tables
--
-- Phase 1 uses `v.user_id = auth.uid()`. `is_vendor_owner()` accepts either
-- user_id or owner_id, so the app and the website agree even during the
-- transition. These are additional permissive policies.
-- --------------------------------------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'products', 'product_images', 'product_categories', 'sales', 'sale_items',
    'customers', 'finance_entries', 'budgets', 'stock_movements',
    'financial_accounts', 'account_transactions', 'purchases',
    'purchase_items', 'suppliers', 'damaged_items', 'purchase_orders',
    'quotations', 'activity_log', 'shop_members', 'stores', 'stock_levels',
    'stock_transfers'
  ] LOOP
    IF to_regclass('public.' || t) IS NULL THEN
      CONTINUE;
    END IF;
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', 'Owner access ' || t, t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL USING (public.is_vendor_owner(vendor_id)) WITH CHECK (public.is_vendor_owner(vendor_id))',
      'Owner access ' || t, t
    );
  END LOOP;
END $$;

-- A vendor may update its own row through owner_id as well as user_id.
DROP POLICY IF EXISTS "Vendors update own vendor by owner" ON public.vendors;
CREATE POLICY "Vendors update own vendor by owner" ON public.vendors
  FOR UPDATE TO authenticated
  USING (owner_id = auth.uid() OR user_id = auth.uid())
  WITH CHECK (owner_id = auth.uid() OR user_id = auth.uid());

DROP POLICY IF EXISTS "Vendors read own vendor by owner" ON public.vendors;
CREATE POLICY "Vendors read own vendor by owner" ON public.vendors
  FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR user_id = auth.uid() OR public.is_admin());

-- --------------------------------------------------------------------
-- 3. Reporting views (already security_invoker) are readable by vendors
-- --------------------------------------------------------------------
GRANT SELECT ON public.vendor_sales_summary TO authenticated;
GRANT SELECT ON public.vendor_finance_summary TO authenticated;

NOTIFY pgrst, 'reload schema';

-- --------------------------------------------------------------------
-- 4. Legacy credential audit (read-only convenience view)
--
-- The current schema has no vendor-owned password table: every vendor row
-- references auth.users. This view makes any future legacy credential table
-- visible during migration audits without exposing values.
-- --------------------------------------------------------------------
CREATE OR REPLACE VIEW public.vendor_legacy_auth_audit
WITH (security_invoker = true) AS
SELECT
  v.id AS vendor_id,
  v.business_name,
  v.email,
  v.phone,
  v.user_id,
  v.owner_id,
  (u.id IS NULL) AS missing_auth_user,
  (u.email_confirmed_at IS NULL) AS auth_email_unconfirmed,
  p.role AS profile_role
FROM public.vendors v
LEFT JOIN auth.users u ON u.id = COALESCE(v.owner_id, v.user_id)
LEFT JOIN public.profiles p ON p.id = COALESCE(v.owner_id, v.user_id)
WHERE v.deleted_at IS NULL;

GRANT SELECT ON public.vendor_legacy_auth_audit TO service_role;
