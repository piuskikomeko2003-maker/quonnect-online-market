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
