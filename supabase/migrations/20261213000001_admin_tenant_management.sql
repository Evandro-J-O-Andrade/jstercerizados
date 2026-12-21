-- =============================================================================
-- PROPOSTA (NÃO APLICADA) — 20261213000001_admin_tenant_management.sql
-- =============================================================================
-- Backend do Admin Tenant (célula admin-tenant / CHECK BOULER 24H):
-- listagem de administradores efetivos, atribuição/revogação de papéis,
-- convite de membro e edição mínima de perfil — sempre com autorização
-- resolvida no banco a partir de auth.uid().
--
-- CONTRATOS REAIS REUTILIZADOS (não duplicar):
--   * public.is_admin_master() e public.can_manage_role_assignment(uuid)
--     (20260903230000_fix_roles_scope_functions.sql) — o schema instalado usa
--     roles.scope ('global'/'tenant'), NÃO is_global.
--   * Cadeia canônica: auth.uid() -> people.auth_user_id -> people.id ->
--     tenant_memberships(person_id, tenant_id, status='active') +
--     role_assignments(person_id, role_id, tenant_id NULL=global, expires_at).
--   * memberships: membership_role IN ('owner','admin','manager','member',
--     'viewer') (20260816000100).
--
-- POR QUE RPCs: a tela atual lista persons com membership ativa e os exibe
-- como administradores — errado. Administrador efetivo = assignment vigente
-- de papel administrativo, com escopo/membership corretos (ver função 1).
-- As RPCs são SECURITY DEFINER (bypass de RLS como owner) e por isso repetem
-- TODAS as checagens internamente; EXECUTE somente para authenticated.
--
-- REGRAS DE GOVERNANÇA:
--   * tenant_admin nunca atribui/revoga em outro tenant; nunca concede papel
--     global (scope='global', incl. admin_master) — só admin_master global.
--   * Anti-escalação: para chamador NÃO-global, o conjunto de permissões do
--     papel concedido deve estar contido no efetivo do chamador (assignments
--     do tenant contam só no próprio tenant; globais contam em qualquer um).
--     admin_master global DISPENSA a contenção por vínculo: no remoto ele tem
--     113 permissões vinculadas e tenant_admin 185 (77 exclusivas do tenant)
--     — contenção cega impediria ROOT de conceder tenant_admin. O limite do
--     ROOT é escopo/governança (global só por global; sem autopromoção).
--   * Ninguém atribui papel a si mesmo nem revoga a própria atribuição.
--   * Revogação é soft (expires_at=now(), histórico preservado) e nunca pode
--     zerar os tenant_admin ativos de um tenant.
--   * REMOTO REAL (confirmado 13/12/2026, okxqfyoqbhcmflpurfrw):
--     role_assignments tem UNIQUE(person_id, role_id, tenant_id) e NÃO tem
--     assigned_by. Logo: (a) reatribuir após revogar REATIVA a linha existente
--     (UPDATE), nunca insere duplicada; atribuição vigente continua negada;
--     (b) esta migration restaura assigned_by (coluna do contrato original
--     20260816000700, ausente no remoto) e cria role_assignment_history
--     (assigned/reactivated/revoked com ator e expires anterior/novo) —
--     auditoria sem apagar histórico em nenhuma transição.
--   * Convite exige pessoa existente em people; criar o usuário de auth
--     (convite por e-mail) é fluxo de aplicação/Edge separado — esta RPC só
--     cria membership+assignment. membership nasce 'invited' se a pessoa
--     ainda não tem auth_user_id, senão 'active'.
--   * Pessoa ativa e papel vigente: chamador e alvos exigem people.status=
--     'active'; "papel ativo" = atribuição vigente (expires_at) — roles não
--     tem coluna status no contrato instalado e nenhuma é inventada aqui.
--   * Edição de perfil limitada a full_name (dado da pessoa); e-mail é
--     identidade e NÃO é editável por esta via. people.full_name é identidade
--     GLOBAL compartilhada: tenant_admin só renomeia quem é membro EXCLUSIVO
--     do seu tenant e sem papel global vigente; pessoa multi-tenant ou com
--     papel global só pode ser renomeada por admin_master.
--   * Histórico de atribuições: leitura somente via
--     list_role_assignment_history (tenant exige gestão no tenant; global
--     exige admin_master) — a tabela não tem grants/policies de leitura.
--
-- PRÉ-VOO (somente leitura, projeto okxqfyoqbhcmflpurfrw):
--   SELECT to_regclass('public.list_tenant_administrators');  -- esperado NULL
--   SELECT to_regclass('public.role_assignment_history');     -- esperado NULL
--   SELECT proname FROM pg_proc WHERE proname IN
--     ('is_admin_master','can_manage_role_assignment');       -- esperado: 2
--   SELECT scope, count(*) FROM public.roles GROUP BY scope;  -- global/tenant
--   SELECT version FROM supabase_migrations.schema_migrations
--    WHERE version = '20261213000001';                        -- esperado: 0 linhas
--   Backup/PITR do projeto confirmado pelo proprietário antes de aplicar.
-- APLICAÇÃO: somente com autorização específica. ROLLBACK no final.
-- =============================================================================

