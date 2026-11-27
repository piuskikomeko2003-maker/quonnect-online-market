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
