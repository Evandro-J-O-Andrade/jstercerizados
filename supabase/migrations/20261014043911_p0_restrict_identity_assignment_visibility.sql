
-- Authenticated users may inspect their own memberships and role assignments.
-- Tenant/global administrators may inspect assignments only within their scope.
DROP POLICY IF EXISTS role_assignments_visibility_guard ON public.role_assignments;
CREATE POLICY role_assignments_visibility_guard
ON public.role_assignments AS RESTRICTIVE
FOR SELECT TO authenticated
USING (
  person_id = public.current_person_id()
  OR public.can_manage_role_assignment(tenant_id)
);

DROP POLICY IF EXISTS tenant_memberships_visibility_guard ON public.tenant_memberships;
CREATE POLICY tenant_memberships_visibility_guard
ON public.tenant_memberships AS RESTRICTIVE
FOR SELECT TO authenticated
USING (
  person_id = public.current_person_id()
  OR public.can_manage_role_assignment(tenant_id)
);
