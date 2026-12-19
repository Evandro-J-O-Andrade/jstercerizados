
-- SECURITY DEFINER helper bypasses tenant_memberships RLS only to evaluate a safe,
-- current-user-scoped people-read decision. It never returns person data.
CREATE OR REPLACE FUNCTION public.can_read_person(p_person_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_auth_user_id uuid := auth.uid();
BEGIN
  IF v_auth_user_id IS NULL OR p_person_id IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.people p
    WHERE p.id = p_person_id AND p.auth_user_id = v_auth_user_id
  ) THEN
    RETURN true;
  END IF;

  IF public.is_admin_master() THEN
    RETURN true;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.tenant_memberships target_tm
    JOIN public.tenant_memberships viewer_tm
      ON viewer_tm.tenant_id = target_tm.tenant_id
     AND viewer_tm.status = 'active'
    JOIN public.people viewer
      ON viewer.id = viewer_tm.person_id
     AND viewer.auth_user_id = v_auth_user_id
    WHERE target_tm.person_id = p_person_id
      AND target_tm.status = 'active'
      AND (
        public.can_manage_role_assignment(target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'people','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'candidates','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'employees','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'applications','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'recruitment','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'support_tickets','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'tasks','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'chat','read',target_tm.tenant_id)
        OR public.user_has_permission(v_auth_user_id,'companies','read',target_tm.tenant_id)
      )
  );
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.can_read_person(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_person(uuid) TO authenticated;

DROP POLICY IF EXISTS people_member_read ON public.people;
CREATE POLICY people_member_read ON public.people
FOR SELECT TO authenticated
USING (
  auth.uid() = auth_user_id
  OR public.is_admin_master()
  OR public.can_read_person(id)
);
