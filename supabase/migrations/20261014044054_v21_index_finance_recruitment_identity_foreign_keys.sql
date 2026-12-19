
-- High-value FK indexes for the finance, recruitment and identity paths.
CREATE INDEX IF NOT EXISTS idx_accounts_payable_actor_person_id ON public.accounts_payable(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_accounts_payable_company_id ON public.accounts_payable(company_id);
CREATE INDEX IF NOT EXISTS idx_accounts_payable_purchase_order_id ON public.accounts_payable(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_accounts_payable_purchase_receipt_id ON public.accounts_payable(purchase_receipt_id);
CREATE INDEX IF NOT EXISTS idx_accounts_payable_supplier_id ON public.accounts_payable(supplier_id);

CREATE INDEX IF NOT EXISTS idx_accounts_receivable_actor_person_id ON public.accounts_receivable(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_company_id ON public.accounts_receivable(company_id);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_contract_id ON public.accounts_receivable(contract_id);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_invoice_id ON public.accounts_receivable(invoice_id);
CREATE INDEX IF NOT EXISTS idx_accounts_receivable_service_order_id ON public.accounts_receivable(service_order_id);

CREATE INDEX IF NOT EXISTS idx_bank_reconciliations_actor_person_id ON public.bank_reconciliations(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_financial_categories_parent_id ON public.financial_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_financial_installment_cancellations_actor_person_id ON public.financial_installment_cancellations(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_financial_installment_cancellations_tenant_id ON public.financial_installment_cancellations(tenant_id);
CREATE INDEX IF NOT EXISTS idx_financial_installment_payments_actor_person_id ON public.financial_installment_payments(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_financial_installment_payments_tenant_id ON public.financial_installment_payments(tenant_id);
CREATE INDEX IF NOT EXISTS idx_financial_installments_account_payable_id ON public.financial_installments(account_payable_id);
CREATE INDEX IF NOT EXISTS idx_financial_installments_account_receivable_id ON public.financial_installments(account_receivable_id);
CREATE INDEX IF NOT EXISTS idx_financial_installments_actor_person_id ON public.financial_installments(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_actor_person_id ON public.financial_transactions(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_category_id ON public.financial_transactions(category_id);
CREATE INDEX IF NOT EXISTS idx_financial_transactions_cost_center_id ON public.financial_transactions(cost_center_id);
CREATE INDEX IF NOT EXISTS idx_payments_actor_person_id ON public.payments(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_receipts_actor_person_id ON public.receipts(actor_person_id);

CREATE INDEX IF NOT EXISTS idx_recruitment_processes_actor_person_id ON public.recruitment_processes(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_recruitment_stages_actor_person_id ON public.recruitment_stages(actor_person_id);
CREATE INDEX IF NOT EXISTS idx_recruitment_stages_stage_template_id ON public.recruitment_stages(stage_template_id);
CREATE INDEX IF NOT EXISTS idx_role_assignments_role_id ON public.role_assignments(role_id);
