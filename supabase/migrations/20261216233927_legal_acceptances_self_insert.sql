SET LOCAL lock_timeout = '3s';

CREATE POLICY legal_acceptances_self_insert
ON public.legal_acceptances AS PERMISSIVE FOR INSERT TO authenticated
WITH CHECK (
  person_id = (SELECT public.current_person_id())
  AND (actor_person_id IS NULL OR actor_person_id = person_id)
  AND public.is_tenant_member(tenant_id)
  AND EXISTS (
    SELECT 1 FROM public.tenants AS t
    WHERE t.id = legal_acceptances.tenant_id AND t.status = 'active'
  )
);