BEGIN;

-- Guarda fail-loud de pré-requisitos do contrato instalado.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema='public' AND table_name='role_assignments') THEN
    RAISE EXCEPTION 'admin_tenant: role_assignments ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema='public' AND table_name='roles' AND column_name='scope') THEN
    RAISE EXCEPTION 'admin_tenant: roles.scope ausente (schema não é o instalado) — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.routines
                 WHERE routine_schema='public' AND routine_name='can_manage_role_assignment') THEN
    RAISE EXCEPTION 'admin_tenant: can_manage_role_assignment(uuid) ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema='public' AND table_name='people') THEN
    RAISE EXCEPTION 'admin_tenant: people ausente — abortando';
  END IF;
END $$;

-- Auditoria mínima real (o remoto não tem assigned_by nem tabela de histórico
-- de atribuições; nenhum mecanismo equivalente existe para reutilizar):
-- assigned_by = estado atual; role_assignment_history = cada transição.
ALTER TABLE public.role_assignments
  ADD COLUMN IF NOT EXISTS assigned_by uuid REFERENCES public.people(id);

CREATE TABLE IF NOT EXISTS public.role_assignment_history (
  id                   uuid primary key default gen_random_uuid(),
  assignment_id        uuid not null references public.role_assignments(id) on delete cascade,
  tenant_id            uuid,
  person_id            uuid not null,
  role_id              uuid not null,
  action               text not null
                       check (action in ('assigned', 'reactivated', 'revoked')),
  actor_person_id      uuid references public.people(id),
  previous_expires_at  timestamptz,
  new_expires_at       timestamptz,
  created_at           timestamptz not null default now()
);
CREATE INDEX IF NOT EXISTS idx_role_assignment_history_assignment
  ON public.role_assignment_history (assignment_id, created_at);
ALTER TABLE public.role_assignment_history ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.role_assignment_history FROM PUBLIC;

-- Helper interno: resolve a pessoa do chamador; erro se não houver.
CREATE OR REPLACE FUNCTION public.admin_tenant_caller_person()
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
DECLARE v_person_id uuid;
BEGIN
  SELECT p.id INTO v_person_id FROM public.people p
  WHERE p.auth_user_id = auth.uid() AND p.status = 'active';
  IF v_person_id IS NULL THEN
    RAISE EXCEPTION 'admin_tenant: chamador sem pessoa ativa vinculada ao auth.uid()' USING ERRCODE='42501';
  END IF;
  RETURN v_person_id;
END;
$$;

-- Helper interno: registra uma transição na auditoria (ator resolvido no banco).
CREATE OR REPLACE FUNCTION public.admin_tenant_record_history(
  p_assignment_id uuid, p_tenant_id uuid, p_person_id uuid, p_role_id uuid,
  p_action text, p_actor_person_id uuid,
  p_previous_expires_at timestamptz, p_new_expires_at timestamptz)
RETURNS void
LANGUAGE sql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  INSERT INTO public.role_assignment_history
    (assignment_id, tenant_id, person_id, role_id, action, actor_person_id,
     previous_expires_at, new_expires_at)
  VALUES
    (p_assignment_id, p_tenant_id, p_person_id, p_role_id, p_action, p_actor_person_id,
     p_previous_expires_at, p_new_expires_at);
