-- ====================================================================
-- Phase 1 · Marketplace RLS
--
-- Every marketplace table has RLS enabled. Policies are additive; existing
-- Vendor App policies stay in place.
--
--   anon          read published products, verified active stalls,
--                 categories, reviews, active promos
--   customer      own profile/addresses/cart/orders/reviews/messages
--   vendor        rows scoped to a vendor they own
--   admin         everything
-- ====================================================================

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customer_addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.promo_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.watchlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vendor_follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- --------------------------------------------------------------------
-- Public catalogue
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Public reads active categories" ON public.categories;
CREATE POLICY "Public reads active categories" ON public.categories
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Admins manage categories" ON public.categories;
CREATE POLICY "Admins manage categories" ON public.categories
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- The Vendor App intentionally removed public product reads. The market
-- needs them back, but only for published rows owned by a verified vendor.
DROP POLICY IF EXISTS "Public reads published market products" ON public.products;
CREATE POLICY "Public reads published market products" ON public.products
  FOR SELECT TO anon, authenticated
  USING (
    is_active = true
    AND deleted_at IS NULL
    AND EXISTS (
      SELECT 1 FROM public.vendors v
      WHERE v.id = products.vendor_id
        AND v.is_market_active = true
        AND v.is_verified = true
        AND v.deleted_at IS NULL
    )
  );

DROP POLICY IF EXISTS "Admins manage products" ON public.products;
CREATE POLICY "Admins manage products" ON public.products
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public reads active promo codes" ON public.promo_codes;
CREATE POLICY "Public reads active promo codes" ON public.promo_codes
  FOR SELECT TO anon, authenticated USING (is_active = true);

DROP POLICY IF EXISTS "Vendors manage promo codes" ON public.promo_codes;
CREATE POLICY "Vendors manage promo codes" ON public.promo_codes
  FOR ALL USING (public.is_vendor_owner(vendor_id)) WITH CHECK (public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Admins manage promo codes" ON public.promo_codes;
CREATE POLICY "Admins manage promo codes" ON public.promo_codes
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public reads reviews" ON public.reviews;
CREATE POLICY "Public reads reviews" ON public.reviews
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Customers write own reviews" ON public.reviews;
CREATE POLICY "Customers write own reviews" ON public.reviews
  FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() AND is_verified = false);

DROP POLICY IF EXISTS "Customers update own reviews" ON public.reviews;
CREATE POLICY "Customers update own reviews" ON public.reviews
  FOR UPDATE USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Customers delete own reviews" ON public.reviews;
