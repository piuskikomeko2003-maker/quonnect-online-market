-- ====================================================================
-- Phase 1 · Marketplace core schema
--
-- Additive only. Existing Vendor App tables are reused and extended:
--   vendors       -> source of truth for stall/business
--   products      -> source of truth for listings
--   finance_entries -> source of truth for transactions
--
-- New tables hold the public marketplace loop (buyer identity, cart,
-- orders, bookings, chat, reviews, offers, claims, notifications).
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. Global marketplace categories
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  blurb text,
  icon text,
  image_url text,
  sort_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_active_order ON public.categories (is_active, sort_order);

-- --------------------------------------------------------------------
-- 2. Extend products with marketplace fields
-- --------------------------------------------------------------------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS currency text NOT NULL DEFAULT 'UGX';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_featured boolean NOT NULL DEFAULT false;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS low_stock_threshold integer NOT NULL DEFAULT 3;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS condition text NOT NULL DEFAULT 'New';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS market_meta jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS rating_average numeric(3, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0;

UPDATE public.products
SET low_stock_threshold = COALESCE(min_stock_alert, 3)
WHERE low_stock_threshold IS NULL OR low_stock_threshold = 3;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'products' AND column_name = 'is_low_stock'
  ) THEN
    ALTER TABLE public.products
      ADD COLUMN is_low_stock boolean GENERATED ALWAYS AS (stock <= low_stock_threshold) STORED;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_products_category ON public.products (category_id);
CREATE INDEX IF NOT EXISTS idx_products_featured ON public.products (is_featured) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_products_market ON public.products (vendor_id, is_active, deleted_at);

-- Keep the Vendor App's min_stock_alert and the marketplace low_stock_threshold
-- in sync, whichever side writes first.
CREATE OR REPLACE FUNCTION public.sync_product_low_stock_threshold()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.low_stock_threshold IS NULL THEN
      NEW.low_stock_threshold := COALESCE(NEW.min_stock_alert, 3);
    END IF;
  ELSIF NEW.min_stock_alert IS DISTINCT FROM OLD.min_stock_alert THEN
    NEW.low_stock_threshold := NEW.min_stock_alert;
  ELSIF NEW.low_stock_threshold IS DISTINCT FROM OLD.low_stock_threshold THEN
    NEW.min_stock_alert := NEW.low_stock_threshold;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS products_sync_low_stock ON public.products;
CREATE TRIGGER products_sync_low_stock
  BEFORE INSERT OR UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.sync_product_low_stock_threshold();

-- --------------------------------------------------------------------
-- 3. Buyer identity (does NOT touch the Vendor App's `customers` CRM)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  default_address text,
  city text,
  region text,
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text NOT NULL DEFAULT 'Home',
  recipient text,
  phone text,
  line1 text NOT NULL,
  city text,
  region text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_customer ON public.customer_addresses (customer_id, created_at DESC);

-- --------------------------------------------------------------------
-- 4. Promotions
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.promo_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  code text NOT NULL,
  percent integer NOT NULL CHECK (percent BETWEEN 0 AND 90),
  max_discount numeric(14, 2) NOT NULL DEFAULT 0 CHECK (max_discount >= 0),
  min_spend numeric(14, 2) NOT NULL DEFAULT 0 CHECK (min_spend >= 0),
  label text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (vendor_id, code)
);

CREATE INDEX IF NOT EXISTS idx_promo_codes_vendor ON public.promo_codes (vendor_id, is_active);

-- --------------------------------------------------------------------
-- 5. Offers (negotiation) and bids (auctions)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_name text,
  amount numeric(14, 2) NOT NULL CHECK (amount >= 0),
  list_price numeric(14, 2) NOT NULL DEFAULT 0,
  message text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'countered', 'declined')),
  counter_amount numeric(14, 2),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_offers_vendor_status ON public.offers (vendor_id, status);
