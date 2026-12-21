-- F1 AppSec: remove anonymous execution from auth.uid-backed helpers.
-- Existing policy predicates are preserved; only their role boundary changes.

BEGIN;

DO $$
DECLARE
  policy_row record;
BEGIN
  FOR policy_row IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND roles = ARRAY['public']::name[]
      AND (
        coalesce(qual, '') ILIKE '%is_tenant_member%'
        OR coalesce(with_check, '') ILIKE '%is_tenant_member%'
      )
  LOOP
    EXECUTE format(
      'ALTER POLICY %I ON %I.%I TO authenticated',
      policy_row.policyname,
      policy_row.schemaname,
      policy_row.tablename
    );
  END LOOP;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.is_tenant_member(uuid)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_tenant_member(uuid)
  TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.current_auth_person_id()
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_auth_person_id()
  TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.guard_last_root_operation(uuid, uuid, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_last_root_operation(uuid, uuid, text)
  TO authenticated, service_role;

-- Trigger-only function: it is invoked by PostgreSQL, not by the Data API.
REVOKE ALL ON FUNCTION public.service_areas_set_authorship()
  FROM PUBLIC, anon, authenticated;

COMMIT;
