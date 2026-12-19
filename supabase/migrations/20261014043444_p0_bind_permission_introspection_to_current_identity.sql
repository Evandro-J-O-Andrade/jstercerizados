
-- Prevent authenticated users from using SECURITY DEFINER helpers as an
-- oracle to enumerate another person's permissions.
CREATE OR REPLACE FUNCTION public.user_permissions(
  p_auth_user_id uuid,
  p_tenant_id uuid
)
RETURNS TABLE(resource text, action text, description text)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL
     AND p_auth_user_id IS DISTINCT FROM auth.uid()
     AND NOT public.is_admin_master() THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT DISTINCT perm.resource, perm.action, perm.description
  FROM public.people pe
  JOIN public.role_assignments ra ON ra.person_id = pe.id
  JOIN public.roles r ON r.id = ra.role_id
  JOIN public.role_permissions rp ON rp.role_id = ra.role_id
  JOIN public.permissions perm ON perm.id = rp.permission_id
  WHERE pe.auth_user_id = p_auth_user_id
    AND (
      ra.tenant_id = p_tenant_id
      OR (ra.tenant_id IS NULL AND r.scope = 'global')
    );
END;
$function$;

CREATE OR REPLACE FUNCTION public.user_has_permission(
  p_auth_user_id uuid,
  p_resource text,
  p_action text,
  p_tenant_id uuid DEFAULT NULL
)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_person_id uuid;
BEGIN
  IF auth.uid() IS NOT NULL
     AND p_auth_user_id IS DISTINCT FROM auth.uid()
     AND NOT public.is_admin_master() THEN
    RETURN false;
  END IF;

  SELECT p.id INTO v_person_id
  FROM public.people p
  WHERE p.auth_user_id = p_auth_user_id;

  IF v_person_id IS NULL THEN
    RETURN false;
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.role_assignments ra
    JOIN public.roles r ON r.id = ra.role_id
    JOIN public.role_permissions rp ON rp.role_id = r.id
    JOIN public.permissions perm ON perm.id = rp.permission_id
    WHERE ra.person_id = v_person_id
      AND r.scope = 'global'
      AND perm.resource = p_resource
      AND perm.action = p_action
  ) THEN
    RETURN true;
  END IF;

  IF p_tenant_id IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.role_assignments ra
    JOIN public.roles r ON r.id = ra.role_id
    JOIN public.role_permissions rp ON rp.role_id = r.id
    JOIN public.permissions perm ON perm.id = rp.permission_id
    JOIN public.tenant_memberships tm
      ON tm.tenant_id = ra.tenant_id
     AND tm.person_id = ra.person_id
     AND tm.status = 'active'
    WHERE ra.person_id = v_person_id
      AND r.scope = 'tenant'
      AND ra.tenant_id = p_tenant_id
      AND perm.resource = p_resource
      AND perm.action = p_action
  ) THEN
    RETURN true;
  END IF;

  RETURN false;
END;
$function$;
