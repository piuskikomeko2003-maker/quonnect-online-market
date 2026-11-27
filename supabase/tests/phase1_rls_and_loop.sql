-- ====================================================================
-- Phase 1 verification (run with psql against the shared database)
--
--   psql "$DATABASE_URL" -f supabase/tests/phase1_rls_and_loop.sql
--
-- The script is transactional: every write is rolled back at the end.
-- It uses fixed seed ids, so run seed.sql first.
-- ====================================================================

\set ON_ERROR_STOP on
BEGIN;

-- --------------------------------------------------------------------
-- 1. One account, one profile, one vendor
-- --------------------------------------------------------------------
DO $$
DECLARE
  v_auth uuid := '44444444-4444-4444-8444-000000000001';
  v_vendor uuid := '11111111-1111-4111-8111-000000000001';
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM auth.users WHERE id = v_auth AND email = 'nakato@quonnect.test';
  ASSERT v_count = 1, 'Seed vendor auth user missing';

  SELECT count(*) INTO v_count FROM public.profiles WHERE id = v_auth;
  ASSERT v_count = 1, 'Signup trigger did not create a profile';

  SELECT count(*) INTO v_count FROM public.vendors
  WHERE id = v_vendor AND owner_id = v_auth AND user_id = v_auth;
  ASSERT v_count = 1, 'Vendor ownership is not aligned';

  SELECT count(*) INTO v_count FROM public.vendors WHERE owner_id = v_auth;
  ASSERT v_count = 1, 'One account must own at most one vendor';
END $$;

-- --------------------------------------------------------------------
-- 2. A vendor can edit only their own product
-- --------------------------------------------------------------------
DO $$
DECLARE
  v_vendor_auth uuid := '44444444-4444-4444-8444-000000000001';
  v_product uuid := '22222222-2222-4222-8222-000000000001';
  v_rows integer;
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_vendor_auth, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  UPDATE public.products SET price = price + 100 WHERE id = v_product;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 1, 'Vendor could not edit their own product';

  RESET ROLE;
END $$;

-- --------------------------------------------------------------------
-- 3. A customer cannot touch vendor data
-- --------------------------------------------------------------------
DO $$
DECLARE
  v_customer uuid := '55555555-5555-4555-8555-555555555555';
  v_product uuid := '22222222-2222-4222-8222-000000000001';
  v_rows integer;
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_customer, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  UPDATE public.products SET price = 1 WHERE id = v_product;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 0, 'Customer must not update products';

  UPDATE public.orders SET status = 'completed';
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  ASSERT v_rows = 0, 'Customer must not update order status';

  RESET ROLE;
END $$;

-- --------------------------------------------------------------------
-- 4. Paid order -> stock down + one INCOME row
-- --------------------------------------------------------------------
DO $$
DECLARE
  v_customer uuid := '55555555-5555-4555-8555-555555555555';
  v_vendor uuid := '11111111-1111-4111-8111-000000000001';
  v_product uuid := '22222222-2222-4222-8222-000000000001';
  v_stock_before integer;
  v_stock_after integer;
  v_result jsonb;
  v_order uuid;
  v_income integer;
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_customer, 'role', 'authenticated')::text, true);
  SET LOCAL ROLE authenticated;

  SELECT stock INTO v_stock_before FROM public.products WHERE id = v_product;

  v_result := public.checkout_order(
    p_vendor_id := v_vendor,
    p_items := jsonb_build_array(jsonb_build_object('product_id', v_product, 'qty', 1)),
    p_delivery_method := 'pickup',
    p_payment_method := 'MTN Mobile Money',
    p_buyer_name := 'Sarah Namutebi',
    p_buyer_phone := '+256 772 908 441',
    p_checkout_ref := 'TEST-QM-1'
  );

  v_order := (v_result ->> 'order_id')::uuid;
  ASSERT v_order IS NOT NULL, 'Checkout did not return an order';

  RESET ROLE;

  SELECT stock INTO v_stock_after FROM public.products WHERE id = v_product;
  ASSERT v_stock_after = v_stock_before - 1, 'Stock was not decremented';

  SELECT count(*) INTO v_income FROM public.finance_entries
  WHERE source_order_id = v_order AND type = 'income' AND deleted_at IS NULL;
  ASSERT v_income = 1, 'Exactly one income row expected';

  -- Re-running the trigger must not duplicate the income row.
  UPDATE public.orders SET status = 'processing' WHERE id = v_order;
  SELECT count(*) INTO v_income FROM public.finance_entries
  WHERE source_order_id = v_order AND type = 'income' AND deleted_at IS NULL;
  ASSERT v_income = 1, 'Income row duplicated after a status update';

  -- Cancelling restores stock and reverses the income row.
  PERFORM public.cancel_order(v_order);
  SELECT stock INTO v_stock_after FROM public.products WHERE id = v_product;
  ASSERT v_stock_after = v_stock_before, 'Stock was not restored on cancel';

  SELECT count(*) INTO v_income FROM public.finance_entries
  WHERE source_order_id = v_order AND deleted_at IS NULL;
  ASSERT v_income = 0, 'Income row was not reversed on cancel';
END $$;

-- --------------------------------------------------------------------
-- 5. Views exist and are queryable
-- --------------------------------------------------------------------
DO $$
DECLARE
  v_count integer;
BEGIN
  SELECT count(*) INTO v_count FROM public.vendor_sales_summary;
  ASSERT v_count >= 0, 'vendor_sales_summary is not queryable';

  SELECT count(*) INTO v_count FROM public.vendor_finance_summary;
  ASSERT v_count >= 0, 'vendor_finance_summary is not queryable';
END $$;

ROLLBACK;

\echo 'Phase 1 SQL checks passed.'
