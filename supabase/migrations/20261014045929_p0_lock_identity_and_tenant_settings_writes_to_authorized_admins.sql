
BEGIN;

DROP POLICY IF EXISTS role_assignments_member_write ON public.role_assignments;
DROP POLICY IF EXISTS role_assignments_member_update ON public.role_assignments;
DROP POLICY IF EXISTS tenant_memberships_member_write ON public.tenant_memberships;
DROP POLICY IF EXISTS tenant_memberships_member_update ON public.tenant_memberships;
DROP POLICY IF EXISTS tenant_settings_member_write ON public.tenant_settings;
DROP POLICY IF EXISTS tenant_settings_member_update ON public.tenant_settings;

DROP POLICY IF EXISTS role_assignments_admin_delete_guard ON public.role_assignments;
CREATE POLICY role_assignments_admin_delete_guard ON public.role_assignments
FOR DELETE TO authenticated
USING (public.can_manage_role_assignment(tenant_id));

DROP POLICY IF EXISTS tenant_memberships_admin_delete_guard ON public.tenant_memberships;
CREATE POLICY tenant_memberships_admin_delete_guard ON public.tenant_memberships
FOR DELETE TO authenticated
USING (public.can_manage_role_assignment(tenant_id));

DROP POLICY IF EXISTS tenant_settings_admin_insert_guard ON public.tenant_settings;
CREATE POLICY tenant_settings_admin_insert_guard ON public.tenant_settings
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(),'tenant'::text,'manage'::text,tenant_id))
);

DROP POLICY IF EXISTS tenant_settings_admin_update_guard ON public.tenant_settings;
CREATE POLICY tenant_settings_admin_update_guard ON public.tenant_settings
FOR UPDATE TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND (
    public.user_has_permission(auth.uid(),'tenant'::text,'manage'::text,tenant_id)
    OR public.user_has_permission(auth.uid(),'tenant'::text,'update'::text,tenant_id)
  ))
)
WITH CHECK (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND (
    public.user_has_permission(auth.uid(),'tenant'::text,'manage'::text,tenant_id)
    OR public.user_has_permission(auth.uid(),'tenant'::text,'update'::text,tenant_id)
  ))
);

DROP POLICY IF EXISTS tenant_settings_admin_delete_guard ON public.tenant_settings;
CREATE POLICY tenant_settings_admin_delete_guard ON public.tenant_settings
FOR DELETE TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(),'tenant'::text,'manage'::text,tenant_id))
);

COMMIT;