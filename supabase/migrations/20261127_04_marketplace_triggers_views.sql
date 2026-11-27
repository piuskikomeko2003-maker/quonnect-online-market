-- ====================================================================
-- Phase 1 · Connected loop
--
--   1. order number + updated_at maintenance
--   2. stock commitment / restoration
--   3. automatic INCOME in finance_entries (transactions)
--   4. review + conversation counters
--   5. transactional RPCs used by the Online Market
--   6. reporting views
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. Housekeeping triggers
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.market_set_order_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.order_no IS NULL OR NEW.order_no = '' THEN
    NEW.order_no := 'QM-' || to_char(now() AT TIME ZONE 'Africa/Kampala', 'YYMMDD')
      || '-' || lpad(nextval('public.market_order_no_seq')::text, 6, '0');
  END IF;
  IF NEW.checkout_ref IS NULL OR NEW.checkout_ref = '' THEN
    NEW.checkout_ref := NEW.order_no;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_set_number ON public.orders;
CREATE TRIGGER orders_set_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.market_set_order_number();

CREATE OR REPLACE FUNCTION public.market_set_booking_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.booking_no IS NULL OR NEW.booking_no = '' THEN
    NEW.booking_no := 'BK-' || to_char(now() AT TIME ZONE 'Africa/Kampala', 'YYMMDD')
      || '-' || substr(replace(NEW.id::text, '-', ''), 1, 6);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_set_number ON public.bookings;
CREATE TRIGGER bookings_set_number
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.market_set_booking_number();

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'categories', 'customer_profiles', 'customer_addresses', 'promo_codes',
    'offers', 'cart_items', 'orders', 'bookings', 'conversations', 'reviews',
    'claims', 'vendor_applications', 'platform_settings'
  ] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I', t || '_set_updated_at', t);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      t || '_set_updated_at', t
    );
  END LOOP;
END $$;

-- --------------------------------------------------------------------
-- 2. Stock commitment and restoration
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.market_apply_order_stock(p_order_id uuid, p_direction integer)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  item record;
  v_stock integer;
BEGIN
  FOR item IN
    SELECT oi.product_id, oi.qty, oi.vendor_id
    FROM public.order_items oi
    WHERE oi.order_id = p_order_id AND oi.product_id IS NOT NULL
  LOOP
    SELECT stock INTO v_stock
    FROM public.products
    WHERE id = item.product_id
    FOR UPDATE;

    IF NOT FOUND THEN
      CONTINUE;
    END IF;

    IF p_direction < 0 AND v_stock < item.qty THEN
      RAISE EXCEPTION 'Not enough stock for product % (have %, need %)', item.product_id, v_stock, item.qty;
    END IF;

    UPDATE public.products
    SET stock = GREATEST(0, stock + (p_direction * item.qty))
    WHERE id = item.product_id;

    INSERT INTO public.stock_movements (vendor_id, product_id, delta, reason)
    VALUES (
      item.vendor_id,
      item.product_id,
      p_direction * item.qty,
      CASE WHEN p_direction < 0 THEN 'sale' ELSE 'adjustment' END
    );
  END LOOP;
END;
$$;

CREATE OR REPLACE FUNCTION public.market_order_stock_trigger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.stock_committed THEN
      PERFORM public.market_apply_order_stock(OLD.id, 1);
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF NOT NEW.stock_committed AND NEW.status IN ('paid', 'processing', 'dispatched', 'delivered', 'completed') THEN
      PERFORM public.market_apply_order_stock(NEW.id, -1);
      NEW.stock_committed := true;
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status = 'cancelled' AND OLD.stock_committed THEN
    PERFORM public.market_apply_order_stock(NEW.id, 1);
    NEW.stock_committed := false;
  ELSIF NEW.status IN ('paid', 'processing', 'dispatched', 'delivered', 'completed')
        AND NOT OLD.stock_committed
        AND NEW.status IS DISTINCT FROM OLD.status THEN
    PERFORM public.market_apply_order_stock(NEW.id, -1);
    NEW.stock_committed := true;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_commit_stock ON public.orders;