$$;

-- Helper interno: chamador pode gerir o tenant? (admin_master global OU
-- tenant_admin vigente COM membership ativa no tenant).
CREATE OR REPLACE FUNCTION public.admin_tenant_can_manage(p_tenant_id uuid, p_person_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT
    EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.roles r ON r.id = ra.role_id
      WHERE ra.person_id = p_person_id
        AND r.name = 'admin_master' AND r.scope = 'global'
        AND (ra.expires_at IS NULL OR ra.expires_at > now())
    )
    OR EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.roles r ON r.id = ra.role_id
      JOIN public.tenant_memberships tm
        ON tm.person_id = ra.person_id AND tm.tenant_id = ra.tenant_id
      WHERE ra.person_id = p_person_id
        AND r.name = 'tenant_admin' AND r.scope = 'tenant'
        AND ra.tenant_id = p_tenant_id
        AND tm.status = 'active'
        AND (ra.expires_at IS NULL OR ra.expires_at > now())
    );
$$;

-- Anti-escalação: permissões do papel alvo ⊆ permissões efetivas do chamador
-- (assignments globais contam para qualquer tenant; tenant só no próprio).
CREATE OR REPLACE FUNCTION public.admin_tenant_role_within_caller(
  p_caller_person_id uuid, p_tenant_id uuid, p_role_id uuid)
RETURNS boolean
LANGUAGE sql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
  SELECT NOT EXISTS (
    SELECT 1
    FROM public.role_permissions rp_target
    WHERE rp_target.role_id = p_role_id
      AND NOT EXISTS (
        SELECT 1
        FROM public.role_assignments ra
        JOIN public.role_permissions rp ON rp.role_id = ra.role_id
        WHERE ra.person_id = p_caller_person_id
          AND (ra.tenant_id = p_tenant_id OR ra.tenant_id IS NULL)
          AND (ra.expires_at IS NULL OR ra.expires_at > now())
          AND rp.permission_id = rp_target.permission_id
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 1) LISTAR administradores efetivos do tenant
--    tenant_admin: assignment tenant vigente + membership ativa + pessoa ativa
--    admin_master: assignment global vigente (sinalizado; membership não exigida)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_tenant_administrators(p_tenant_id uuid)
RETURNS TABLE (
  assignment_id uuid,
  person_id uuid,
  full_name text,
  email text,
  person_status text,
  role_name text,
  role_scope text,
  assignment_tenant_id uuid,
  assignment_expires_at timestamptz,
  membership_status text
)
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
DECLARE v_caller uuid;
BEGIN
  v_caller := public.admin_tenant_caller_person();
  IF NOT public.admin_tenant_can_manage(p_tenant_id, v_caller) THEN
    RAISE EXCEPTION 'admin_tenant: sem permissão para listar administradores deste tenant'
      USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT ra.id, p.id, p.full_name, p.email, p.status,
         r.name, r.scope, ra.tenant_id, ra.expires_at, tm.status
  FROM public.role_assignments ra
  JOIN public.roles r ON r.id = ra.role_id
  JOIN public.people p ON p.id = ra.person_id
  LEFT JOIN public.tenant_memberships tm
    ON tm.person_id = ra.person_id AND tm.tenant_id = p_tenant_id
  WHERE (ra.expires_at IS NULL OR ra.expires_at > now())
    AND p.status = 'active'
    AND (
      (r.name = 'tenant_admin' AND r.scope = 'tenant'
       AND ra.tenant_id = p_tenant_id AND tm.status = 'active')
      OR
      (r.name = 'admin_master' AND r.scope = 'global')
    )
  ORDER BY r.scope DESC, p.full_name;
END;
$$;

-- -----------------------------------------------------------------------------
-- 2) ATRIBUIR papel (pessoa já membro ativa do tenant; papel tenant)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.assign_tenant_role(
  p_tenant_id uuid, p_person_id uuid, p_role_id uuid,
  p_expires_at timestamptz DEFAULT NULL)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid; v_role record; v_assignment_id uuid; v_is_global_admin boolean;
  v_assignment_tenant uuid; v_existing_expires timestamptz;
