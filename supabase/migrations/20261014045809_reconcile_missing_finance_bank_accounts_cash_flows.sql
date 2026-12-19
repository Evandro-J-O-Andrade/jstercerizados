
BEGIN;

CREATE TABLE public.bank_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  bank varchar(100) NOT NULL,
  agency varchar(20),
  account_number varchar(30),
  account_type varchar(20) CHECK (account_type IN ('checking','savings','investment')),
  current_balance numeric(14,2) NOT NULL DEFAULT 0,
  available_balance numeric(14,2) NOT NULL DEFAULT 0,
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','blocked')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.cash_flows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES public.tenants(id) ON DELETE RESTRICT,
  company_id uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  type varchar(20) NOT NULL CHECK (type IN ('income','expense','transfer')),
  amount numeric(12,2) NOT NULL CHECK (amount >= 0),
  date date NOT NULL,
  category varchar(100),
  subcategory varchar(100),
  description varchar(255),
  reference varchar(255),
  related_account_payable_id uuid REFERENCES public.accounts_payable(id) ON DELETE SET NULL,
  related_account_receivable_id uuid REFERENCES public.accounts_receivable(id) ON DELETE SET NULL,
  notes text,
  created_by uuid REFERENCES public.people(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_bank_accounts_tenant ON public.bank_accounts(tenant_id);
CREATE INDEX idx_bank_accounts_company ON public.bank_accounts(company_id);
CREATE INDEX idx_bank_accounts_status ON public.bank_accounts(status);
CREATE INDEX idx_cash_flows_tenant ON public.cash_flows(tenant_id);
CREATE INDEX idx_cash_flows_company ON public.cash_flows(company_id);
CREATE INDEX idx_cash_flows_date ON public.cash_flows(date);
CREATE INDEX idx_cash_flows_type ON public.cash_flows(type);
CREATE INDEX idx_cash_flows_related_payable ON public.cash_flows(related_account_payable_id);
CREATE INDEX idx_cash_flows_related_receivable ON public.cash_flows(related_account_receivable_id);

CREATE TRIGGER bank_accounts_updated_at
BEFORE UPDATE ON public.bank_accounts
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TRIGGER cash_flows_updated_at
BEFORE UPDATE ON public.cash_flows
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cash_flows ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.bank_accounts, public.cash_flows FROM PUBLIC, anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bank_accounts, public.cash_flows TO authenticated;
GRANT ALL ON public.bank_accounts, public.cash_flows TO service_role;

CREATE POLICY bank_accounts_finance_select ON public.bank_accounts
FOR SELECT TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND (
    public.user_has_permission(auth.uid(), 'finance'::text, 'read'::text, tenant_id)
    OR public.user_has_permission(auth.uid(), 'finance'::text, 'dashboard'::text, tenant_id)
  ))
);

CREATE POLICY bank_accounts_finance_insert ON public.bank_accounts
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'create'::text, tenant_id))
);

CREATE POLICY bank_accounts_finance_update ON public.bank_accounts
FOR UPDATE TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'update'::text, tenant_id))
)
WITH CHECK (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'update'::text, tenant_id))
);

CREATE POLICY bank_accounts_finance_delete ON public.bank_accounts
FOR DELETE TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'delete'::text, tenant_id))
);

CREATE POLICY cash_flows_finance_select ON public.cash_flows
FOR SELECT TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND (
    public.user_has_permission(auth.uid(), 'finance.cashflow'::text, 'read'::text, tenant_id)
    OR public.user_has_permission(auth.uid(), 'finance'::text, 'read'::text, tenant_id)
    OR public.user_has_permission(auth.uid(), 'finance'::text, 'dashboard'::text, tenant_id)
  ))
);

CREATE POLICY cash_flows_finance_insert ON public.cash_flows
FOR INSERT TO authenticated
WITH CHECK (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'create'::text, tenant_id))
);

CREATE POLICY cash_flows_finance_update ON public.cash_flows
FOR UPDATE TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'update'::text, tenant_id))
)
WITH CHECK (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'update'::text, tenant_id))
);

CREATE POLICY cash_flows_finance_delete ON public.cash_flows
FOR DELETE TO authenticated
USING (
  public.is_admin_master()
  OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(), 'finance'::text, 'delete'::text, tenant_id))
);

COMMIT;