CREATE INDEX IF NOT EXISTS idx_offers_customer ON public.offers (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_offers_product ON public.offers (product_id);

CREATE TABLE IF NOT EXISTS public.bids (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_name text,
  amount numeric(14, 2) NOT NULL CHECK (amount >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bids_product ON public.bids (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bids_customer ON public.bids (customer_id);

-- --------------------------------------------------------------------
-- 6. Cart
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.cart_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  qty integer NOT NULL DEFAULT 1 CHECK (qty > 0),
  size text,
  color text,
  unit_price numeric(14, 2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  offer_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_cart_items_unique_line
  ON public.cart_items (
    customer_id,
    product_id,
    COALESCE(size, ''),
    COALESCE(color, ''),
    COALESCE(offer_id::text, '')
  );
CREATE INDEX IF NOT EXISTS idx_cart_items_customer ON public.cart_items (customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_vendor ON public.cart_items (vendor_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product ON public.cart_items (product_id);

-- --------------------------------------------------------------------
-- 7. Orders + order items
-- --------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.market_order_no_seq;

CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  checkout_id uuid NOT NULL DEFAULT gen_random_uuid(),
  checkout_ref text,
  order_no text UNIQUE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending_payment'
    CHECK (status IN ('pending_payment', 'paid', 'processing', 'dispatched', 'delivered', 'completed', 'cancelled', 'disputed')),
  payment_status text NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'refunded', 'failed')),
  payment_method text,
  delivery_method text NOT NULL DEFAULT 'pickup'
    CHECK (delivery_method IN ('boda', 'shipping', 'pickup')),
  currency text NOT NULL DEFAULT 'UGX',
  subtotal numeric(14, 2) NOT NULL DEFAULT 0 CHECK (subtotal >= 0),
  delivery_fee numeric(14, 2) NOT NULL DEFAULT 0 CHECK (delivery_fee >= 0),
  discount numeric(14, 2) NOT NULL DEFAULT 0 CHECK (discount >= 0),
  commission numeric(14, 2) NOT NULL DEFAULT 0 CHECK (commission >= 0),
  total numeric(14, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  payout numeric(14, 2) NOT NULL DEFAULT 0 CHECK (payout >= 0),
  delivery_address jsonb,
  buyer_name text,
  buyer_phone text,
  notes text,
  tracking_code text,
  pickup_code text,
  escrow_held boolean NOT NULL DEFAULT true,
  stock_committed boolean NOT NULL DEFAULT false,
  paid_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_customer ON public.orders (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_vendor ON public.orders (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_checkout ON public.orders (checkout_id);

CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  image_url text,
  qty integer NOT NULL DEFAULT 1 CHECK (qty > 0),
  unit_price numeric(14, 2) NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  total numeric(14, 2) NOT NULL DEFAULT 0 CHECK (total >= 0),
  size text,
  color text,
  offer_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items (order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_vendor ON public.order_items (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON public.order_items (product_id);

-- --------------------------------------------------------------------
-- 8. Bookings
--
-- The Vendor App already has a legacy `bookings` table (vendor-scoped
-- service bookings). Reuse it: add marketplace columns and keep writing the
-- legacy columns so existing reports and RLS policies still work.
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_no text UNIQUE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  title text,
  booking_date date NOT NULL DEFAULT CURRENT_DATE,
  time_slot text,
  contact_name text,
  contact_phone text,
  status text NOT NULL DEFAULT 'pending',
  total numeric(14, 2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS booking_no text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS customer_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS title text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS time_slot text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS total numeric(14, 2) NOT NULL DEFAULT 0;

-- Legacy Vendor App columns, kept for compatibility. Existing deployments
-- already have them; these ALTERs make a fresh database identical.
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS customer_name text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS customer_phone text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS customer_email text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS service_or_product text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS quantity integer NOT NULL DEFAULT 1;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS total_price numeric(14, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS booking_time text;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS delivery_location text;

-- Backfill the marketplace columns from the legacy columns.
UPDATE public.bookings
SET title = COALESCE(title, service_or_product),
    time_slot = COALESCE(time_slot, booking_time),
    contact_name = COALESCE(contact_name, customer_name),
    contact_phone = COALESCE(contact_phone, customer_phone),
    total = COALESCE(total, total_price, 0)
WHERE title IS NULL OR time_slot IS NULL OR contact_name IS NULL OR contact_phone IS NULL OR total = 0;

CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_booking_no
  ON public.bookings (booking_no) WHERE booking_no IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_bookings_customer ON public.bookings (customer_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_vendor ON public.bookings (vendor_id, booking_date DESC);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status);
CREATE INDEX IF NOT EXISTS idx_bookings_product ON public.bookings (product_id);

-- Keep the legacy NOT NULL columns satisfied when the market writes the new
-- field names (and vice versa).
CREATE OR REPLACE FUNCTION public.sync_booking_market_fields()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.title := COALESCE(NEW.title, NEW.service_or_product, 'Booking');
  NEW.service_or_product := COALESCE(NEW.service_or_product, NEW.title, 'Booking');
  NEW.customer_name := COALESCE(NEW.customer_name, NEW.contact_name, 'Customer');
  NEW.contact_name := COALESCE(NEW.contact_name, NEW.customer_name);
  NEW.customer_phone := COALESCE(NEW.customer_phone, NEW.contact_phone, '');
  NEW.contact_phone := COALESCE(NEW.contact_phone, NEW.customer_phone);
  NEW.booking_time := COALESCE(NEW.booking_time, NEW.time_slot);
  NEW.time_slot := COALESCE(NEW.time_slot, NEW.booking_time);
  NEW.total_price := COALESCE(NEW.total_price, NEW.total, 0);
  NEW.total := COALESCE(NEW.total, NEW.total_price, 0);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS bookings_sync_market_fields ON public.bookings;
CREATE TRIGGER bookings_sync_market_fields
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.sync_booking_market_fields();

-- --------------------------------------------------------------------
-- 9. Conversations and messages
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  subject text,
  last_message_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, vendor_id)
);

CREATE INDEX IF NOT EXISTS idx_conversations_customer ON public.conversations (customer_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_vendor ON public.conversations (vendor_id, last_message_at DESC);
CREATE INDEX IF NOT EXISTS idx_conversations_order ON public.conversations (order_id);

CREATE TABLE IF NOT EXISTS public.messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  sender_role text NOT NULL CHECK (sender_role IN ('customer', 'vendor', 'admin')),
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages (conversation_id, created_at);
CREATE INDEX IF NOT EXISTS idx_messages_unread ON public.messages (conversation_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages (sender_id);

-- --------------------------------------------------------------------
-- 10. Reviews
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  author_name text,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, customer_id)
);

CREATE INDEX IF NOT EXISTS idx_reviews_product ON public.reviews (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_vendor ON public.reviews (vendor_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_customer ON public.reviews (customer_id);

-- --------------------------------------------------------------------
-- 11. Buyer protection claims
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  order_ref text,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  buyer_name text,
  reason text NOT NULL,
  detail text,
  amount numeric(14, 2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_claims_vendor ON public.claims (vendor_id, status);
CREATE INDEX IF NOT EXISTS idx_claims_customer ON public.claims (customer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_claims_order ON public.claims (order_id);

-- --------------------------------------------------------------------
-- 12. Vendor applications (become a vendor / admin approval queue)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.vendor_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  applicant_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  owner text,
  phone text,
  city text,
  category text,
  nin_status text NOT NULL DEFAULT 'pending' CHECK (nin_status IN ('verified', 'pending', 'failed')),
  payout_method text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  note text
);

CREATE INDEX IF NOT EXISTS idx_vendor_applications_status ON public.vendor_applications (status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_vendor_applications_applicant ON public.vendor_applications (applicant_user_id);

-- --------------------------------------------------------------------
-- 13. Customer-side engagement
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.watchlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.vendor_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  vendor_id uuid NOT NULL REFERENCES public.vendors(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (customer_id, vendor_id)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL,
  body text,
  kind text NOT NULL DEFAULT 'system' CHECK (kind IN ('order', 'offer', 'auction', 'vendor', 'system')),
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications (user_id, created_at DESC);

-- --------------------------------------------------------------------
-- 14. Platform settings (commission, etc.)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.platform_settings (key, value)
VALUES ('commission_rate', '{"rate": 0.08}'::jsonb)
ON CONFLICT (key) DO NOTHING;

-- --------------------------------------------------------------------
-- 15. Finance ledger extension (transactions = finance_entries)
-- --------------------------------------------------------------------
ALTER TABLE public.finance_entries
  ADD COLUMN IF NOT EXISTS source_order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_entries_source_order
  ON public.finance_entries (source_order_id)
  WHERE source_order_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_finance_entries_source_order_any
  ON public.finance_entries (source_order_id);

NOTIFY pgrst, 'reload schema';
