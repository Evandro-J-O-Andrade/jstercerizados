
-- Finance assistants receive read-only finance permissions; no mutation grants.
INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
JOIN public.permissions p ON (
  (p.resource='finance' AND p.action='read')
  OR (p.resource='finance.accounts_payable' AND p.action='read')
  OR (p.resource='finance.accounts_receivable' AND p.action='read')
)
WHERE r.name='finance_assistant'
ON CONFLICT DO NOTHING;

-- Sensitive finance reads require explicit finance authorization.
DO $$
DECLARE
  t text;
  resource text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'accounts_payable','accounts_receivable','financial_accounts','financial_categories',
    'financial_installments','financial_installment_payments','financial_installment_cancellations',
    'financial_transactions','cost_centers','payments','receipts'
  ] LOOP
    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema='public' AND table_name=t AND column_name='tenant_id'
    ) THEN
      resource := CASE
        WHEN t='accounts_payable' THEN 'finance.accounts_payable'
        WHEN t='accounts_receivable' THEN 'finance.accounts_receivable'
        ELSE 'finance'
      END;
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',t||'_rbac_read_guard',t);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR SELECT TO authenticated USING (public.is_tenant_member(tenant_id) AND (public.is_admin_master() OR public.user_has_permission(auth.uid(),%L,%L,tenant_id) OR public.user_has_permission(auth.uid(),%L,%L,tenant_id)))',
        t||'_rbac_read_guard',t,resource,'read','finance','read');
    END IF;
  END LOOP;
END $$;

DROP POLICY IF EXISTS bank_reconciliations_rbac_read_guard ON public.bank_reconciliations;
CREATE POLICY bank_reconciliations_rbac_read_guard ON public.bank_reconciliations AS RESTRICTIVE
FOR SELECT TO authenticated USING (
  public.is_tenant_member(tenant_id)
  AND (public.is_admin_master()
    OR public.user_has_permission(auth.uid(),'finance','read',tenant_id)
    OR public.user_has_permission(auth.uid(),'finance','reconcile',tenant_id))
);
