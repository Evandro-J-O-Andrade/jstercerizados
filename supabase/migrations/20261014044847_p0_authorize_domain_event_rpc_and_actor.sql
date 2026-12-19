
CREATE OR REPLACE FUNCTION public.emit_domain_event(
  p_event_name text,
  p_aggregate_type text,
  p_aggregate_id uuid,
  p_tenant_id uuid,
  p_payload jsonb DEFAULT '{}'::jsonb,
  p_idempotency_key text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_event_id uuid;
  v_resource text;
  v_action text;
  v_event text := lower(coalesce(p_event_name,''));
  v_aggregate text := lower(coalesce(p_aggregate_type,''));
  v_exists boolean := false;
BEGIN
  IF p_tenant_id IS NULL OR p_aggregate_id IS NULL
     OR length(trim(coalesce(p_event_name,'')))=0
     OR length(trim(coalesce(p_aggregate_type,'')))=0 THEN
    RAISE EXCEPTION 'domain event requires tenant, aggregate, and event identifiers';
  END IF;

  IF auth.uid() IS NOT NULL
     AND NOT public.is_admin_master()
     AND NOT public.can_manage_role_assignment(p_tenant_id) THEN
    IF NOT public.is_tenant_member(p_tenant_id) THEN
      RAISE EXCEPTION 'not a member of the event tenant';
    END IF;

    v_resource := CASE v_aggregate
      WHEN 'candidate' THEN 'candidates'
      WHEN 'candidates' THEN 'candidates'
      WHEN 'application' THEN 'applications'
      WHEN 'applications' THEN 'applications'
      WHEN 'job' THEN 'jobs'
      WHEN 'jobs' THEN 'jobs'
      WHEN 'company' THEN 'companies'
      WHEN 'companies' THEN 'companies'
      WHEN 'employee' THEN 'employees'
      WHEN 'employees' THEN 'employees'
      WHEN 'financial_transaction' THEN 'finance'
      WHEN 'accounts_payable' THEN 'finance.accounts_payable'
      WHEN 'accounts_receivable' THEN 'finance.accounts_receivable'
      WHEN 'service_order' THEN 'service_orders'
      WHEN 'task' THEN 'tasks'
      WHEN 'support_ticket' THEN 'support_tickets'
      WHEN 'product' THEN 'products'
      WHEN 'stock_movement' THEN 'stock_movements'
      WHEN 'purchase_order' THEN 'purchase_orders'
      WHEN 'course' THEN 'courses'
      WHEN 'chat_room' THEN 'chat'
      WHEN 'recruitment_process' THEN 'recruitment'
      WHEN 'recruitment_stage' THEN 'recruitment.stage'
      ELSE NULL
    END;

    v_action := CASE
      WHEN v_event ~ '(^|[._])(created|create|submitted|registered)$' THEN 'create'
      WHEN v_event ~ '(^|[._])(updated|update|changed|published)$' THEN 'update'
      WHEN v_event ~ '(^|[._])(advanced|advance)$' THEN 'advance'
      WHEN v_event ~ '(^|[._])(rejected|reject)$' THEN 'reject'
      WHEN v_event ~ '(^|[._])(hired|approved|approve)$' THEN 'approve'
      WHEN v_event ~ '(^|[._])(interview|interview_scheduled|interviewed)$' THEN 'interview'
      WHEN v_event ~ '(^|[._])(handoff|handed_off)$' THEN 'handoff'
      WHEN v_event ~ '(^|[._])(matched|match)$' THEN 'match'
      WHEN v_event ~ '(^|[._])(reconciled|reconcile)$' THEN 'reconcile'
      WHEN v_event ~ '(^|[._])(closed|close)$' THEN 'close'
      WHEN v_event ~ '(^|[._])(completed|complete)$' THEN 'complete'
      WHEN v_event ~ '(^|[._])(assigned|assign)$' THEN 'assign'
      WHEN v_event ~ '(^|[._])(deleted|delete)$' THEN 'delete'
      ELSE NULL
    END;

    IF v_resource IS NULL OR v_action IS NULL THEN
      RAISE EXCEPTION 'event type or aggregate type is not authorized for direct client emission';
    END IF;

    IF NOT public.user_has_permission(auth.uid(),v_resource,v_action,p_tenant_id) THEN
      RAISE EXCEPTION 'missing permission % for domain event', v_resource||'.'||v_action;
    END IF;

    CASE v_aggregate
      WHEN 'candidate','candidates' THEN
        SELECT EXISTS(SELECT 1 FROM public.candidates WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'application','applications' THEN
        SELECT EXISTS(SELECT 1 FROM public.applications WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'job','jobs' THEN
        SELECT EXISTS(SELECT 1 FROM public.jobs WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'company','companies' THEN
        SELECT EXISTS(SELECT 1 FROM public.companies WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'employee','employees' THEN
        SELECT EXISTS(SELECT 1 FROM public.employees WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'financial_transaction' THEN
        SELECT EXISTS(SELECT 1 FROM public.financial_transactions WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'accounts_payable' THEN
        SELECT EXISTS(SELECT 1 FROM public.accounts_payable WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'accounts_receivable' THEN
        SELECT EXISTS(SELECT 1 FROM public.accounts_receivable WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'service_order' THEN
        SELECT EXISTS(SELECT 1 FROM public.service_orders WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'task' THEN
        SELECT EXISTS(SELECT 1 FROM public.tasks WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'support_ticket' THEN
        SELECT EXISTS(SELECT 1 FROM public.support_tickets WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'product' THEN
        SELECT EXISTS(SELECT 1 FROM public.products WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'stock_movement' THEN
        SELECT EXISTS(SELECT 1 FROM public.stock_movements WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'purchase_order' THEN
        SELECT EXISTS(SELECT 1 FROM public.purchase_orders WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'course' THEN
        SELECT EXISTS(SELECT 1 FROM public.courses WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'chat_room' THEN
        SELECT EXISTS(SELECT 1 FROM public.chat_rooms WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'recruitment_process' THEN
        SELECT EXISTS(SELECT 1 FROM public.recruitment_processes WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      WHEN 'recruitment_stage' THEN
        SELECT EXISTS(SELECT 1 FROM public.recruitment_stages WHERE id=p_aggregate_id AND tenant_id=p_tenant_id) INTO v_exists;
      ELSE
        v_exists := false;
    END CASE;

    IF NOT v_exists THEN
      RAISE EXCEPTION 'aggregate does not exist in the authorized tenant';
    END IF;
  END IF;

  v_event_id := public.domain_event_emit(
    p_tenant_id,p_event_name,p_aggregate_type,p_aggregate_id,p_payload,p_idempotency_key
  );
  RETURN v_event_id;
END;
$function$;

CREATE OR REPLACE FUNCTION public.domain_event_emit(
  p_tenant_id uuid,
  p_event_type text,
  p_aggregate_type text,
  p_aggregate_id uuid,
  p_payload jsonb DEFAULT '{}'::jsonb,
  p_idempotency_key text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_event_id uuid;
  v_actor uuid;
  v_correlation uuid;
  v_causation uuid;
  v_idempotency_key text;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    SELECT p.id INTO v_actor FROM public.people p WHERE p.auth_user_id=auth.uid();
  ELSE
    BEGIN
      v_actor := nullif(current_setting('app.current_person_id', true),'')::uuid;
    EXCEPTION WHEN invalid_text_representation THEN
      v_actor := NULL;
    END;
  END IF;

  v_correlation := nullif(current_setting('app.correlation_id', true),'')::uuid;
  v_causation := nullif(current_setting('app.causation_id', true),'')::uuid;
  v_idempotency_key := coalesce(
    p_idempotency_key,
    p_event_type||':'||p_aggregate_type||':'||p_aggregate_id::text||':'||to_char(now(),'YYYYMMDDHH24MISSUS')
  );

  INSERT INTO public.domain_events
    (tenant_id,event_type,aggregate_type,aggregate_id,actor_person_id,payload,correlation_id,causation_id,idempotency_key)
  VALUES
    (p_tenant_id,p_event_type,p_aggregate_type,p_aggregate_id,v_actor,coalesce(p_payload,'{}'::jsonb),v_correlation,v_causation,v_idempotency_key)
  ON CONFLICT (idempotency_key) DO NOTHING
  RETURNING id INTO v_event_id;

  IF v_event_id IS NULL THEN
    SELECT id INTO v_event_id FROM public.domain_events WHERE idempotency_key=v_idempotency_key;
  END IF;

  RETURN v_event_id;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.domain_event_emit(uuid,text,text,uuid,jsonb,text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.emit_domain_event(text,text,uuid,uuid,jsonb,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.emit_domain_event(text,text,uuid,uuid,jsonb,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.emit_domain_event(text,text,uuid,uuid,jsonb,text) TO service_role;