CREATE TRIGGER orders_commit_stock
  BEFORE INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.market_order_stock_trigger();

-- --------------------------------------------------------------------
-- 3. Automatic INCOME row for a paid order
--    transactions === finance_entries
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.market_sync_order_income()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_paid boolean;
  v_reversed boolean;
BEGIN
  v_paid := NEW.payment_status = 'paid'
    OR NEW.status IN ('paid', 'processing', 'dispatched', 'delivered', 'completed');
  v_reversed := NEW.status = 'cancelled' OR NEW.payment_status IN ('refunded', 'failed');

  IF v_paid AND NOT v_reversed THEN
    INSERT INTO public.finance_entries (
      vendor_id, type, category, amount, source, entry_date, notes,
      source_order_id, is_sample
    )
    VALUES (
      NEW.vendor_id,
      'income',
      'Online order',
      NEW.total,
      'auto_order',
      (COALESCE(NEW.paid_at, NEW.created_at) AT TIME ZONE 'Africa/Kampala')::date,
      'Marketplace order ' || COALESCE(NEW.order_no, NEW.id::text),
      NEW.id,
      false
    )
    ON CONFLICT (source_order_id) WHERE source_order_id IS NOT NULL
    DO UPDATE SET
      amount = EXCLUDED.amount,
      entry_date = EXCLUDED.entry_date,
      notes = EXCLUDED.notes,
      deleted_at = NULL
    WHERE public.finance_entries.deleted_at IS NOT NULL
       OR public.finance_entries.amount IS DISTINCT FROM EXCLUDED.amount;

  ELSIF v_reversed THEN
    UPDATE public.finance_entries
    SET deleted_at = now()
    WHERE source_order_id = NEW.id AND deleted_at IS NULL;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_sync_income ON public.orders;
CREATE TRIGGER orders_sync_income
  AFTER INSERT OR UPDATE OF payment_status, status, total ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.market_sync_order_income();

