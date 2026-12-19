
-- Preserve the existing public service catalog while making the view obey caller RLS.
-- The view continues to expose only published services for the js-empregos tenant.
DROP POLICY IF EXISTS tenants_public_js_empregos_read ON public.tenants;
CREATE POLICY tenants_public_js_empregos_read ON public.tenants
FOR SELECT TO anon, authenticated
USING (slug = 'js-empregos' AND status = 'active');

DROP POLICY IF EXISTS media_assets_public_published_service_read ON public.media_assets;
CREATE POLICY media_assets_public_published_service_read ON public.media_assets
FOR SELECT TO anon, authenticated
USING (
  entity_type = 'service'
  AND entity_id IS NOT NULL
  AND EXISTS (
    SELECT 1
    FROM public.services s
    JOIN public.tenants t ON t.id = s.tenant_id
    WHERE s.id = media_assets.entity_id
      AND s.tenant_id = media_assets.tenant_id
      AND s.status = 'published'
      AND t.slug = 'js-empregos'
      AND t.status = 'active'
  )
);

ALTER VIEW public.public_services_v1 SET (security_invoker = true);
GRANT SELECT ON public.public_services_v1 TO anon, authenticated;