BEGIN
  v_caller := public.admin_tenant_caller_person();
  IF NOT public.admin_tenant_can_manage(p_tenant_id, v_caller) THEN
    RAISE EXCEPTION 'admin_tenant: sem permissão para atribuir papéis neste tenant' USING ERRCODE='42501';
  END IF;
  IF p_person_id = v_caller THEN
    RAISE EXCEPTION 'admin_tenant: autopromoção vedada (atribuir a si mesmo)' USING ERRCODE='42501';
  END IF;

  SELECT * INTO v_role FROM public.roles r WHERE r.id = p_role_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin_tenant: papel % inexistente', p_role_id USING ERRCODE='foreign_key_violation';
  END IF;

  v_is_global_admin := EXISTS (
    SELECT 1 FROM public.role_assignments ra JOIN public.roles r ON r.id = ra.role_id
    WHERE ra.person_id = v_caller AND r.name='admin_master' AND r.scope='global'
      AND (ra.expires_at IS NULL OR ra.expires_at > now()));

  IF v_role.scope = 'global' AND NOT v_is_global_admin THEN
    RAISE EXCEPTION 'admin_tenant: papel global só pode ser concedido por admin_master' USING ERRCODE='42501';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.tenant_memberships tm
                 WHERE tm.person_id = p_person_id AND tm.tenant_id = p_tenant_id AND tm.status='active') THEN
    RAISE EXCEPTION 'admin_tenant: pessoa sem membership ativa no tenant' USING ERRCODE='foreign_key_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.people p
                 WHERE p.id = p_person_id AND p.status = 'active') THEN
    RAISE EXCEPTION 'admin_tenant: pessoa alvo não está ativa' USING ERRCODE='42501';
  END IF;

  IF NOT v_is_global_admin
     AND NOT public.admin_tenant_role_within_caller(v_caller, p_tenant_id, p_role_id) THEN
    RAISE EXCEPTION 'admin_tenant: papel excede as permissões efetivas do chamador' USING ERRCODE='42501';
  END IF;

  -- Concorrência: serializa (tenant, pessoa, papel) dentro da transação,
  -- inclusive o caso ainda sem linha (o UNIQUE sozinho só falharia no INSERT).
  v_assignment_tenant := CASE WHEN v_role.scope = 'global' THEN NULL ELSE p_tenant_id END;
  PERFORM pg_advisory_xact_lock(hashtextextended(
    coalesce(v_assignment_tenant::text, 'global') || ':' || p_person_id::text || ':' || p_role_id::text, 0));

  SELECT ra.id, ra.expires_at INTO v_assignment_id, v_existing_expires
  FROM public.role_assignments ra
  WHERE ra.person_id = p_person_id AND ra.role_id = p_role_id
    AND ra.tenant_id IS NOT DISTINCT FROM v_assignment_tenant
  FOR UPDATE;

  IF v_assignment_id IS NOT NULL AND (v_existing_expires IS NULL OR v_existing_expires > now()) THEN
    RAISE EXCEPTION 'admin_tenant: atribuição vigente já existe' USING ERRCODE='unique_violation';
  END IF;

  IF v_assignment_id IS NULL THEN
    INSERT INTO public.role_assignments (person_id, role_id, tenant_id, assigned_by, assigned_at, expires_at)
    VALUES (p_person_id, p_role_id, v_assignment_tenant, v_caller, now(), p_expires_at)
    RETURNING id INTO v_assignment_id;
    PERFORM public.admin_tenant_record_history(
      v_assignment_id, v_assignment_tenant, p_person_id, p_role_id,
      'assigned', v_caller, NULL, p_expires_at);
  ELSE
    -- UNIQUE(person, role, tenant) impede nova linha: REATIVA a existente,
    -- preservando o histórico anterior em role_assignment_history.
    UPDATE public.role_assignments
    SET expires_at = p_expires_at, assigned_at = now(), assigned_by = v_caller
    WHERE id = v_assignment_id;
    PERFORM public.admin_tenant_record_history(
      v_assignment_id, v_assignment_tenant, p_person_id, p_role_id,
      'reactivated', v_caller, v_existing_expires, p_expires_at);
  END IF;
  RETURN v_assignment_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3) REVOGAR atribuição (soft: expires_at=now(); histórico preservado)
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.revoke_tenant_role(p_assignment_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid; v_ra record; v_role record; v_target_tenant uuid; v_remaining int;
  v_now timestamptz; v_rows int; v_previous_expires timestamptz;
BEGIN
  v_caller := public.admin_tenant_caller_person();

  SELECT * INTO v_ra FROM public.role_assignments ra WHERE ra.id = p_assignment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin_tenant: atribuição % inexistente', p_assignment_id USING ERRCODE='foreign_key_violation';
  END IF;

  -- Mesmo lock de assign/invite: serializa revogar x reatribuir concorrentes.
  PERFORM pg_advisory_xact_lock(hashtextextended(
    coalesce(v_ra.tenant_id::text, 'global') || ':' || v_ra.person_id::text || ':' || v_ra.role_id::text, 0));
  SELECT * INTO v_ra FROM public.role_assignments ra WHERE ra.id = p_assignment_id FOR UPDATE;
  SELECT * INTO v_role FROM public.roles r WHERE r.id = v_ra.role_id;

  -- Tenant-alvo: o da própria atribuição; atribuição global exige admin_master.
  v_target_tenant := v_ra.tenant_id;
  IF v_target_tenant IS NULL THEN
    IF public.is_admin_master() IS NOT TRUE THEN
      RAISE EXCEPTION 'admin_tenant: revogar atribuição global exige admin_master' USING ERRCODE='42501';
    END IF;
  ELSIF NOT public.admin_tenant_can_manage(v_target_tenant, v_caller) THEN
    RAISE EXCEPTION 'admin_tenant: sem permissão para revogar neste tenant' USING ERRCODE='42501';
  END IF;

  IF v_ra.person_id = v_caller THEN
    RAISE EXCEPTION 'admin_tenant: revogação da própria atribuição vedada' USING ERRCODE='42501';
  END IF;

  -- Governança: nunca zerar os tenant_admin ativos do tenant.
  IF v_role.name = 'tenant_admin' AND v_role.scope = 'tenant' AND v_target_tenant IS NOT NULL THEN
    SELECT count(*) INTO v_remaining
    FROM public.role_assignments ra2
    JOIN public.roles r2 ON r2.id = ra2.role_id
    JOIN public.tenant_memberships tm
      ON tm.person_id = ra2.person_id AND tm.tenant_id = ra2.tenant_id
    WHERE r2.name='tenant_admin' AND r2.scope='tenant'
      AND ra2.tenant_id = v_target_tenant
      AND ra2.id <> p_assignment_id
      AND tm.status='active'
      AND (ra2.expires_at IS NULL OR ra2.expires_at > now());
    IF v_remaining = 0 THEN
      RAISE EXCEPTION 'admin_tenant: último tenant_admin do tenant não pode ser revogado' USING ERRCODE='42501';
    END IF;
  END IF;

  v_now := now();
  v_previous_expires := v_ra.expires_at;
  UPDATE public.role_assignments
  SET expires_at = v_now
  WHERE id = p_assignment_id
    AND (expires_at IS NULL OR expires_at > now());
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  IF v_rows = 1 THEN
    PERFORM public.admin_tenant_record_history(
      p_assignment_id, v_target_tenant, v_ra.person_id, v_ra.role_id,
      'revoked', v_caller, v_previous_expires, v_now);
  END IF;
END;
$$;

-- -----------------------------------------------------------------------------
-- 4) CONVITE: membership (invited|active) + atribuição de papel tenant
--    Pessoa precisa existir em people. Convite de auth (e-mail) é fluxo da
--    aplicação/Edge; aqui só vínculo tenant+papel, com as mesmas guardas.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.invite_tenant_member(
  p_tenant_id uuid, p_person_id uuid, p_role_id uuid,
  p_expires_at timestamptz DEFAULT NULL)
