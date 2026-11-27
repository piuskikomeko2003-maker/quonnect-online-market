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