CREATE POLICY "Customers delete own reviews" ON public.reviews
  FOR DELETE USING (customer_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Vendors read own reviews" ON public.reviews;
CREATE POLICY "Vendors read own reviews" ON public.reviews
  FOR SELECT USING (public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Admins manage reviews" ON public.reviews;
CREATE POLICY "Admins manage reviews" ON public.reviews
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public reads bids" ON public.bids;
CREATE POLICY "Public reads bids" ON public.bids
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Customers place own bids" ON public.bids;
CREATE POLICY "Customers place own bids" ON public.bids
  FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage bids" ON public.bids;
CREATE POLICY "Admins manage bids" ON public.bids
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Buyer identity
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers read own profile" ON public.customer_profiles;
CREATE POLICY "Customers read own profile" ON public.customer_profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Customers insert own profile" ON public.customer_profiles;
CREATE POLICY "Customers insert own profile" ON public.customer_profiles
  FOR INSERT WITH CHECK (id = auth.uid());

DROP POLICY IF EXISTS "Customers update own profile" ON public.customer_profiles;
CREATE POLICY "Customers update own profile" ON public.customer_profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage customer profiles" ON public.customer_profiles;
CREATE POLICY "Admins manage customer profiles" ON public.customer_profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Customers manage own addresses" ON public.customer_addresses;
CREATE POLICY "Customers manage own addresses" ON public.customer_addresses
  FOR ALL USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage customer addresses" ON public.customer_addresses;
CREATE POLICY "Admins manage customer addresses" ON public.customer_addresses
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Cart
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers manage own cart" ON public.cart_items;
CREATE POLICY "Customers manage own cart" ON public.cart_items
  FOR ALL USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage carts" ON public.cart_items;
CREATE POLICY "Admins manage carts" ON public.cart_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Orders
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers read own orders" ON public.orders;
CREATE POLICY "Customers read own orders" ON public.orders
  FOR SELECT USING (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin());

-- Orders are created only through public.checkout_order(), which validates
-- prices, stock and promos server-side. A direct insert policy would let a
-- customer forge totals or payment status.

DROP POLICY IF EXISTS "Vendors update own orders" ON public.orders;
CREATE POLICY "Vendors update own orders" ON public.orders
  FOR UPDATE USING (public.is_vendor_owner(vendor_id)) WITH CHECK (public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Admins manage orders" ON public.orders;
CREATE POLICY "Admins manage orders" ON public.orders
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Order items follow order access" ON public.order_items;
CREATE POLICY "Order items follow order access" ON public.order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND (o.customer_id = auth.uid() OR public.is_vendor_owner(o.vendor_id) OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Admins manage order items" ON public.order_items;
CREATE POLICY "Admins manage order items" ON public.order_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Vendors may only move fulfilment fields, never totals or ownership.
CREATE OR REPLACE FUNCTION public.guard_vendor_order_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF public.is_vendor_owner(OLD.vendor_id) THEN
    IF NEW.customer_id IS DISTINCT FROM OLD.customer_id
       OR NEW.vendor_id IS DISTINCT FROM OLD.vendor_id
       OR NEW.total IS DISTINCT FROM OLD.total
       OR NEW.subtotal IS DISTINCT FROM OLD.subtotal
       OR NEW.delivery_fee IS DISTINCT FROM OLD.delivery_fee
       OR NEW.discount IS DISTINCT FROM OLD.discount
       OR NEW.commission IS DISTINCT FROM OLD.commission
       OR NEW.payout IS DISTINCT FROM OLD.payout
       OR NEW.payment_status IS DISTINCT FROM OLD.payment_status
       OR NEW.payment_method IS DISTINCT FROM OLD.payment_method
       OR NEW.delivery_address IS DISTINCT FROM OLD.delivery_address THEN
      RAISE EXCEPTION 'Vendors can only update order fulfilment fields';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS orders_guard_vendor_update ON public.orders;
CREATE TRIGGER orders_guard_vendor_update
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_vendor_order_update();

-- --------------------------------------------------------------------
-- Bookings
-- --------------------------------------------------------------------
-- Legacy policy allowed anyone (including anon) to insert bookings.
DROP POLICY IF EXISTS "Public customers insert bookings" ON public.bookings;

DROP POLICY IF EXISTS "Customers manage own bookings" ON public.bookings;
CREATE POLICY "Customers manage own bookings" ON public.bookings
  FOR ALL USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Vendors read own bookings" ON public.bookings;
CREATE POLICY "Vendors read own bookings" ON public.bookings
  FOR SELECT USING (public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Vendors update own bookings" ON public.bookings;
CREATE POLICY "Vendors update own bookings" ON public.bookings
  FOR UPDATE USING (public.is_vendor_owner(vendor_id)) WITH CHECK (public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Admins manage bookings" ON public.bookings;
CREATE POLICY "Admins manage bookings" ON public.bookings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Conversations and messages
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Participants read conversations" ON public.conversations;
CREATE POLICY "Participants read conversations" ON public.conversations
  FOR SELECT USING (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin());

DROP POLICY IF EXISTS "Customers start conversations" ON public.conversations;
CREATE POLICY "Customers start conversations" ON public.conversations
  FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Participants update conversations" ON public.conversations;
CREATE POLICY "Participants update conversations" ON public.conversations
  FOR UPDATE USING (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage conversations" ON public.conversations;
CREATE POLICY "Admins manage conversations" ON public.conversations
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Participants read messages" ON public.messages;
CREATE POLICY "Participants read messages" ON public.messages
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.customer_id = auth.uid() OR public.is_vendor_owner(c.vendor_id) OR public.is_admin())
    )
  );

DROP POLICY IF EXISTS "Participants send messages" ON public.messages;
CREATE POLICY "Participants send messages" ON public.messages
  FOR INSERT TO authenticated WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.customer_id = auth.uid() OR public.is_vendor_owner(c.vendor_id))
    )
  );

DROP POLICY IF EXISTS "Participants mark messages read" ON public.messages;
CREATE POLICY "Participants mark messages read" ON public.messages
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = messages.conversation_id
        AND (c.customer_id = auth.uid() OR public.is_vendor_owner(c.vendor_id) OR public.is_admin())
    )
  )
  WITH CHECK (true);

