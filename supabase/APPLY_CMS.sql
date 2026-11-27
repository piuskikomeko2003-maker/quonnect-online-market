-- ====================================================================
-- Quonnect CMS persistence bundle — single-file dashboard runner
-- Generated from supabase/migrations/20261127_08_cms_content_media.sql
-- Safe to re-run; every statement is idempotent.
-- ====================================================================

-- ====================================================================
-- Phase 1 · Admin CMS content + media (Supabase-backed)
--
-- Replaces the local SQLite / filesystem store that could not persist on
-- serverless hosts (Vercel). The public site reads only the published
-- payload; drafts stay admin-only.
-- ====================================================================

-- --------------------------------------------------------------------
-- 1. Site content (single row, id = 1)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.market_site_content (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  draft_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  published_json jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

ALTER TABLE public.market_site_content ENABLE ROW LEVEL SECURITY;

-- Start from a clean slate so re-running this migration is idempotent.
REVOKE ALL ON TABLE public.market_site_content FROM anon, authenticated;

-- Anonymous visitors may only read the published payload. Draft content is
-- never selectable with the anon key, even with a hand-crafted PostgREST
-- query, because the column is not granted.
GRANT SELECT (id, published_json, published_at)
  ON TABLE public.market_site_content TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON TABLE public.market_site_content TO authenticated;

DROP POLICY IF EXISTS "Public reads published site content" ON public.market_site_content;
CREATE POLICY "Public reads published site content" ON public.market_site_content
  FOR SELECT TO anon
  USING (true);

DROP POLICY IF EXISTS "Admins manage site content" ON public.market_site_content;
CREATE POLICY "Admins manage site content" ON public.market_site_content
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

INSERT INTO public.market_site_content (id)
VALUES (1)
ON CONFLICT (id) DO NOTHING;

-- --------------------------------------------------------------------
-- 2. Media catalogue (files live in the market-media bucket)
-- --------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.market_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  storage_path text NOT NULL UNIQUE,
  url text NOT NULL,
  filename text NOT NULL,
  mime text NOT NULL,
  size bigint NOT NULL CHECK (size >= 0),
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_market_media_created_at
  ON public.market_media (created_at DESC);

ALTER TABLE public.market_media ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.market_media FROM anon, authenticated;

GRANT SELECT ON TABLE public.market_media TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.market_media TO authenticated;

DROP POLICY IF EXISTS "Public reads market media" ON public.market_media;
CREATE POLICY "Public reads market media" ON public.market_media
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admins manage market media" ON public.market_media;
CREATE POLICY "Admins manage market media" ON public.market_media
  FOR ALL TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- --------------------------------------------------------------------
-- 3. Storage bucket + object policies
-- --------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'market-media',
  'market-media',
  true,
  8388608,
  ARRAY['image/jpeg','image/png','image/webp','image/gif','image/avif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public reads market media objects" ON storage.objects;
CREATE POLICY "Public reads market media objects" ON storage.objects
  FOR SELECT
  USING (bucket_id = 'market-media');

DROP POLICY IF EXISTS "Admins upload market media objects" ON storage.objects;
CREATE POLICY "Admins upload market media objects" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'market-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins update market media objects" ON storage.objects;
CREATE POLICY "Admins update market media objects" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'market-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'market-media' AND public.is_admin());

DROP POLICY IF EXISTS "Admins delete market media objects" ON storage.objects;
CREATE POLICY "Admins delete market media objects" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'market-media' AND public.is_admin());