RETURNS TABLE (membership_status text, assignment_id uuid)
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid; v_person record; v_role record; v_is_global_admin boolean; v_status text; v_aid uuid;
  v_assignment_tenant uuid; v_existing_expires timestamptz;
BEGIN
  v_caller := public.admin_tenant_caller_person();
  IF NOT public.admin_tenant_can_manage(p_tenant_id, v_caller) THEN
    RAISE EXCEPTION 'admin_tenant: sem permissão para convidar neste tenant' USING ERRCODE='42501';
  END IF;
  IF p_person_id = v_caller THEN
    RAISE EXCEPTION 'admin_tenant: convite para si mesmo vedado' USING ERRCODE='42501';
  END IF;

  SELECT * INTO v_person FROM public.people p WHERE p.id = p_person_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin_tenant: pessoa % inexistente', p_person_id USING ERRCODE='foreign_key_violation';
  END IF;
  IF v_person.status <> 'active' THEN
    RAISE EXCEPTION 'admin_tenant: pessoa não está ativa' USING ERRCODE='42501';
  END IF;
  SELECT * INTO v_role FROM public.roles r WHERE r.id = p_role_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin_tenant: papel % inexistente', p_role_id USING ERRCODE='foreign_key_violation';
  END IF;

  v_is_global_admin := EXISTS (
    SELECT 1 FROM public.role_assignments ra JOIN public.roles r ON r.id = ra.role_id
    WHERE ra.person_id = v_caller AND r.name='admin_master' AND r.scope='global'
      AND (ra.expires_at IS NULL OR ra.expires_at > now()));
  IF v_role.scope = 'global' AND NOT v_is_global_admin THEN
    RAISE EXCEPTION 'admin_tenant: papel global só pode ser concedido por admin_master' USING ERRCODE='42501';
  END IF;
  IF NOT v_is_global_admin
     AND NOT public.admin_tenant_role_within_caller(v_caller, p_tenant_id, p_role_id) THEN
    RAISE EXCEPTION 'admin_tenant: papel excede as permissões efetivas do chamador' USING ERRCODE='42501';
  END IF;

  v_status := CASE WHEN v_person.auth_user_id IS NULL THEN 'invited' ELSE 'active' END;
  INSERT INTO public.tenant_memberships (tenant_id, person_id, membership_role, status)
  VALUES (p_tenant_id, p_person_id,
          CASE WHEN v_role.name='tenant_admin' THEN 'admin' ELSE 'member' END, v_status)
  ON CONFLICT (tenant_id, person_id) DO NOTHING;

  SELECT tm.status INTO v_status FROM public.tenant_memberships tm
  WHERE tm.person_id = p_person_id AND tm.tenant_id = p_tenant_id;

  -- Membership preexistente suspensa/inativa NÃO é reativada por convite
  -- (reativação é operação administrativa separada e auditável).
  IF v_status NOT IN ('active', 'invited') THEN
    RAISE EXCEPTION 'admin_tenant: membership existente não está ativa/convidada (status %)', v_status
      USING ERRCODE = '42501';
  END IF;

  v_assignment_tenant := CASE WHEN v_role.scope = 'global' THEN NULL ELSE p_tenant_id END;
  PERFORM pg_advisory_xact_lock(hashtextextended(
    coalesce(v_assignment_tenant::text, 'global') || ':' || p_person_id::text || ':' || p_role_id::text, 0));

  SELECT ra.id, ra.expires_at INTO v_aid, v_existing_expires
  FROM public.role_assignments ra
  WHERE ra.person_id = p_person_id AND ra.role_id = p_role_id
    AND ra.tenant_id IS NOT DISTINCT FROM v_assignment_tenant
  FOR UPDATE;

  IF v_aid IS NOT NULL AND (v_existing_expires IS NULL OR v_existing_expires > now()) THEN
    RAISE EXCEPTION 'admin_tenant: atribuição vigente já existe' USING ERRCODE='unique_violation';
  END IF;

  IF v_aid IS NULL THEN
    INSERT INTO public.role_assignments (person_id, role_id, tenant_id, assigned_by, assigned_at, expires_at)
    VALUES (p_person_id, p_role_id, v_assignment_tenant, v_caller, now(), p_expires_at)
    RETURNING id INTO v_aid;
    PERFORM public.admin_tenant_record_history(
      v_aid, v_assignment_tenant, p_person_id, p_role_id,
      'assigned', v_caller, NULL, p_expires_at);
  ELSE
    UPDATE public.role_assignments
    SET expires_at = p_expires_at, assigned_at = now(), assigned_by = v_caller
    WHERE id = v_aid;
    PERFORM public.admin_tenant_record_history(
      v_aid, v_assignment_tenant, p_person_id, p_role_id,
      'reactivated', v_caller, v_existing_expires, p_expires_at);
  END IF;

  RETURN QUERY SELECT v_status, v_aid;
