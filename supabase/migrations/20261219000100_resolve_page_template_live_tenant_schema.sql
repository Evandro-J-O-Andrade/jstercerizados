-- =============================================================================
-- 20261219000100_resolve_page_template_live_tenant_schema.sql
-- =============================================================================
-- Align the existing page-template RPC with the live tenants schema and
-- validate caller context before resolving person/tenant variables.
-- This migration is local-only until the owner separately approves applying it.

BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '30s';

DO $preflight$
DECLARE
  missing_columns text[];
BEGIN
  IF to_regclass('public.page_templates') IS NULL THEN
    RAISE EXCEPTION 'page-template repair blocked: public.page_templates is missing';
  END IF;

  SELECT array_agg(required.column_name ORDER BY required.column_name)
    INTO missing_columns
  FROM (VALUES ('id'), ('name'), ('slug')) AS required(column_name)
  WHERE NOT EXISTS (
    SELECT 1
    FROM information_schema.columns AS column_info
    WHERE column_info.table_schema = 'public'
      AND column_info.table_name = 'tenants'
      AND column_info.column_name = required.column_name
  );

  IF coalesce(cardinality(missing_columns), 0) > 0 THEN
    RAISE EXCEPTION 'page-template repair blocked: missing tenants columns %',
      array_to_string(missing_columns, ', ');
  END IF;

  SELECT array_agg(required.column_name ORDER BY required.column_name)
    INTO missing_columns
  FROM (VALUES ('id'), ('full_name'), ('email')) AS required(column_name)
  WHERE NOT EXISTS (
    SELECT 1
    FROM information_schema.columns AS column_info
    WHERE column_info.table_schema = 'public'
      AND column_info.table_name = 'people'
      AND column_info.column_name = required.column_name
  );

  IF coalesce(cardinality(missing_columns), 0) > 0 THEN
    RAISE EXCEPTION 'page-template repair blocked: missing people columns %',
      array_to_string(missing_columns, ', ');
  END IF;

  IF to_regprocedure('public.current_person_id()') IS NULL
     OR to_regprocedure('public.is_tenant_member(uuid)') IS NULL
     OR to_regprocedure('public.is_admin_master()') IS NULL THEN
    RAISE EXCEPTION 'page-template repair blocked: required identity/tenant guards are missing';
  END IF;
END;
$preflight$;

CREATE OR REPLACE FUNCTION public.resolve_page_template(
  p_key text,
  p_person_id uuid DEFAULT NULL,
  p_tenant_id uuid DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY INVOKER
SET search_path = pg_catalog, public, auth, pg_temp
AS $function$
DECLARE
  v_row public.page_templates%ROWTYPE;
  v_vars jsonb := '{}'::jsonb;
  v_missing text[] := ARRAY[]::text[];
  v_resolved text;
  v_token text;
  v_value jsonb;
  v_pattern CONSTANT text := E'%([a-zA-Z_][a-zA-Z0-9_]*(?:\\.[a-zA-Z_][a-zA-Z0-9_]*)*)%';
BEGIN
  -- A person context is self-only, including for callers with broad read access.
  IF p_person_id IS NOT NULL THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Template context not authorized' USING ERRCODE = '42501';
    END IF;
    IF p_person_id IS DISTINCT FROM public.current_person_id() THEN
      RAISE EXCEPTION 'Template context not authorized' USING ERRCODE = '42501';
    END IF;
  END IF;

  -- Tenant context must belong to the authenticated caller or Admin Master.
  IF p_tenant_id IS NOT NULL THEN
    IF auth.uid() IS NULL THEN
      RAISE EXCEPTION 'Template context not authorized' USING ERRCODE = '42501';
    END IF;
    IF NOT coalesce(public.is_admin_master(), false)
       AND NOT coalesce(public.is_tenant_member(p_tenant_id), false) THEN
      RAISE EXCEPTION 'Template context not authorized' USING ERRCODE = '42501';
    END IF;
  END IF;

  SELECT *
    INTO v_row
  FROM public.page_templates
  WHERE key = p_key AND is_active = true
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'found', false,
      'key', p_key,
      'raw', NULL,
      'resolved', NULL,
      'vars', '{}'::jsonb,
      'missing', ARRAY[]::text[]
    );
  END IF;

  -- Person variables are available only for the caller's own person row.
  IF p_person_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', person_row.id,
      'full_name', coalesce(person_row.full_name, ''),
      'email', coalesce(person_row.email, '')
    )
      INTO v_value
    FROM public.people AS person_row
    WHERE person_row.id = p_person_id;

    IF v_value IS NOT NULL THEN
      v_vars := v_vars || jsonb_build_object('person', v_value, 'user', v_value);
    END IF;
  END IF;

  -- The live tenants schema confirms id/name/slug; it has no plan column.
  -- Do not synthesize plan data: a %tenant.plan% token remains in `missing`.
  IF p_tenant_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', tenant_row.id,
      'name', coalesce(tenant_row.name, ''),
      'slug', coalesce(tenant_row.slug, '')
    )
      INTO v_value
    FROM public.tenants AS tenant_row
    WHERE tenant_row.id = p_tenant_id;

    IF v_value IS NOT NULL THEN
      v_vars := v_vars || jsonb_build_object('tenant', v_value);
    END IF;
  END IF;

  v_vars := v_vars || jsonb_build_object(
    'company', jsonb_build_object(
      'name', 'J&S Empregos LTDA',
      'tagline', 'Conectando pessoas, fortalecendo negócios.'
    )
  );

  v_resolved := v_row.body;
  FOR v_token IN
    SELECT DISTINCT token_parts[1]
    FROM regexp_matches(v_row.body, v_pattern, 'g') AS matches(token_parts)
  LOOP
    v_value := v_vars #> string_to_array(v_token, '.');
    IF v_value IS NULL OR jsonb_typeof(v_value) = 'null' THEN
      v_missing := array_append(v_missing, v_token);
    ELSE
      v_resolved := replace(v_resolved, '%' || v_token || '%', v_value #>> '{}');
    END IF;
  END LOOP;

  RETURN jsonb_build_object(
    'found', true,
    'key', v_row.key,
    'title', v_row.title,
    'raw', v_row.body,
    'resolved', v_resolved,
    'vars', v_vars,
    'missing', to_jsonb(v_missing)
  );
END;
$function$;

REVOKE ALL ON FUNCTION public.resolve_page_template(text, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.resolve_page_template(text, uuid, uuid)
  TO anon, authenticated, service_role;

COMMENT ON FUNCTION public.resolve_page_template(text, uuid, uuid) IS
  'Resolves active page templates using caller-owned person and authorized tenant context; tenant vars reflect the live id/name/slug schema.';

COMMIT;
