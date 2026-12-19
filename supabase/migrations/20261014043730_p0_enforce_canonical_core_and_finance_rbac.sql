
-- Core identity mutations: membership alone must never grant role-assignment
-- or tenant-membership administration. Existing permissive policies remain,
-- but these restrictive policies require the canonical role-management helper.
DROP POLICY IF EXISTS role_assignments_admin_scope_guard ON public.role_assignments;
CREATE POLICY role_assignments_admin_scope_guard
ON public.role_assignments AS RESTRICTIVE
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_role_assignment(tenant_id));

DROP POLICY IF EXISTS role_assignments_admin_update_guard ON public.role_assignments;
CREATE POLICY role_assignments_admin_update_guard
ON public.role_assignments AS RESTRICTIVE
FOR UPDATE TO authenticated
USING (public.can_manage_role_assignment(tenant_id))
WITH CHECK (public.can_manage_role_assignment(tenant_id));

DROP POLICY IF EXISTS tenant_memberships_admin_scope_guard ON public.tenant_memberships;
CREATE POLICY tenant_memberships_admin_scope_guard
ON public.tenant_memberships AS RESTRICTIVE
FOR INSERT TO authenticated
WITH CHECK (public.can_manage_role_assignment(tenant_id));

DROP POLICY IF EXISTS tenant_memberships_admin_update_guard ON public.tenant_memberships;
CREATE POLICY tenant_memberships_admin_update_guard
ON public.tenant_memberships AS RESTRICTIVE
FOR UPDATE TO authenticated
USING (public.can_manage_role_assignment(tenant_id))
WITH CHECK (public.can_manage_role_assignment(tenant_id));

-- Finance RLS: tenant membership is necessary but not sufficient.
-- Use canonical finance permissions; the assistant role remains denied until
-- its least-privilege permission set is explicitly assigned.
DROP POLICY IF EXISTS accounts_payable_rbac_insert_guard ON public.accounts_payable;
CREATE POLICY accounts_payable_rbac_insert_guard ON public.accounts_payable AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance.accounts_payable','create',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','create',tenant_id))
);
DROP POLICY IF EXISTS accounts_payable_rbac_update_guard ON public.accounts_payable;
CREATE POLICY accounts_payable_rbac_update_guard ON public.accounts_payable AS RESTRICTIVE
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance.accounts_payable','update',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','update',tenant_id))
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance.accounts_payable','update',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','update',tenant_id))
);

DROP POLICY IF EXISTS accounts_receivable_rbac_insert_guard ON public.accounts_receivable;
CREATE POLICY accounts_receivable_rbac_insert_guard ON public.accounts_receivable AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance.accounts_receivable','create',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','create',tenant_id))
);
DROP POLICY IF EXISTS accounts_receivable_rbac_update_guard ON public.accounts_receivable;
CREATE POLICY accounts_receivable_rbac_update_guard ON public.accounts_receivable AS RESTRICTIVE
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance.accounts_receivable','update',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','update',tenant_id))
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance.accounts_receivable','update',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','update',tenant_id))
);

-- General finance ledgers/installments and cost centers.
DO $$
DECLARE
  t text;
  cmd text;
  resource text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'financial_accounts','financial_categories','financial_installments',
    'financial_installment_payments','financial_installment_cancellations',
    'financial_transactions','cost_centers'
  ] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=t AND column_name='tenant_id'
    ) THEN
      FOREACH cmd IN ARRAY ARRAY['INSERT','UPDATE'] LOOP
        resource := 'finance';
        IF cmd='INSERT' THEN
          EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_rbac_insert_guard',t);
          EXECUTE format(
            'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK (public.is_tenant_member(tenant_id) AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),%L,%L,tenant_id)))',
            t||'_rbac_insert_guard',t,resource,'create');
        ELSE
          EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t||'_rbac_update_guard',t);
          EXECUTE format(
            'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING (public.is_tenant_member(tenant_id) AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),%L,%L,tenant_id))) WITH CHECK (public.is_tenant_member(tenant_id) AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),%L,%L,tenant_id)))',
            t||'_rbac_update_guard',t,resource,'update',resource,'update');
        END IF;
      END LOOP;
    END IF;
  END LOOP;
END $$;

-- Reconciliation requires an explicit reconciliation permission, not merely membership.
DROP POLICY IF EXISTS bank_reconciliations_rbac_insert_guard ON public.bank_reconciliations;
CREATE POLICY bank_reconciliations_rbac_insert_guard ON public.bank_reconciliations AS RESTRICTIVE
FOR INSERT TO authenticated WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),'finance','reconcile',tenant_id))
);
DROP POLICY IF EXISTS bank_reconciliations_rbac_update_guard ON public.bank_reconciliations;
CREATE POLICY bank_reconciliations_rbac_update_guard ON public.bank_reconciliations AS RESTRICTIVE
FOR UPDATE TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),'finance','reconcile',tenant_id))
) WITH CHECK (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),'finance','reconcile',tenant_id))
);