-- --------------------------------------------------------------------
-- 4. Rating + conversation counters
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.market_refresh_ratings(p_product_id uuid, p_vendor_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.products p
  SET rating_average = COALESCE((
        SELECT round(avg(r.rating)::numeric, 2) FROM public.reviews r WHERE r.product_id = p.id
      ), 0),
      review_count = COALESCE((
        SELECT count(*) FROM public.reviews r WHERE r.product_id = p.id
      ), 0)
  WHERE p.id = p_product_id;

  UPDATE public.vendors v
  SET rating_average = COALESCE((
        SELECT round(avg(r.rating)::numeric, 2) FROM public.reviews r WHERE r.vendor_id = v.id
      ), 0),
      review_count = COALESCE((
        SELECT count(*) FROM public.reviews r WHERE r.vendor_id = v.id
      ), 0)
  WHERE v.id = p_vendor_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.market_review_aggregate()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.market_refresh_ratings(OLD.product_id, OLD.vendor_id);
    RETURN OLD;
  END IF;

  PERFORM public.market_refresh_ratings(NEW.product_id, NEW.vendor_id);
  IF TG_OP = 'UPDATE' AND (OLD.product_id IS DISTINCT FROM NEW.product_id OR OLD.vendor_id IS DISTINCT FROM NEW.vendor_id) THEN
    PERFORM public.market_refresh_ratings(OLD.product_id, OLD.vendor_id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS reviews_refresh_ratings ON public.reviews;
CREATE TRIGGER reviews_refresh_ratings
  AFTER INSERT OR UPDATE OR DELETE ON public.reviews
  FOR EACH ROW EXECUTE FUNCTION public.market_review_aggregate();

CREATE OR REPLACE FUNCTION public.market_touch_conversation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE public.conversations
  SET last_message_at = NEW.created_at
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_touch_conversation ON public.messages;
CREATE TRIGGER messages_touch_conversation
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.market_touch_conversation();

CREATE OR REPLACE FUNCTION public.market_follow_counter()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.vendors SET followers_count = followers_count + 1 WHERE id = NEW.vendor_id;
    RETURN NEW;
  END IF;
  UPDATE public.vendors SET followers_count = GREATEST(0, followers_count - 1) WHERE id = OLD.vendor_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS vendor_follows_counter ON public.vendor_follows;
CREATE TRIGGER vendor_follows_counter
  AFTER INSERT OR DELETE ON public.vendor_follows
  FOR EACH ROW EXECUTE FUNCTION public.market_follow_counter();

-- --------------------------------------------------------------------
-- 5. Notifications for order + chat events
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.market_notify_order()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_vendor_user uuid;
BEGIN
  SELECT v.user_id INTO v_vendor_user FROM public.vendors v WHERE v.id = NEW.vendor_id;

  IF TG_OP = 'INSERT' THEN
    IF v_vendor_user IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, title, body, kind)
      VALUES (
        v_vendor_user,
        'New marketplace order ' || COALESCE(NEW.order_no, ''),
        COALESCE(NEW.buyer_name, 'A customer') || ' placed an order for UGX '
          || to_char(NEW.total, 'FM999G999G999G999') || '.',
        'order'
      );
    END IF;
    RETURN NEW;
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.notifications (user_id, title, body, kind)
    VALUES (
      NEW.customer_id,
      'Order ' || COALESCE(NEW.order_no, '') || ' is now ' || replace(NEW.status, '_', ' '),
      'Track the latest status from your account.',
      'order'
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_notify ON public.orders;
CREATE TRIGGER orders_notify
  AFTER INSERT OR UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.market_notify_order();

CREATE OR REPLACE FUNCTION public.market_notify_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_customer uuid;
  v_vendor_user uuid;
  v_target uuid;
BEGIN
  SELECT c.customer_id, v.user_id
  INTO v_customer, v_vendor_user
  FROM public.conversations c
  JOIN public.vendors v ON v.id = c.vendor_id
  WHERE c.id = NEW.conversation_id;

  v_target := CASE WHEN NEW.sender_id = v_customer THEN v_vendor_user ELSE v_customer END;

  IF v_target IS NOT NULL AND v_target <> NEW.sender_id THEN
    INSERT INTO public.notifications (user_id, title, body, kind)
    VALUES (v_target, 'New message', left(NEW.body, 160), 'system');
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_notify ON public.messages;
CREATE TRIGGER messages_notify
  AFTER INSERT ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.market_notify_message();

-- --------------------------------------------------------------------
-- 6. RPCs
-- --------------------------------------------------------------------

-- Become a vendor on the same account (no new signup).
CREATE OR REPLACE FUNCTION public.become_vendor(
  p_business_name text,
  p_category text DEFAULT NULL,
  p_location text DEFAULT NULL,
  p_phone text DEFAULT NULL,
  p_description text DEFAULT NULL,
  p_logo_url text DEFAULT NULL,
  p_banner_url text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_id uuid;
  v_email text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in first';
  END IF;
  IF COALESCE(trim(p_business_name), '') = '' THEN
    RAISE EXCEPTION 'Business name is required';
  END IF;

  SELECT id INTO v_id
  FROM public.vendors
  WHERE owner_id = v_uid OR user_id = v_uid
  LIMIT 1;

  IF v_id IS NOT NULL THEN
    RETURN v_id;
  END IF;

  SELECT email INTO v_email FROM auth.users WHERE id = v_uid;

  INSERT INTO public.vendors (
    user_id, owner_id, business_name, stall_name, category, region, location,
    phone, email, description, logo_url, banner_url, is_market_active, is_verified
  )
  VALUES (
    v_uid, v_uid, trim(p_business_name), trim(p_business_name), p_category,
    p_location, p_location, p_phone, v_email, p_description, p_logo_url,
    p_banner_url, true, false
  )
  RETURNING id INTO v_id;

  UPDATE public.profiles
  SET role = 'vendor'
  WHERE id = v_uid AND role = 'customer';

  RETURN v_id;
END;
$$;

-- Atomic checkout for one vendor group. Creates the order, snapshots items,
-- derives prices/discount/delivery server-side, then confirms payment so the
-- stock and income triggers fire exactly once.
CREATE OR REPLACE FUNCTION public.checkout_order(
  p_vendor_id uuid,
  p_items jsonb,
  p_delivery_method text DEFAULT 'pickup',
  p_promo_code text DEFAULT NULL,
  p_delivery_address jsonb DEFAULT NULL,
  p_payment_method text DEFAULT 'Cash',
  p_buyer_name text DEFAULT NULL,
  p_buyer_phone text DEFAULT NULL,
  p_notes text DEFAULT NULL,
  p_checkout_id uuid DEFAULT NULL,
  p_checkout_ref text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_order_id uuid;
  v_order_no text;
  v_subtotal numeric(14, 2) := 0;
  v_delivery numeric(14, 2) := 0;
  v_discount numeric(14, 2) := 0;
  v_commission numeric(14, 2) := 0;
  v_total numeric(14, 2) := 0;
  v_rate numeric := 0.08;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_qty integer;
  v_unit numeric(14, 2);
  v_promo public.promo_codes%ROWTYPE;
  v_vendor record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Sign in to checkout';
  END IF;

  SELECT id, is_market_active, is_verified, deleted_at INTO v_vendor
  FROM public.vendors WHERE id = p_vendor_id;

  IF NOT FOUND OR v_vendor.is_market_active IS NOT TRUE OR v_vendor.is_verified IS NOT TRUE OR v_vendor.deleted_at IS NOT NULL THEN
    RAISE EXCEPTION 'This stall is not accepting orders';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Cart is empty';
  END IF;

  SELECT COALESCE((value->>'rate')::numeric, 0.08) INTO v_rate
  FROM public.platform_settings WHERE key = 'commission_rate';
  v_rate := COALESCE(v_rate, 0.08);

  INSERT INTO public.orders (
    checkout_id, checkout_ref, customer_id, vendor_id, status, payment_status,
    payment_method, delivery_method, delivery_address, buyer_name, buyer_phone,
    notes, subtotal, delivery_fee, discount, commission, total, payout
  )
  VALUES (
    COALESCE(p_checkout_id, gen_random_uuid()), p_checkout_ref, v_uid, p_vendor_id,
    'pending_payment', 'pending', p_payment_method, p_delivery_method,
    p_delivery_address, p_buyer_name, p_buyer_phone, p_notes,
    0, 0, 0, 0, 0, 0
  )
  RETURNING id, order_no INTO v_order_id, v_order_no;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := GREATEST(1, COALESCE((v_item->>'qty')::integer, 1));

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id')::uuid
    FOR UPDATE;

    IF NOT FOUND OR v_product.vendor_id <> p_vendor_id OR v_product.deleted_at IS NOT NULL OR v_product.is_active IS NOT TRUE THEN
      RAISE EXCEPTION 'A product in your cart is no longer available';
    END IF;
    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Not enough stock for %', v_product.name;
    END IF;

    v_unit := round(v_product.price * (1 - COALESCE(v_product.discount_pct, 0)::numeric / 100), 2);

    -- An accepted private offer replaces the listed price for this line.
    IF public.is_uuid(v_item->>'offer_id') THEN
      SELECT COALESCE(o.counter_amount, o.amount) INTO v_unit
      FROM public.offers o
      WHERE o.id = (v_item->>'offer_id')::uuid
        AND o.customer_id = v_uid
        AND o.product_id = v_product.id
        AND o.vendor_id = p_vendor_id
        AND o.status = 'accepted'
      LIMIT 1;

      IF v_unit IS NULL THEN
        RAISE EXCEPTION 'That offer is not accepted or does not belong to you';
      END IF;
    END IF;

    v_subtotal := v_subtotal + (v_unit * v_qty);

    IF p_delivery_method <> 'pickup' THEN
      v_delivery := GREATEST(
        v_delivery,
        COALESCE((v_product.market_meta -> 'delivery' ->> p_delivery_method)::numeric, 0)
      );
    END IF;

    INSERT INTO public.order_items (
      order_id, vendor_id, product_id, product_name, image_url, qty,
      unit_price, total, size, color, offer_id
    )
    VALUES (
      v_order_id, p_vendor_id, v_product.id, v_product.name,
      COALESCE(v_product.photo_url, v_product.photo_urls[1]),
      v_qty, v_unit, v_unit * v_qty,
      NULLIF(v_item->>'size', ''), NULLIF(v_item->>'color', ''),
      CASE WHEN public.is_uuid(v_item->>'offer_id') THEN (v_item->>'offer_id')::uuid ELSE NULL END
    );
  END LOOP;

  IF p_promo_code IS NOT NULL AND trim(p_promo_code) <> '' THEN
    SELECT * INTO v_promo
    FROM public.promo_codes
    WHERE vendor_id = p_vendor_id
      AND upper(code) = upper(trim(p_promo_code))
      AND is_active = true
    LIMIT 1;

    IF FOUND AND v_subtotal >= v_promo.min_spend THEN
      v_discount := LEAST(round(v_subtotal * v_promo.percent / 100, 2), v_promo.max_discount);
    END IF;
  END IF;

  v_commission := round(GREATEST(0, v_subtotal - v_discount) * v_rate, 2);
  v_total := GREATEST(0, v_subtotal - v_discount + v_delivery);

  UPDATE public.orders
  SET subtotal = v_subtotal,
      delivery_fee = v_delivery,
      discount = v_discount,
      commission = v_commission,
      total = v_total,
      payout = GREATEST(0, v_total - v_commission),
      status = 'paid',
      payment_status = 'paid',
      paid_at = now(),
      escrow_held = true
  WHERE id = v_order_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'checkout_id', COALESCE(p_checkout_id, v_order_id),
    'total', v_total,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'delivery_fee', v_delivery
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.advance_order_status(p_order_id uuid, p_status text)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF NOT public.is_vendor_owner(v_order.vendor_id) AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not your order';
  END IF;
  IF p_status NOT IN ('processing', 'dispatched', 'delivered', 'cancelled') THEN
    RAISE EXCEPTION 'Invalid fulfilment status';
  END IF;
  IF v_order.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Order is already closed';
  END IF;

  UPDATE public.orders
  SET status = p_status,
      cancelled_at = CASE WHEN p_status = 'cancelled' THEN now() ELSE cancelled_at END,
      tracking_code = CASE
        WHEN p_status = 'dispatched' AND tracking_code IS NULL
          THEN 'TRK-' || lpad((floor(random() * 90000) + 10000)::int::text, 5, '0')
        ELSE tracking_code END
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_order_delivery(p_order_id uuid)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF v_order.customer_id <> auth.uid() AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not your order';
  END IF;
  IF v_order.status NOT IN ('delivered', 'dispatched') THEN
    RAISE EXCEPTION 'Order is not ready to confirm';
  END IF;

  UPDATE public.orders
  SET status = 'completed', escrow_held = false, confirmed_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id uuid)
RETURNS public.orders
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF v_order.customer_id <> auth.uid()
     AND NOT public.is_vendor_owner(v_order.vendor_id)
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Not your order';
  END IF;
  IF v_order.status IN ('completed', 'cancelled') THEN
    RAISE EXCEPTION 'Order is already closed';
  END IF;

  UPDATE public.orders
  SET status = 'cancelled',
      payment_status = CASE WHEN payment_status = 'paid' THEN 'refunded' ELSE payment_status END,
      escrow_held = false,
      cancelled_at = now()
  WHERE id = p_order_id
  RETURNING * INTO v_order;

  RETURN v_order;
END;
$$;

CREATE OR REPLACE FUNCTION public.open_order_claim(
  p_order_id uuid,
  p_reason text,
  p_detail text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_order public.orders%ROWTYPE;
  v_claim uuid;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF v_order.customer_id <> auth.uid() THEN RAISE EXCEPTION 'Not your order'; END IF;

  INSERT INTO public.claims (
    order_id, order_ref, vendor_id, customer_id, buyer_name, reason, detail, amount, status
  )
  VALUES (
    v_order.id, v_order.order_no, v_order.vendor_id, v_order.customer_id,
    v_order.buyer_name, p_reason, p_detail, v_order.total, 'open'
  )
  RETURNING id INTO v_claim;

  UPDATE public.orders SET status = 'disputed' WHERE id = p_order_id;

  RETURN v_claim;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_vendor_status(
  p_vendor_id uuid,
  p_verified boolean,
  p_active boolean
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'Admin only'; END IF;
  UPDATE public.vendors
  SET is_verified = p_verified,
      is_market_active = p_active
  WHERE id = p_vendor_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.mark_conversation_read(p_conversation_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = p_conversation_id
      AND (c.customer_id = auth.uid() OR public.is_vendor_owner(c.vendor_id) OR public.is_admin())
  ) THEN
    RAISE EXCEPTION 'Not your conversation';
  END IF;

  UPDATE public.messages
  SET read_at = now()
  WHERE conversation_id = p_conversation_id
    AND sender_id <> auth.uid()
    AND read_at IS NULL;
END;
$$;

-- --------------------------------------------------------------------
-- 7. Reporting views
-- --------------------------------------------------------------------
CREATE OR REPLACE VIEW public.vendor_sales_summary
WITH (security_invoker = true) AS
WITH base AS (
  SELECT
    o.vendor_id,
    (o.created_at AT TIME ZONE 'Africa/Kampala')::date AS sale_date,
    date_trunc('month', (o.created_at AT TIME ZONE 'Africa/Kampala')::date)::date AS sale_month,
    o.status,
    o.total,
    o.commission,
    o.payout
  FROM public.orders o
)
SELECT
  b.vendor_id,
  b.sale_date,
  b.sale_month,
  count(*) FILTER (WHERE b.status <> 'cancelled') AS order_count,
  COALESCE(sum(b.total) FILTER (WHERE b.status <> 'cancelled'), 0)::numeric(14, 2) AS revenue,
  COALESCE(sum(b.commission) FILTER (WHERE b.status <> 'cancelled'), 0)::numeric(14, 2) AS commission,
  COALESCE(sum(b.payout) FILTER (WHERE b.status <> 'cancelled'), 0)::numeric(14, 2) AS vendor_payout,
  (
    SELECT p.name
    FROM public.order_items oi
    JOIN public.products p ON p.id = oi.product_id
    WHERE oi.vendor_id = b.vendor_id
      AND date_trunc('month', (oi.created_at AT TIME ZONE 'Africa/Kampala')::date) = b.sale_month
    GROUP BY p.name
    ORDER BY sum(oi.qty) DESC
    LIMIT 1
  ) AS top_product_name
FROM base b
GROUP BY b.vendor_id, b.sale_date, b.sale_month;

CREATE OR REPLACE VIEW public.vendor_finance_summary
WITH (security_invoker = true) AS
SELECT
  f.vendor_id,
  COALESCE(sum(f.amount) FILTER (WHERE f.type = 'income'), 0)::numeric(14, 2) AS income,
  COALESCE(sum(f.amount) FILTER (WHERE f.type = 'expense'), 0)::numeric(14, 2) AS expenses,
  COALESCE(sum(CASE WHEN f.type = 'income' THEN f.amount ELSE -f.amount END), 0)::numeric(14, 2) AS profit,
  count(*) AS entry_count
FROM public.finance_entries f
WHERE f.deleted_at IS NULL
GROUP BY f.vendor_id;

-- --------------------------------------------------------------------
-- 8. Function grants
-- --------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.become_vendor(text, text, text, text, text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.checkout_order(uuid, jsonb, text, text, jsonb, text, text, text, text, uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.advance_order_status(uuid, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.confirm_order_delivery(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_order(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.open_order_claim(uuid, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_set_vendor_status(uuid, boolean, boolean) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.mark_conversation_read(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_apply_order_stock(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_refresh_ratings(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_order_stock_trigger() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_sync_order_income() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_review_aggregate() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_touch_conversation() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_notify_order() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_notify_message() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_set_order_number() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_set_booking_number() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.market_follow_counter() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.become_vendor(text, text, text, text, text, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.checkout_order(uuid, jsonb, text, text, jsonb, text, text, text, text, uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.advance_order_status(uuid, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.confirm_order_delivery(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.open_order_claim(uuid, text, text) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_set_vendor_status(uuid, boolean, boolean) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.mark_conversation_read(uuid) TO authenticated, service_role;

NOTIFY pgrst, 'reload schema';