END;
$$;

-- -----------------------------------------------------------------------------
-- 5) Edição mínima de perfil: apenas full_name da pessoa membro do tenant.
--    (E-mail/identidade ficam fora: fluxo próprio de auth.)
--    people é identidade GLOBAL compartilhada entre tenants: tenant_admin
--    (não-admin_master) só renomeia membro exclusivo do próprio tenant e sem
--    papel global vigente; os demais casos exigem admin_master global.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_tenant_member_profile(
  p_tenant_id uuid, p_person_id uuid, p_full_name text)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE v_caller uuid; v_is_global boolean;
BEGIN
  v_caller := public.admin_tenant_caller_person();
  IF NOT public.admin_tenant_can_manage(p_tenant_id, v_caller) THEN
    RAISE EXCEPTION 'admin_tenant: sem permissão para editar membros deste tenant' USING ERRCODE='42501';
  END IF;
  IF btrim(p_full_name) = '' THEN
    RAISE EXCEPTION 'admin_tenant: full_name não pode ser vazio' USING ERRCODE='check_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tenant_memberships tm
                 WHERE tm.person_id = p_person_id AND tm.tenant_id = p_tenant_id
                   AND tm.status IN ('active', 'invited')) THEN
    RAISE EXCEPTION 'admin_tenant: pessoa sem membership ativa/convidada neste tenant' USING ERRCODE='foreign_key_violation';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.people p
                 WHERE p.id = p_person_id AND p.status = 'active') THEN
    RAISE EXCEPTION 'admin_tenant: pessoa alvo não está ativa' USING ERRCODE='42501';
  END IF;

  v_is_global := EXISTS (
    SELECT 1 FROM public.role_assignments ra JOIN public.roles r ON r.id = ra.role_id
    WHERE ra.person_id = v_caller AND r.name = 'admin_master' AND r.scope = 'global'
      AND (ra.expires_at IS NULL OR ra.expires_at > now()));

  IF NOT v_is_global THEN
    IF EXISTS (SELECT 1 FROM public.role_assignments ra
               JOIN public.roles r ON r.id = ra.role_id
               WHERE ra.person_id = p_person_id AND r.scope = 'global'
                 AND (ra.expires_at IS NULL OR ra.expires_at > now())) THEN
      RAISE EXCEPTION 'admin_tenant: pessoa com papel global — perfil só pode ser alterado por admin_master'
        USING ERRCODE = '42501';
    END IF;
    IF EXISTS (SELECT 1 FROM public.tenant_memberships tm
               WHERE tm.person_id = p_person_id AND tm.tenant_id <> p_tenant_id) THEN
      RAISE EXCEPTION 'admin_tenant: perfil compartilhado com outros tenants — identidade global só pode ser alterada por admin_master'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  UPDATE public.people SET full_name = btrim(p_full_name) WHERE id = p_person_id;
