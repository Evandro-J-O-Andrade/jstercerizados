
-- Parent-scoped tables do not carry tenant_id directly; derive it from the canonical parent.
DROP POLICY IF EXISTS ai_messages_parent_rbac_insert ON public.ai_messages;
CREATE POLICY ai_messages_parent_rbac_insert ON public.ai_messages AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.ai_conversations ac
    WHERE ac.id = ai_messages.conversation_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(ac.tenant_id)
        OR (public.is_tenant_member(ac.tenant_id)
          AND public.user_has_permission(auth.uid(),'chat','create',ac.tenant_id))
      )
  )
);

DROP POLICY IF EXISTS application_status_history_rbac_insert ON public.application_status_history;
CREATE POLICY application_status_history_rbac_insert ON public.application_status_history AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.applications a
    WHERE a.id = application_status_history.application_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(a.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','update',a.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','advance',a.tenant_id)
        OR public.user_has_permission(auth.uid(),'applications','reject',a.tenant_id)
      )
  )
);

DROP POLICY IF EXISTS chat_handoffs_parent_rbac_insert ON public.chat_handoffs;
CREATE POLICY chat_handoffs_parent_rbac_insert ON public.chat_handoffs AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_rooms cr
    WHERE cr.id = chat_handoffs.room_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(cr.tenant_id)
        OR (public.is_tenant_member(cr.tenant_id)
          AND public.user_has_permission(auth.uid(),'chat','handoff',cr.tenant_id))
      )
  )
);

DROP POLICY IF EXISTS chat_messages_parent_rbac_insert ON public.chat_messages;
CREATE POLICY chat_messages_parent_rbac_insert ON public.chat_messages AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_rooms cr
    WHERE cr.id = chat_messages.room_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(cr.tenant_id)
        OR (public.is_tenant_member(cr.tenant_id)
          AND public.user_has_permission(auth.uid(),'chat','create',cr.tenant_id))
      )
  )
);

DROP POLICY IF EXISTS chat_participants_parent_rbac_insert ON public.chat_participants;
CREATE POLICY chat_participants_parent_rbac_insert ON public.chat_participants AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.chat_rooms cr
    WHERE cr.id = chat_participants.room_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(cr.tenant_id)
        OR (public.is_tenant_member(cr.tenant_id)
          AND public.user_has_permission(auth.uid(),'chat','create',cr.tenant_id))
      )
  )
);

DROP POLICY IF EXISTS company_contacts_parent_rbac_insert ON public.company_contacts;
CREATE POLICY company_contacts_parent_rbac_insert ON public.company_contacts AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.id = company_contacts.company_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(c.tenant_id)
        OR (public.is_tenant_member(c.tenant_id)
          AND public.user_has_permission(auth.uid(),'companies','create',c.tenant_id))
      )
  )
);
DROP POLICY IF EXISTS company_contacts_parent_rbac_update ON public.company_contacts;
CREATE POLICY company_contacts_parent_rbac_update ON public.company_contacts AS RESTRICTIVE
FOR UPDATE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.id = company_contacts.company_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(c.tenant_id)
        OR (public.is_tenant_member(c.tenant_id)
          AND public.user_has_permission(auth.uid(),'companies','update',c.tenant_id))
      )
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.companies c
    WHERE c.id = company_contacts.company_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(c.tenant_id)
        OR (public.is_tenant_member(c.tenant_id)
          AND public.user_has_permission(auth.uid(),'companies','update',c.tenant_id))
      )
  )
);

DO $$
DECLARE
  t text;
  op text;
  act text;
  pol text;
  expr text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'employee_contracts','employee_documents','employee_positions','employee_status_history'
  ] LOOP
    FOREACH op IN ARRAY ARRAY['INSERT','UPDATE','DELETE'] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies p
        WHERE p.schemaname='public' AND p.tablename=t AND p.permissive='PERMISSIVE'
          AND p.cmd IN (op,'ALL')
          AND (p.roles::text ILIKE '%public%' OR p.roles::text ILIKE '%authenticated%')
      ) THEN CONTINUE; END IF;

      act := CASE WHEN op='INSERT' THEN 'create' WHEN op='UPDATE' THEN 'update' ELSE 'delete' END;
      IF t='employee_status_history' AND op<>'INSERT' THEN
        expr := '(public.is_admin_master() OR public.can_manage_role_assignment(e.tenant_id))';
      ELSE
        expr := format(
          '(public.is_admin_master() OR public.can_manage_role_assignment(e.tenant_id) OR (public.is_tenant_member(e.tenant_id) AND public.user_has_permission(auth.uid(),''employees'',%L,e.tenant_id)))',
          act
        );
      END IF;
      pol := CASE op WHEN 'INSERT' THEN 'parent_emp_i_'||substr(md5(t),1,8)
                     WHEN 'UPDATE' THEN 'parent_emp_u_'||substr(md5(t),1,8)
                     ELSE 'parent_emp_d_'||substr(md5(t),1,8) END;
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',pol,t);
      IF op='INSERT' THEN
        EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM public.employees e WHERE e.id=%I.employee_id AND %s))',pol,t,t,expr);
      ELSIF op='UPDATE' THEN
        EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM public.employees e WHERE e.id=%I.employee_id AND %s)) WITH CHECK (EXISTS (SELECT 1 FROM public.employees e WHERE e.id=%I.employee_id AND %s))',pol,t,t,expr,t,expr);
      ELSE
        EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM public.employees e WHERE e.id=%I.employee_id AND %s))',pol,t,t,expr);
      END IF;
    END LOOP;
  END LOOP;
END $$;

DROP POLICY IF EXISTS event_participants_parent_rbac_insert ON public.event_participants;
CREATE POLICY event_participants_parent_rbac_insert ON public.event_participants AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.calendar_events ce
    WHERE ce.id = event_participants.event_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(ce.tenant_id)
        OR (public.is_tenant_member(ce.tenant_id)
          AND public.user_has_permission(auth.uid(),'tasks','create',ce.tenant_id))
      )
  )
);

DROP POLICY IF EXISTS interviews_parent_rbac_insert ON public.interviews;
CREATE POLICY interviews_parent_rbac_insert ON public.interviews AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.applications a
    WHERE a.id = interviews.application_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(a.tenant_id)
        OR (public.is_tenant_member(a.tenant_id)
          AND public.user_has_permission(auth.uid(),'recruitment','create',a.tenant_id))
      )
  )
);
DROP POLICY IF EXISTS interviews_parent_rbac_update ON public.interviews;
CREATE POLICY interviews_parent_rbac_update ON public.interviews AS RESTRICTIVE
FOR UPDATE TO authenticated USING (
  EXISTS (
    SELECT 1 FROM public.applications a
    WHERE a.id = interviews.application_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(a.tenant_id)
        OR (public.is_tenant_member(a.tenant_id)
          AND public.user_has_permission(auth.uid(),'recruitment','update',a.tenant_id))
      )
  )
) WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.applications a
    WHERE a.id = interviews.application_id
      AND (
        public.is_admin_master()
        OR public.can_manage_role_assignment(a.tenant_id)
        OR (public.is_tenant_member(a.tenant_id)
          AND public.user_has_permission(auth.uid(),'recruitment','update',a.tenant_id))
      )
  )
);
