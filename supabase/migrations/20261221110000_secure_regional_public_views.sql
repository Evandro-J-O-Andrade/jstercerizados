-- F1 AppSec: make the two public regional projections obey caller RLS.
-- The view columns remain unchanged; only the source policy/grants are tightened.

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.regional_municipalities') IS NULL THEN
    RAISE EXCEPTION 'regional public views: public.regional_municipalities is required';
  END IF;
  IF to_regclass('public.public_regional_municipalities_v1') IS NULL THEN
    RAISE EXCEPTION 'regional public views: public.public_regional_municipalities_v1 is required';
  END IF;
  IF to_regclass('public.public_regional_coverage_v1') IS NULL THEN
    RAISE EXCEPTION 'regional public views: public.public_regional_coverage_v1 is required';
  END IF;
END;
$$;

DROP POLICY IF EXISTS regional_municipalities_public_read
  ON public.regional_municipalities;

CREATE POLICY regional_municipalities_public_read
  ON public.regional_municipalities
  FOR SELECT
  TO anon, authenticated
  USING (
    status = 'published'
    AND published_at <= now()
    AND EXISTS (
      SELECT 1
      FROM public.tenants AS t
      WHERE t.id = regional_municipalities.tenant_id
        AND t.slug = 'js-empregos'
        AND t.status = 'active'
    )
  );

-- The invoker views only need these projected columns. Do not grant anon
-- access to editorial provenance, author IDs, or operational timestamps.
GRANT SELECT (
  id,
  tenant_id,
  city,
  uf,
  slug,
  is_headquarters,
  display_order,
  status,
  published_at
)
ON public.regional_municipalities
TO anon;

ALTER VIEW public.public_regional_municipalities_v1
  SET (security_invoker = true);

ALTER VIEW public.public_regional_coverage_v1
  SET (security_invoker = true);

COMMIT;
