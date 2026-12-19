-- Public course catalog: expose only published J&S courses.
-- No direct SELECT is granted on public.courses.
BEGIN;

CREATE OR REPLACE FUNCTION public.list_public_courses()
RETURNS TABLE (
  slug text,
  title text,
  summary text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
  SELECT c.slug, c.title, c.summary
  FROM public.courses AS c
  JOIN public.tenants AS t ON t.id = c.tenant_id
  WHERE t.slug = 'js-empregos'
    AND c.status = 'published'
    AND c.slug IS NOT NULL
    AND c.title IS NOT NULL
    AND btrim(c.title) <> '';
$$;

REVOKE ALL ON FUNCTION public.list_public_courses() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_courses() TO anon, authenticated;

COMMIT;
