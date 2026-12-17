-- Superseded local proposal. The remote canonical migration is
-- 20261216233927_legal_acceptances_self_insert.sql.
BEGIN;

CREATE POLICY legal_acceptances_self_insert
  ON public.legal_acceptances FOR INSERT TO authenticated
  WITH CHECK (
    person_id = public.current_person_id()
    AND EXISTS (
      SELECT 1
      FROM public.tenant_memberships tm
      JOIN public.tenants t ON t.id = tm.tenant_id
      WHERE tm.person_id = public.current_person_id()
        AND tm.tenant_id = legal_acceptances.tenant_id
        AND tm.status = 'active'
        AND (t.status = 'active' OR t.status IS NULL)
    )
  );

COMMIT;
