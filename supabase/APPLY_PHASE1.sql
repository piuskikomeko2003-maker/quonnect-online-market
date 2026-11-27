-- ====================================================================
-- Quonnect Phase 1 shared foundation — single-file dashboard bundle
-- Generated from quonnect-vendor-app/supabase/migrations/20261127_*.sql
-- Safe to run once; every statement is idempotent.
-- ====================================================================

-- >>> 20261127_01_shared_identity.sql
-- ====================================================================
-- Phase 1 · Shared identity
--
-- One person = one auth.users account shared by the Vendor App and the
-- Online Market. This migration is additive and idempotent. It never drops
-- or renames an existing table, column or policy.
--
-- Contents
--   1. profiles (identity row for every auth user)
--   2. roles + JWT app_metadata mirror
--   3. vendors.owner_id + public marketplace columns
--   4. signup triggers (profile always, vendor only when requested)
--   5. helper functions used by RLS
-- ====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- --------------------------------------------------------------------
-- 1. profiles
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  role text NOT NULL DEFAULT 'customer',
  avatar_url text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Extend an existing profiles table instead of replacing it.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'customer';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'profiles_role_check') THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check
      CHECK (role IN ('customer', 'vendor', 'admin')) NOT VALID;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

-- --------------------------------------------------------------------
-- 2. vendors: owner_id + public marketplace columns
-- --------------------------------------------------------------------
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS stall_name text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS banner_url text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS is_market_active boolean NOT NULL DEFAULT true;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS is_verified boolean NOT NULL DEFAULT false;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS market_meta jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS rating_average numeric(3, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0;
ALTER TABLE public.vendors ADD COLUMN IF NOT EXISTS followers_count integer NOT NULL DEFAULT 0;

UPDATE public.vendors SET owner_id = user_id WHERE owner_id IS NULL;
UPDATE public.vendors
SET stall_name = COALESCE(NULLIF(stall_name, ''), business_name),
    description = COALESCE(description, motto),
    location = COALESCE(NULLIF(location, ''), NULLIF(address, ''), NULLIF(region, ''))
WHERE stall_name IS NULL OR location IS NULL OR description IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_vendors_owner_id ON public.vendors (owner_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_vendors_slug ON public.vendors (slug) WHERE slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_vendors_market ON public.vendors (is_market_active, is_verified);

-- --------------------------------------------------------------------
-- 3. Helper functions (SECURITY DEFINER so RLS never recurses)
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  ) OR EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_vendor_owner(p_vendor_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT p_vendor_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.vendors v
    WHERE v.id = p_vendor_id
      AND (v.owner_id = auth.uid() OR v.user_id = auth.uid())
  );
$$;

CREATE OR REPLACE FUNCTION public.current_vendor_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT v.id
  FROM public.vendors v
  WHERE v.owner_id = auth.uid() OR v.user_id = auth.uid()
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_uuid(p_value text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT p_value ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_vendor_owner(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_vendor_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_vendor_owner(uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.current_vendor_id() TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_uuid(text) TO anon, authenticated, service_role;

-- --------------------------------------------------------------------
-- 4. profiles RLS
-- --------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles read own" ON public.profiles;
CREATE POLICY "Profiles read own" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Profiles insert own" ON public.profiles;
CREATE POLICY "Profiles insert own" ON public.profiles
  FOR INSERT WITH CHECK (id = auth.uid() AND role = 'customer');

DROP POLICY IF EXISTS "Profiles update own" ON public.profiles;
CREATE POLICY "Profiles update own" ON public.profiles
  FOR UPDATE USING (id = auth.uid() OR public.is_admin())
  WITH CHECK (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "Admins manage profiles" ON public.profiles;
CREATE POLICY "Admins manage profiles" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- A signed-in user may edit their own profile, but only an admin (or the
-- service role) may change the role column.
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.role = 'admin'
       AND auth.role() <> 'service_role'
       AND session_user NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin')
       AND NOT public.is_admin() THEN
      NEW.role := 'customer';
    END IF;
    RETURN NEW;
  END IF;

  IF TG_OP = 'UPDATE'
     AND NEW.role IS DISTINCT FROM OLD.role
     AND auth.role() <> 'service_role'
     AND session_user NOT IN ('postgres', 'supabase_admin', 'supabase_auth_admin')
     AND NOT public.is_admin()
     AND NOT (auth.uid() = NEW.id AND OLD.role = 'customer' AND NEW.role = 'vendor') THEN
    RAISE EXCEPTION 'Only an administrator can change a profile role';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_role ON public.profiles;
CREATE TRIGGER profiles_guard_role
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

-- --------------------------------------------------------------------
-- 5. Mirror the profile role into auth.users.raw_app_meta_data
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sync_profile_role_to_auth()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  UPDATE auth.users
  SET raw_app_meta_data =
    COALESCE(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('role', NEW.role)
  WHERE id = NEW.id;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_sync_role ON public.profiles;
CREATE TRIGGER profiles_sync_role
  AFTER INSERT OR UPDATE OF role ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.sync_profile_role_to_auth();

-- Vendor membership is also mirrored so a fresh JWT carries is_vendor.
CREATE OR REPLACE FUNCTION public.sync_vendor_auth_meta()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    UPDATE auth.users
    SET raw_app_meta_data =
      COALESCE(raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('is_vendor', false, 'vendor_id', NULL)
    WHERE id = OLD.user_id;
    RETURN OLD;
  END IF;

  UPDATE auth.users
  SET raw_app_meta_data =
    COALESCE(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('is_vendor', true, 'vendor_id', NEW.id)
  WHERE id = NEW.user_id;

  -- A self-service vendor is still a customer first; promote the identity
  -- role so the Vendor App and the market agree. Admins are never created
  -- from signup metadata.
  UPDATE public.profiles
  SET role = 'vendor'
  WHERE id = NEW.user_id AND role = 'customer';

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vendors_sync_auth_meta ON public.vendors;
CREATE TRIGGER vendors_sync_auth_meta
  AFTER INSERT OR UPDATE OF id ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.sync_vendor_auth_meta();

-- --------------------------------------------------------------------
-- 6. Signup: always create a profile; create a vendor only when asked
-- --------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.slugify(p_value text)
RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT trim(both '-' from regexp_replace(lower(coalesce(p_value, '')), '[^a-z0-9]+', '-', 'g'));
$$;

CREATE OR REPLACE FUNCTION public.set_vendor_market_defaults()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_base text;
BEGIN
  NEW.owner_id := COALESCE(NEW.owner_id, NEW.user_id);
  NEW.stall_name := COALESCE(NULLIF(NEW.stall_name, ''), NEW.business_name);
  NEW.location := COALESCE(NULLIF(NEW.location, ''), NULLIF(NEW.address, ''), NULLIF(NEW.region, ''));

  IF NEW.slug IS NULL OR NEW.slug = '' THEN
    v_base := NULLIF(public.slugify(COALESCE(NEW.stall_name, NEW.business_name, 'stall')), '');
    v_base := COALESCE(v_base, 'stall');
    NEW.slug := v_base;
    IF EXISTS (
      SELECT 1 FROM public.vendors v
      WHERE v.slug = NEW.slug AND v.id <> COALESCE(NEW.id, gen_random_uuid())
    ) THEN
      NEW.slug := v_base || '-' || substr(COALESCE(NEW.id, gen_random_uuid())::text, 1, 6);
    END IF;
  ELSE
    NEW.slug := public.slugify(NEW.slug);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vendors_market_defaults ON public.vendors;
CREATE TRIGGER vendors_market_defaults
  BEFORE INSERT OR UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.set_vendor_market_defaults();

-- Only an admin / service role may grant marketplace verification.
CREATE OR REPLACE FUNCTION public.guard_vendor_verification()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.role() = 'service_role'
     OR session_user IN ('postgres', 'supabase_admin', 'supabase_auth_admin')
     OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.is_verified := false;
  ELSIF NEW.is_verified IS DISTINCT FROM OLD.is_verified THEN
    NEW.is_verified := OLD.is_verified;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS vendors_guard_verification ON public.vendors;
CREATE TRIGGER vendors_guard_verification
  BEFORE INSERT OR UPDATE ON public.vendors
  FOR EACH ROW EXECUTE FUNCTION public.guard_vendor_verification();

-- Profile row for every new auth user.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
BEGIN
  -- Never trust signup metadata for privileged roles. Every new account
  -- starts as a customer; a vendor row promotes it, and only an admin can
  -- grant the admin role.
  INSERT INTO public.profiles (id, full_name, phone, role, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(meta->>'full_name', ''), NULLIF(meta->>'owner_name', ''), NULLIF(meta->>'name', '')),
    COALESCE(NULLIF(meta->>'phone', ''), NULLIF(meta->>'phone_number', '')),
    'customer',
    NULLIF(meta->>'avatar_url', '')
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Replace the Vendor App's unconditional vendor creation. A vendor row is
-- created only when the signup explicitly includes a business name or asks
-- for a vendor account. Existing vendor rows are not touched.
CREATE OR REPLACE FUNCTION public.handle_new_vendor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  meta jsonb := COALESCE(NEW.raw_user_meta_data, '{}'::jsonb);
  v_account_type text := lower(COALESCE(meta->>'account_type', meta->>'role', ''));
  v_wants_vendor boolean;
BEGIN
  v_wants_vendor :=
    v_account_type IN ('vendor', 'seller')
    OR COALESCE(meta->>'business_name', '') <> ''
    OR COALESCE(meta->>'is_vendor', 'false') = 'true';

  IF NOT v_wants_vendor THEN
    RETURN NEW;
  END IF;

  INSERT INTO public.vendors (
    user_id, owner_id, owner_name, business_name, stall_name, category, region,
    location, phone, email, description, motto, instagram, facebook, tiktok,
    whatsapp, logo_url, is_market_active, is_verified
  )
  VALUES (
    NEW.id,
    NEW.id,
    meta->>'owner_name',
    COALESCE(NULLIF(meta->>'business_name', ''), 'My Stall'),
    COALESCE(NULLIF(meta->>'stall_name', ''), NULLIF(meta->>'business_name', ''), 'My Stall'),
    meta->>'category',
    meta->>'region',
    COALESCE(NULLIF(meta->>'location', ''), NULLIF(meta->>'region', '')),
    meta->>'phone',
    NEW.email,
    meta->>'description',
    meta->>'motto',
    meta->>'instagram',
    meta->>'facebook',
    meta->>'tiktok',
    meta->>'whatsapp',
    meta->>'logo_url',
    true,
    false
  )
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_vendor ON auth.users;
CREATE TRIGGER on_auth_user_created_vendor
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_vendor();

-- --------------------------------------------------------------------
-- 7. Public marketplace visibility on vendors
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Public reads active verified vendors" ON public.vendors;
CREATE POLICY "Public reads active verified vendors" ON public.vendors
  FOR SELECT TO anon, authenticated
  USING (is_market_active = true AND is_verified = true AND deleted_at IS NULL);

DROP POLICY IF EXISTS "Admins manage vendors" ON public.vendors;
CREATE POLICY "Admins manage vendors" ON public.vendors
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

NOTIFY pgrst, 'reload schema';


-- >>> 20261127_02_marketplace_core.sql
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


-- >>> 20261127_03_marketplace_rls.sql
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


-- >>> 20261127_04_marketplace_triggers_views.sql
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


-- >>> 20261127_05_storage_realtime.sql
-- ====================================================================
-- Phase 1 · Storage + Realtime
--
-- Buckets are public-read; writes are restricted to the owner's folder.
-- Realtime is enabled on the tables the market and Vendor App share.
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. Buckets
-- --------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg','image/png','image/webp','image/gif']),
  ('vendor-logos', 'vendor-logos', true, 2097152, ARRAY['image/jpeg','image/png','image/webp','image/svg+xml']),
  ('vendor-banners', 'vendor-banners', true, 5242880, ARRAY['image/jpeg','image/png','image/webp'])
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

-- --------------------------------------------------------------------
-- 2. Storage policies
-- --------------------------------------------------------------------
DROP POLICY IF EXISTS "Public reads market images" ON storage.objects;
CREATE POLICY "Public reads market images" ON storage.objects
  FOR SELECT USING (
    bucket_id IN ('product-images', 'vendor-logos', 'vendor-banners')
  );

DROP POLICY IF EXISTS "Vendors upload market images" ON storage.objects;
CREATE POLICY "Vendors upload market images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('product-images', 'vendor-logos', 'vendor-banners')
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR (
        public.is_uuid((storage.foldername(name))[1])
        AND public.is_vendor_owner(((storage.foldername(name))[1])::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "Vendors update market images" ON storage.objects;
CREATE POLICY "Vendors update market images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('product-images', 'vendor-logos', 'vendor-banners')
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR (
        public.is_uuid((storage.foldername(name))[1])
        AND public.is_vendor_owner(((storage.foldername(name))[1])::uuid)
      )
    )
  );

DROP POLICY IF EXISTS "Vendors delete market images" ON storage.objects;
CREATE POLICY "Vendors delete market images" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id IN ('product-images', 'vendor-logos', 'vendor-banners')
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR (
        public.is_uuid((storage.foldername(name))[1])
        AND public.is_vendor_owner(((storage.foldername(name))[1])::uuid)
      )
    )
  );

-- --------------------------------------------------------------------
-- 3. Realtime
-- --------------------------------------------------------------------
DO $$
DECLARE
  t text;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;

  FOREACH t IN ARRAY ARRAY[
    'orders', 'order_items', 'bookings', 'messages', 'conversations', 'products'
  ] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';


-- >>> 20261127_06_backfill_vendor_slugs.sql
-- ====================================================================
-- Phase 1 follow-up: backfill marketplace slugs for existing vendors.
--
-- The market defaults trigger fills slug on new/updated rows; this migration
-- covers vendors that already existed before Phase 1. Additive only.
-- ====================================================================

DO $$
DECLARE
  rec record;
  base text;
  candidate text;
  i integer;
BEGIN
  FOR rec IN
    SELECT id, COALESCE(NULLIF(stall_name, ''), business_name, 'stall') AS name
    FROM public.vendors
    WHERE slug IS NULL OR slug = ''
  LOOP
    base := NULLIF(public.slugify(rec.name), '');
    base := COALESCE(base, 'stall');
    candidate := base;
    i := 1;

    WHILE EXISTS (SELECT 1 FROM public.vendors v WHERE v.slug = candidate AND v.id <> rec.id) LOOP
      candidate := base || '-' || i;
      i := i + 1;
    END LOOP;

    UPDATE public.vendors SET slug = candidate WHERE id = rec.id;
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';

