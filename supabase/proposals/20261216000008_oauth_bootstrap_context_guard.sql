-- Local proposal only: OAuth bootstrap must run only for explicit signup context.
-- Do not apply remotely until Microsoft candidate onboarding is homologated.
BEGIN;

CREATE OR REPLACE FUNCTION public.bootstrap_candidate_from_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tenant_id uuid;
  v_person_id uuid;
  v_candidate_role_id uuid;
  v_signup_origin text;
  v_must_change_password boolean;
  v_full_name text;
BEGIN
  SET LOCAL row_security = off;

  -- NULL/unknown context is not candidate consent. It must go to onboarding.
  IF COALESCE(NEW.raw_user_meta_data ->> 'signup_context', '') <> 'candidato' THEN
    RETURN NEW;
  END IF;

  v_signup_origin := CASE WHEN NEW.raw_user_meta_data ->> 'signup_origin' = 'admin_created' THEN 'admin_created' ELSE 'self_signup' END;
  v_must_change_password := v_signup_origin = 'admin_created';
  v_full_name := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data ->> 'full_name', '')), '');
  IF v_full_name IS NULL THEN v_full_name := NULLIF(TRIM(split_part(COALESCE(NEW.email, ''), '@', 1)), ''); END IF;
  IF NULLIF(TRIM(COALESCE(NEW.email, '')), '') IS NULL OR v_full_name IS NULL THEN
    RAISE EXCEPTION 'candidate identity requires email and name';
  END IF;

  SELECT id INTO v_tenant_id FROM public.tenants WHERE slug = 'js-empregos' AND (status = 'active' OR status IS NULL) LIMIT 1;
  IF v_tenant_id IS NULL THEN RAISE EXCEPTION 'candidate tenant is not configured'; END IF;

  SELECT id INTO v_person_id FROM public.people WHERE auth_user_id = NEW.id LIMIT 1;
  IF v_person_id IS NULL THEN
    INSERT INTO public.people (auth_user_id, full_name, email, phone, status)
    VALUES (NEW.id, v_full_name, lower(trim(NEW.email)), NULLIF(trim(coalesce(NEW.raw_user_meta_data ->> 'phone', '')), ''), 'active')
    RETURNING id INTO v_person_id;
  END IF;

  INSERT INTO public.tenant_memberships (person_id, tenant_id, status, joined_at)
  VALUES (v_person_id, v_tenant_id, 'active', now()) ON CONFLICT (person_id, tenant_id) DO NOTHING;
  INSERT INTO public.first_login_state (person_id, signup_origin, must_change_password, first_login_completed)
  VALUES (v_person_id, v_signup_origin, v_must_change_password, false) ON CONFLICT (person_id) DO NOTHING;
  INSERT INTO public.candidates (person_id, tenant_id, status)
  VALUES (v_person_id, v_tenant_id, 'active') ON CONFLICT (person_id, tenant_id) DO NOTHING;

  SELECT id INTO v_candidate_role_id FROM public.roles WHERE name = 'candidato' LIMIT 1;
  IF v_candidate_role_id IS NOT NULL THEN
    INSERT INTO public.role_assignments (person_id, role_id, tenant_id, assigned_at, created_at)
    VALUES (v_person_id, v_candidate_role_id, v_tenant_id, now(), now())
    ON CONFLICT (person_id, role_id, tenant_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.bootstrap_company_from_auth_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_tenant_id uuid;
  v_person_id uuid;
  v_company_id uuid;
  v_role_id uuid;
  v_company_name text;
  v_cnpj text;
  v_phone text;
BEGIN
  SET LOCAL row_security = off;
  IF COALESCE(NEW.raw_user_meta_data ->> 'signup_context', '') <> 'empresa' THEN RETURN NEW; END IF;

  SELECT id INTO v_tenant_id FROM public.tenants WHERE slug = 'js-empregos' AND (status = 'active' OR status IS NULL) LIMIT 1;
  IF v_tenant_id IS NULL THEN RAISE EXCEPTION 'company tenant is not configured'; END IF;
  v_company_name := NULLIF(trim(coalesce(NEW.raw_user_meta_data ->> 'company_name', '')), '');
  v_cnpj := NULLIF(trim(coalesce(NEW.raw_user_meta_data ->> 'cnpj', '')), '');
  v_phone := NULLIF(trim(coalesce(NEW.raw_user_meta_data ->> 'phone', '')), '');
  IF v_company_name IS NULL THEN RAISE EXCEPTION 'company_name is required for empresa signup'; END IF;

  SELECT id INTO v_person_id FROM public.people WHERE auth_user_id = NEW.id LIMIT 1;
  IF v_person_id IS NULL THEN
    INSERT INTO public.people (auth_user_id, full_name, email, phone, status)
    VALUES (NEW.id, coalesce(nullif(trim(NEW.raw_user_meta_data ->> 'full_name'), ''), split_part(NEW.email, '@', 1)), lower(trim(NEW.email)), v_phone, 'active')
    RETURNING id INTO v_person_id;
  END IF;
  SELECT id INTO v_company_id FROM public.companies WHERE cnpj = v_cnpj LIMIT 1;
  IF v_company_id IS NULL THEN
    INSERT INTO public.companies (tenant_id,name,legal_name,trading_name,cnpj,phone,email,status,created_by)
    VALUES (v_tenant_id,v_company_name,v_company_name,v_company_name,v_cnpj,v_phone,lower(trim(NEW.email)),'active',v_person_id)
    RETURNING id INTO v_company_id;
  END IF;
  INSERT INTO public.company_relationships (company_id,tenant_id,relationship_type,status,started_at,created_by)
  SELECT v_company_id,v_tenant_id,'client','active',now(),v_person_id
  WHERE NOT EXISTS (SELECT 1 FROM public.company_relationships WHERE company_id=v_company_id AND relationship_type='client');
  INSERT INTO public.tenant_memberships (person_id,tenant_id,status,joined_at)
  VALUES (v_person_id,v_tenant_id,'active',now()) ON CONFLICT (person_id,tenant_id) DO NOTHING;
  INSERT INTO public.first_login_state (person_id,signup_origin,must_change_password,first_login_completed)
  VALUES (v_person_id,'company_signup',false,false) ON CONFLICT (person_id) DO NOTHING;
  SELECT id INTO v_role_id FROM public.roles WHERE name='company_representative' LIMIT 1;
  IF v_role_id IS NOT NULL THEN
    INSERT INTO public.role_assignments (person_id,role_id,tenant_id,assigned_at,created_at)
    VALUES (v_person_id,v_role_id,v_tenant_id,now(),now()) ON CONFLICT (person_id,role_id,tenant_id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

COMMIT;