END;
$$;

-- -----------------------------------------------------------------------------
-- 6) Consultar histórico de UMA atribuição (trilha de auditoria).
--    Tenant: exige gestão no tenant da atribuição. Global: só admin_master.
--    A tabela role_assignment_history não tem leitura direta (sem grants).
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_role_assignment_history(p_assignment_id uuid)
RETURNS TABLE (
  assignment_id uuid,
  tenant_id uuid,
  person_id uuid,
  role_id uuid,
  action text,
  actor_person_id uuid,
  previous_expires_at timestamptz,
  new_expires_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql SECURITY DEFINER STABLE
SET search_path = public, pg_temp
AS $$
DECLARE v_caller uuid; v_ra record;
BEGIN
  v_caller := public.admin_tenant_caller_person();

  SELECT * INTO v_ra FROM public.role_assignments ra WHERE ra.id = p_assignment_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'admin_tenant: atribuição % inexistente', p_assignment_id USING ERRCODE='foreign_key_violation';
  END IF;

  IF v_ra.tenant_id IS NULL THEN
    IF public.is_admin_master() IS NOT TRUE THEN
      RAISE EXCEPTION 'admin_tenant: histórico de atribuição global exige admin_master' USING ERRCODE='42501';
    END IF;
  ELSIF NOT public.admin_tenant_can_manage(v_ra.tenant_id, v_caller) THEN
    RAISE EXCEPTION 'admin_tenant: sem permissão para consultar histórico neste tenant' USING ERRCODE='42501';
  END IF;

  RETURN QUERY
  SELECT h.assignment_id, h.tenant_id, h.person_id, h.role_id, h.action,
         h.actor_person_id, h.previous_expires_at, h.new_expires_at, h.created_at
  FROM public.role_assignment_history h
  WHERE h.assignment_id = p_assignment_id
  ORDER BY h.created_at, h.id;
END;
$$;

-- EXECUTE: helpers internos sem grant; RPCs públicas só para authenticated
-- (a autorização fina é refeita dentro de cada função).
REVOKE ALL ON FUNCTION public.admin_tenant_caller_person() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_tenant_record_history(uuid, uuid, uuid, uuid, text, uuid, timestamptz, timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_tenant_can_manage(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_tenant_role_within_caller(uuid, uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_tenant_administrators(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_tenant_role(uuid, uuid, uuid, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.revoke_tenant_role(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.invite_tenant_member(uuid, uuid, uuid, timestamptz) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_tenant_member_profile(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_role_assignment_history(uuid) TO authenticated;

COMMIT;

-- =============================================================================
-- PÓS-MIGRAÇÃO (somente leitura, após aplicação autorizada)
-- =============================================================================
-- SELECT proname FROM pg_proc WHERE proname IN
--   ('list_tenant_administrators','assign_tenant_role','revoke_tenant_role',
--    'invite_tenant_member','update_tenant_member_profile',
--    'list_role_assignment_history');
-- SELECT column_name FROM information_schema.columns
--  WHERE table_name='role_assignments' AND column_name='assigned_by'; -- esperado: assigned_by
-- SELECT to_regclass('public.role_assignment_history');               -- esperado: role_assignment_history
-- SELECT action, count(*) FROM public.role_assignment_history GROUP BY action;
-- Prova RLS +/- com ROOT/tenant_admin/comum em 2 tenants (roteiro do harness).
--
-- ROLLBACK:
-- BEGIN;
-- DROP FUNCTION IF EXISTS public.list_tenant_administrators(uuid);
-- DROP FUNCTION IF EXISTS public.assign_tenant_role(uuid,uuid,uuid,timestamptz);
-- DROP FUNCTION IF EXISTS public.revoke_tenant_role(uuid);
-- DROP FUNCTION IF EXISTS public.invite_tenant_member(uuid,uuid,uuid,timestamptz);
-- DROP FUNCTION IF EXISTS public.update_tenant_member_profile(uuid,uuid,text);
-- DROP FUNCTION IF EXISTS public.list_role_assignment_history(uuid);
-- DROP FUNCTION IF EXISTS public.admin_tenant_record_history(uuid,uuid,uuid,uuid,text,uuid,timestamptz,timestamptz);
-- DROP TABLE IF EXISTS public.role_assignment_history;
-- (assigned_by em role_assignments pode permanecer: coluna aditiva inócua.)
-- DROP FUNCTION IF EXISTS public.admin_tenant_caller_person();
-- DROP FUNCTION IF EXISTS public.admin_tenant_can_manage(uuid,uuid);
-- DROP FUNCTION IF EXISTS public.admin_tenant_role_within_caller(uuid,uuid,uuid);
-- COMMIT;
-- =============================================================================
