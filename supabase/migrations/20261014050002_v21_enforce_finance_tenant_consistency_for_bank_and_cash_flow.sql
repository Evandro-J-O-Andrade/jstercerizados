
BEGIN;
CREATE UNIQUE INDEX IF NOT EXISTS accounts_payable_id_tenant_uidx ON public.accounts_payable(id,tenant_id);
CREATE UNIQUE INDEX IF NOT EXISTS accounts_receivable_id_tenant_uidx ON public.accounts_receivable(id,tenant_id);

ALTER TABLE public.bank_accounts
  ADD CONSTRAINT bank_accounts_company_tenant_fkey
  FOREIGN KEY (company_id,tenant_id) REFERENCES public.companies(id,tenant_id)
  ON DELETE SET NULL (company_id);

ALTER TABLE public.cash_flows
  ADD CONSTRAINT cash_flows_company_tenant_fkey
  FOREIGN KEY (company_id,tenant_id) REFERENCES public.companies(id,tenant_id)
  ON DELETE SET NULL (company_id);

ALTER TABLE public.cash_flows
  ADD CONSTRAINT cash_flows_payable_tenant_fkey
  FOREIGN KEY (related_account_payable_id,tenant_id)
  REFERENCES public.accounts_payable(id,tenant_id)
  ON DELETE SET NULL (related_account_payable_id);

ALTER TABLE public.cash_flows
  ADD CONSTRAINT cash_flows_receivable_tenant_fkey
  FOREIGN KEY (related_account_receivable_id,tenant_id)
  REFERENCES public.accounts_receivable(id,tenant_id)
  ON DELETE SET NULL (related_account_receivable_id);
COMMIT;