DROP POLICY IF EXISTS "Admins manage messages" ON public.messages;
CREATE POLICY "Admins manage messages" ON public.messages
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Participants may only mark messages read; they cannot rewrite history.
CREATE OR REPLACE FUNCTION public.guard_message_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.body IS DISTINCT FROM OLD.body
     OR NEW.sender_id IS DISTINCT FROM OLD.sender_id
     OR NEW.sender_role IS DISTINCT FROM OLD.sender_role
     OR NEW.conversation_id IS DISTINCT FROM OLD.conversation_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'Messages can only be marked as read';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS messages_guard_update ON public.messages;
CREATE TRIGGER messages_guard_update
  BEFORE UPDATE ON public.messages
  FOR EACH ROW EXECUTE FUNCTION public.guard_message_update();

-- --------------------------------------------------------------------
-- Offers and claims
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Participants read offers" ON public.offers;
CREATE POLICY "Participants read offers" ON public.offers
  FOR SELECT USING (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin());

DROP POLICY IF EXISTS "Customers create own offers" ON public.offers;
CREATE POLICY "Customers create own offers" ON public.offers
  FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() AND status = 'pending');

DROP POLICY IF EXISTS "Participants update offers" ON public.offers;
CREATE POLICY "Participants update offers" ON public.offers
  FOR UPDATE USING (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin())
  WITH CHECK (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage offers" ON public.offers;
CREATE POLICY "Admins manage offers" ON public.offers
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Participants read claims" ON public.claims;
CREATE POLICY "Participants read claims" ON public.claims
  FOR SELECT USING (customer_id = auth.uid() OR public.is_vendor_owner(vendor_id) OR public.is_admin());

DROP POLICY IF EXISTS "Customers open own claims" ON public.claims;
CREATE POLICY "Customers open own claims" ON public.claims
  FOR INSERT TO authenticated WITH CHECK (customer_id = auth.uid() AND status = 'open');

DROP POLICY IF EXISTS "Vendors update own claims" ON public.claims;
CREATE POLICY "Vendors update own claims" ON public.claims
  FOR UPDATE USING (public.is_vendor_owner(vendor_id)) WITH CHECK (public.is_vendor_owner(vendor_id));

DROP POLICY IF EXISTS "Admins manage claims" ON public.claims;
CREATE POLICY "Admins manage claims" ON public.claims
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Vendor applications
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Applicants read own application" ON public.vendor_applications;
CREATE POLICY "Applicants read own application" ON public.vendor_applications
  FOR SELECT USING (applicant_user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Applicants submit application" ON public.vendor_applications;
CREATE POLICY "Applicants submit application" ON public.vendor_applications
  FOR INSERT WITH CHECK (
    (applicant_user_id = auth.uid() OR applicant_user_id IS NULL)
    AND status = 'pending'
  );

DROP POLICY IF EXISTS "Admins manage applications" ON public.vendor_applications;
CREATE POLICY "Admins manage applications" ON public.vendor_applications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Engagement
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Customers manage own watchlist" ON public.watchlist_items;
CREATE POLICY "Customers manage own watchlist" ON public.watchlist_items
  FOR ALL USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage watchlists" ON public.watchlist_items;
CREATE POLICY "Admins manage watchlists" ON public.watchlist_items
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Customers manage own follows" ON public.vendor_follows;
CREATE POLICY "Customers manage own follows" ON public.vendor_follows
  FOR ALL USING (customer_id = auth.uid()) WITH CHECK (customer_id = auth.uid());

DROP POLICY IF EXISTS "Admins manage follows" ON public.vendor_follows;
CREATE POLICY "Admins manage follows" ON public.vendor_follows
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users read own notifications" ON public.notifications;
CREATE POLICY "Users read own notifications" ON public.notifications
  FOR SELECT USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Users update own notifications" ON public.notifications;
CREATE POLICY "Users update own notifications" ON public.notifications
  FOR UPDATE USING (user_id = auth.uid() OR public.is_admin())
  WITH CHECK (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage notifications" ON public.notifications;
CREATE POLICY "Admins manage notifications" ON public.notifications
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- Platform settings and finance
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Public reads platform settings" ON public.platform_settings;
CREATE POLICY "Public reads platform settings" ON public.platform_settings
  FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Admins manage platform settings" ON public.platform_settings;
CREATE POLICY "Admins manage platform settings" ON public.platform_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins manage finance entries" ON public.finance_entries;
CREATE POLICY "Admins manage finance entries" ON public.finance_entries
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

NOTIFY pgrst, 'reload schema';
