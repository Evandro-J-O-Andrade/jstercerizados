
DROP POLICY IF EXISTS event_participants_parent_rbac_update ON public.event_participants;
CREATE POLICY event_participants_parent_rbac_update ON public.event_participants AS RESTRICTIVE
FOR UPDATE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.calendar_events ce
    WHERE ce.id = event_participants.event_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(ce.tenant_id)
        OR (public.is_tenant_member(ce.tenant_id)
          AND public.user_has_permission(auth.uid(),'tasks','update',ce.tenant_id))
      )
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.calendar_events ce
    WHERE ce.id = event_participants.event_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(ce.tenant_id)
        OR (public.is_tenant_member(ce.tenant_id)
          AND public.user_has_permission(auth.uid(),'tasks','update',ce.tenant_id))
      )
  )
);
