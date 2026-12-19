
-- Turn membership-only permissive policies into tenant + module permission gates.
-- Existing policies remain as the permissive layer; these RESTRICTIVE policies
-- ensure that membership alone never authorizes a write.
DO $$
DECLARE
  t text;
  op text;
  res text;
  act text;
  policy_name text;
  guard_expr text;
  has_tenant boolean;
BEGIN
  FOR t IN
    SELECT DISTINCT p.tablename
    FROM pg_policies p
    WHERE p.schemaname='public'
      AND p.cmd IN ('INSERT','UPDATE','DELETE','ALL')
      AND p.permissive='PERMISSIVE'
      AND (p.roles::text ILIKE '%public%' OR p.roles::text ILIKE '%authenticated%')
      AND (
        COALESCE(p.with_check,'') ~* 'is_tenant_member'
        OR COALESCE(p.qual,'') ~* 'is_tenant_member'
      )
      AND COALESCE(p.with_check,'') !~* '(user_has_permission|current_person_id|auth\.uid|is_admin_master)'
      AND COALESCE(p.qual,'') !~* '(user_has_permission|current_person_id|auth\.uid|is_admin_master)'
      AND EXISTS (
        SELECT 1 FROM information_schema.columns c
        WHERE c.table_schema='public' AND c.table_name=p.tablename AND c.column_name='tenant_id'
      )
  LOOP
    -- Existing P0 RBAC guards already cover these table/operation combinations.
    IF EXISTS (
      SELECT 1 FROM pg_policies
      WHERE schemaname='public' AND tablename=t
        AND policyname IN (
          t||'_rbac_insert_guard',t||'_rbac_update_guard',t||'_rbac_read_guard'
        )
    ) THEN
      -- Do not skip the whole table: each operation is checked below.
      NULL;
    END IF;

    res := CASE
      WHEN t IN ('accounts_payable','accounts_receivable') THEN
        CASE WHEN t='accounts_payable' THEN 'finance.accounts_payable' ELSE 'finance.accounts_receivable' END
      WHEN t IN ('financial_accounts','financial_categories','financial_installments',
                 'financial_installment_payments','financial_installment_cancellations',
                 'financial_transactions','cost_centers','payments','receipts','bank_reconciliations') THEN 'finance'
      WHEN t='candidate_job_alerts' THEN 'candidate_job_alerts'
      WHEN t='talent_pool_memberships' OR t='job_matches' THEN 'talent_pool'
      WHEN t='candidate_documents' THEN 'candidate_documents'
      WHEN t LIKE 'candidate%' OR t='skills' THEN 'candidates'
      WHEN t LIKE 'application%' THEN 'applications'
      WHEN t='job_skills' OR t='jobs' THEN 'jobs'
      WHEN t='recruitment_demands' THEN 'recruitment_demands'
      WHEN t IN ('recruitment_stages','stage_templates') THEN 'recruitment.stage'
      WHEN t LIKE 'recruitment%' OR t LIKE 'interview%' THEN 'recruitment'
      WHEN t LIKE 'company%' OR t IN ('customers','customer_feedback','customer_ratings','leads','interactions','quotes','quote_items') THEN 'companies'
      WHEN t LIKE 'employee%' OR t IN ('employees','departments','positions') THEN 'employees'
      WHEN t LIKE 'contract%' THEN 'contracts'
      WHEN t LIKE 'service%' OR t LIKE 'work_order%' THEN 'service_orders'
      WHEN t LIKE 'support_ticket%' THEN 'support_tickets'
      WHEN t LIKE 'task%' THEN 'tasks'
      WHEN t LIKE 'automation%' THEN 'automations'
      WHEN t LIKE 'integration%' THEN 'integrations'
      WHEN t LIKE 'ai_%' OR t LIKE 'chat_%' THEN 'chat'
      WHEN t LIKE 'file%' OR t='media_assets' THEN 'files'
      WHEN t LIKE 'document%' THEN 'documents'
      WHEN t LIKE 'fiscal%' OR t LIKE 'invoice%' OR t LIKE 'tax%' THEN 'fiscal'
      WHEN t LIKE 'purchase_receipt%' THEN 'purchase_receipts'
      WHEN t LIKE 'purchase_order%' OR t LIKE 'purchase_request%' OR t LIKE 'purchase_quotation%' OR t LIKE 'purchase_status%' THEN 'purchase_orders'
      WHEN t LIKE 'product%' THEN 'products'
      WHEN t LIKE 'stock%' OR t LIKE 'warehouse%' OR t LIKE 'material_%' OR t LIKE 'epi_%' OR t LIKE 'third_party_custody%' THEN 'stock_movements'
      WHEN t LIKE 'report_%' OR t='validation_results' THEN 'reports'
      WHEN t LIKE 'notification%' THEN 'notifications'
      WHEN t LIKE 'email_%' THEN 'integrations'
      WHEN t LIKE 'calendar%' OR t='calendars' OR t LIKE 'meeting_room%' THEN 'tasks'
      WHEN t IN ('consents','data_deletion_requests','data_export_requests','data_retention_policies','privacy_requests','legal_acceptances') THEN 'lgpd'
      WHEN t LIKE 'administrative_%' THEN 'tenant'
      WHEN t='suppliers' THEN 'finance.suppliers'
      ELSE '__admin_only__'
    END;

    FOREACH op IN ARRAY ARRAY['INSERT','UPDATE','DELETE'] LOOP
      IF NOT EXISTS (
        SELECT 1 FROM pg_policies p
        WHERE p.schemaname='public' AND p.tablename=t AND p.permissive='PERMISSIVE'
          AND p.cmd IN (op,'ALL')
          AND (p.roles::text ILIKE '%public%' OR p.roles::text ILIKE '%authenticated%')
      ) THEN
        CONTINUE;
      END IF;

      IF EXISTS (
        SELECT 1 FROM pg_policies p
        WHERE p.schemaname='public' AND p.tablename=t
          AND p.policyname = t||'_rbac_'||lower(op)||'_guard'
      ) THEN
        CONTINUE;
      END IF;

      act := CASE
        WHEN t IN ('bank_reconciliations') THEN 'reconcile'
        WHEN t IN ('candidate_job_alerts','talent_pool_memberships','recruitment_stages','stage_templates') THEN 'manage'
        WHEN t='consents' THEN 'manage_consent'
        WHEN t='data_retention_policies' THEN 'manage_retention'
        WHEN t LIKE 'report_%' OR t='validation_results' THEN 'generate'
        WHEN t LIKE 'fiscal_%' OR t LIKE 'invoice%' THEN 'invoices'
        WHEN t LIKE 'tax%' THEN 'taxes'
        WHEN t LIKE 'purchase_receipt%' AND op<>'INSERT' THEN 'confirm'
        WHEN t LIKE 'purchase_receipt%' THEN 'create'
        WHEN t='candidate_profile_views' THEN 'read'
        WHEN t='job_matches' THEN 'match'
        WHEN t='application_status_history' OR t='application_profile_snapshots' THEN 'update'
        WHEN t='ai_conversations' AND op='UPDATE' THEN 'handoff'
        WHEN t='chat_rooms' AND op='UPDATE' THEN 'handoff'
        WHEN t='notifications' AND op='INSERT' THEN 'create'
        WHEN t='notifications' AND op='UPDATE' THEN 'read'
        WHEN t='services' THEN CASE WHEN op='INSERT' THEN 'create' WHEN op='UPDATE' THEN 'update' ELSE 'delete' END
        WHEN t='support_ticket_assignments' THEN 'assign'
        WHEN t='support_ticket_status_history' THEN 'update'
        WHEN t='administrative_approvals' THEN 'manage'
        WHEN t LIKE 'administrative_%' AND op='UPDATE' THEN 'update'
        WHEN t LIKE 'administrative_%' THEN 'manage'
        WHEN t='stock_movements' AND op='INSERT' THEN 'create'
        WHEN t LIKE 'stock_%' AND op='INSERT' THEN 'create'
        WHEN t LIKE 'material_%' AND op='INSERT' THEN 'create'
        WHEN t LIKE 'epi_%' AND op='INSERT' THEN 'create'
        WHEN t LIKE 'third_party_custody%' AND op='INSERT' THEN 'create'
        WHEN t='financial_installment_cancellations' THEN 'update'
        WHEN t='payments' OR t='receipts' THEN CASE WHEN op='INSERT' THEN 'create' WHEN op='UPDATE' THEN 'update' ELSE 'delete' END
        ELSE CASE WHEN op='INSERT' THEN 'create' WHEN op='UPDATE' THEN 'update' ELSE 'delete' END
      END;

      -- Per-person / system-owned tables use ownership or admin rules rather than tenant membership alone.
      IF t IN ('dashboard_layouts','notification_preferences','feedback') THEN
        guard_expr := format(
          '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id) OR (public.is_tenant_member(tenant_id) AND person_id=public.current_person_id()))'
        );
      ELSIF t='notifications' AND op='UPDATE' THEN
        guard_expr := '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id) OR (public.is_tenant_member(tenant_id) AND (recipient_person_id=public.current_person_id() OR user_id=auth.uid())))';
      ELSIF t IN ('data_deletion_requests','data_export_requests','privacy_requests','legal_acceptances') AND op='INSERT' THEN
        guard_expr := '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id) OR (public.is_tenant_member(tenant_id) AND person_id=public.current_person_id()))';
      ELSIF t IN ('data_deletion_requests','data_export_requests','privacy_requests','legal_acceptances') THEN
        guard_expr := '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id))';
      ELSIF t='consents' THEN
        guard_expr := '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id) OR (public.is_tenant_member(tenant_id) AND (person_id=public.current_person_id() OR public.user_has_permission(auth.uid(),''lgpd'',''manage_consent'',tenant_id))))';
      ELSIF t IN ('dashboard_widgets','ai_usage','file_access_logs','sessions','password_policies',
                  'fiscal_api_requests','fiscal_api_responses','webhook_deliveries',
                  'integration_events','integration_errors','integration_sync_runs') THEN
        guard_expr := '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id))';
      ELSE
        IF res='__admin_only__' THEN
          guard_expr := '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id))';
        ELSE
          guard_expr := format(
            '(public.is_admin_master() OR public.can_manage_role_assignment(tenant_id) OR (public.is_tenant_member(tenant_id) AND public.user_has_permission(auth.uid(),%L,%L,tenant_id)))',
            res,act
          );
        END IF;
      END IF;

      policy_name := CASE op
        WHEN 'INSERT' THEN 'canon_rbac_i_'||substr(md5(t),1,8)
        WHEN 'UPDATE' THEN 'canon_rbac_u_'||substr(md5(t),1,8)
        ELSE 'canon_rbac_d_'||substr(md5(t),1,8)
      END;

      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I',policy_name,t);
      IF op='INSERT' THEN
        EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR INSERT TO authenticated WITH CHECK %s',policy_name,t,guard_expr);
      ELSIF op='UPDATE' THEN
        EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR UPDATE TO authenticated USING %s WITH CHECK %s',policy_name,t,guard_expr,guard_expr);
      ELSE
        EXECUTE format('CREATE POLICY %I ON public.%I AS RESTRICTIVE FOR DELETE TO authenticated USING %s',policy_name,t,guard_expr);
      END IF;
    END LOOP;
  END LOOP;
END $$;
