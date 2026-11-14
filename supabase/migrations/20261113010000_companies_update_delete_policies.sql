-- =============================================================================
-- 20261113010000 -- COMPANIES: POLICIES RBAC DE UPDATE E DELETE
-- =============================================================================
-- Schema: public
-- Order: after 20260816001200_rls_consolidation.sql, 20260902160001_g12_companies_public_read.sql
-- Dependencies: 20260816000300_companies, 20260816001200_rls_consolidation,
--               20260817000400_fix_role_assignments_recursion
-- Estado: NAO APLICADA REMOTAMENTE. Preparada para revisao e homologacao.
-- GATE: Exige gate de homologacao antes de aplicacao remota. NUNCA aplicar sem autorizacao explicita.
-- =============================================================================
-- POR QUE ESTE ARQUIVO FOI REESCRITO
--
-- A versao anterior desta migration autorizava UPDATE/DELETE em public.companies
-- exclusivamente por `company_relationships.tenant_id`. Essa premissa esta
-- quebrada na base remota do projeto js-empregos:
--
--   * `company_relationships.tenant_id` e NULL em 6 das 8 linhas existentes;
--   * 11 das 13 empresas nao possuem vinculo compativel;
--   * o repositorio do frontend executa
--         .update(payload).eq('id', id).eq('tenant_id', tenant).select('*').single()
--     e, quando a RLS filtra a linha, o PostgREST responde HTTP 406 / PGRST116.
--
-- Resultado pratico: nenhuma empresa era editavel pela interface. A versao
-- anterior concederia UPDATE a, no maximo, 2 empresas -- e a empresa em teste
-- ("Mistral Vidros", 79c2a556-772e-4291-b727-8102c4dae127, tenant
-- d480af07-ab6b-4561-ac3a-2a0b0c1267b5) ficaria de fora.
--
-- Modelo adotado (aprovado pelo proprietario): escopo de tenant lido
-- DIRETAMENTE de `public.companies.tenant_id`, que e a coluna que o frontend
-- usa no filtro e a mesma usada pela policy de SELECT `companies_member_read`
-- (`is_tenant_member(companies.tenant_id)`).
--
-- Nenhuma linha de `company_relationships` e alterada por esta migration.
-- =============================================================================
-- ESTADO REAL VERIFICADO NO REMOTO (consulta em pg_policy / pg_proc)
--
-- Policies atuais de public.companies:
--   * canon_rbac_i_14651675  (INSERT, check)  -> is_admin_master() OR can_manage_role_assignment(tenant_id)
--   * canon_rbac_u_14651675  (UPDATE, using+check) -> is_admin_master() OR can_manage_role_assignment(tenant_id)
--   * companies_member_read  (SELECT, using)  -> is_tenant_member(tenant_id)
--   * companies_public_read  (SELECT, using)  -> status = 'active'
--
-- NAO existe policy de DELETE em public.companies (nenhuma com polcmd = 'd').
--
-- Funcoes reais (assinaturas confirmadas):
--   * public.is_admin_master() RETURNS boolean -- SECURITY DEFINER, STABLE
--   * public.is_tenant_member(p_tenant_id uuid) RETURNS boolean -- SECURITY DEFINER
--   * public.can_manage_role_assignment(target_tenant_id uuid) RETURNS boolean -- SECURITY DEFINER
--   * public.user_has_permission(p_auth_user_id uuid, p_resource text,
--         p_action text, p_tenant_id uuid DEFAULT NULL) RETURNS boolean
--     SECURITY DEFINER, STABLE, SET search_path = pg_catalog, public, auth, pg_temp.
--     LE PENDENCIA: user_has_permission consulta `public.role_permissions` e
--     `public.permissions` (resource + action). A descricao da migration
--     20260816001200 citava `role_resource_permissions`, o que NAO corresponde
--     a definicao instalada. Esta migration usa a definicao REAL.
--
-- Permissoes reais confirmadas (resource/action):
--   * companies / update  -> code 'companies.update'
--   * companies / delete  -> code 'companies.delete'
--
-- CHECK constraints (inalterados nesta migration):
--   * companies.status: ('active','inactive','suspended','pending')
--     -> 'archived' NAO e aceito. O arquivamento via UPDATE continua bloqueado
--        ate migration propria (ver 20261113020000, que precisa ser corrigida).
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PUBLIC.COMPANIES -- UPDATE (companies.update)
-- -----------------------------------------------------------------------------
-- using:      a linha atual pertence ao tenant do usuario E o usuario tem
--             companies.update naquele tenant (ou e admin_master).
-- with check: a linha resultante tambem precisa estar no mesmo escopo, o que
--             impede "roubar" uma empresa para dentro do proprio tenant.
-- service_role nao e mencionado: ele ignora RLS por definicao (BYPASSRLS).
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Companies: RBAC update with tenant scope" ON public.companies;
DROP POLICY IF EXISTS "canon_rbac_u_14651675" ON public.companies;

CREATE POLICY "companies_rbac_update"
  ON public.companies FOR UPDATE
  USING (
    public.is_admin_master()
    OR public.user_has_permission(
      auth.uid(), 'companies', 'update', companies.tenant_id
    )
  )
  WITH CHECK (
    public.is_admin_master()
    OR public.user_has_permission(
      auth.uid(), 'companies', 'update', companies.tenant_id
    )
  );

COMMENT ON POLICY "companies_rbac_update" ON public.companies IS
'UPDATE restrito a admin_master global ou a quem possui companies.update no tenant da propria empresa (companies.tenant_id), validado por user_has_permission(). Substitui canon_rbac_u_14651675, que dependia de can_manage_role_assignment(tenant_id) e de company_relationships (tenant_id NULL em 6 de 8 vinculos), bloqueando o CRUD com HTTP 406/PGRST116.';


-- -----------------------------------------------------------------------------
-- 2. PUBLIC.COMPANIES -- DELETE (companies.delete)
-- -----------------------------------------------------------------------------
-- Nao existia policy de DELETE. O produto prefere arquivamento a exclusao
-- fisica; esta policy existe para que a acao de excluir do repositorio
-- (companiesRepository.delete) retorne erro honesto de RLS em vez de
-- "sucesso" silencioso, e para que a exclusao seja possivel quando autorizada.
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Companies: RBAC delete with tenant scope" ON public.companies;
DROP POLICY IF EXISTS "companies_rbac_delete" ON public.companies;

CREATE POLICY "companies_rbac_delete"
  ON public.companies FOR DELETE
  USING (
    public.is_admin_master()
    OR public.user_has_permission(
      auth.uid(), 'companies', 'delete', companies.tenant_id
    )
  );

COMMENT ON POLICY "companies_rbac_delete" ON public.companies IS
'DELETE restrito a admin_master global ou a quem possui companies.delete no tenant da propria empresa (companies.tenant_id). Antes desta migration nao havia nenhuma policy de DELETE em public.companies, portanto toda exclusao fisica era negada pela RLS. O fluxo preferencial continua sendo arquivamento via UPDATE de status (bloqueado pelo CHECK de companies.status ate migration propria).';


-- -----------------------------------------------------------------------------
-- 3. PUBLIC.COMPANY_RELATIONSHIPS -- DELETE restrito ao proprio tenant
-- -----------------------------------------------------------------------------
-- Mantida a intencao da versao anterior: impedir que um usuario remova vinculo
-- de outro tenant. Escopo por company_relationships.tenant_id (aqui a coluna
-- NAO e nula por definicao de schema -- o problema de NULL esta nos dados, e
-- esta policy apenas nao concede nada quando o dado estiver nulo).
-- -----------------------------------------------------------------------------

DROP POLICY IF EXISTS "Company relationships: RBAC delete own tenant only" ON public.company_relationships;
DROP POLICY IF EXISTS "company_relationships_rbac_delete" ON public.company_relationships;

CREATE POLICY "company_relationships_rbac_delete"
  ON public.company_relationships FOR DELETE
  USING (
    public.is_admin_master()
    OR (
      company_relationships.tenant_id IN (
        SELECT tm.tenant_id
        FROM public.tenant_memberships tm
        JOIN public.people p ON p.id = tm.person_id
        WHERE p.auth_user_id = auth.uid()
          AND tm.status = 'active'
      )
      AND (
        public.user_has_permission(
          auth.uid(), 'companies', 'delete', company_relationships.tenant_id
        )
        OR public.user_has_permission(
          auth.uid(), 'companies', 'update', company_relationships.tenant_id
        )
      )
    )
  );

COMMENT ON POLICY "company_relationships_rbac_delete" ON public.company_relationships IS
'DELETE de vinculo restrito ao tenant do proprio vinculo (tenant_memberships ativo) e exige companies.delete ou companies.update naquele tenant. Policies sao combinadas por OR no Postgres: a policy ALL pre-existente "Company relationships manageable by tenant admins" continua cobrindo INSERT/UPDATE/DELETE por membership_role -- esta policy NAO reduz esse alcance. O endurecimento (separar a ALL em INSERT/UPDATE/SELECT) fica para migration futura de hardening de RLS.';


-- -----------------------------------------------------------------------------
-- 4. ROLLBACK (nao executar automaticamente)
-- -----------------------------------------------------------------------------
-- Para reverter, executar manualmente:
--
--   DROP POLICY IF EXISTS "companies_rbac_update" ON public.companies;
--   CREATE POLICY "canon_rbac_u_14651675" ON public.companies FOR UPDATE
--     USING (public.is_admin_master() OR public.can_manage_role_assignment(tenant_id))
--     WITH CHECK (public.is_admin_master() OR public.can_manage_role_assignment(tenant_id));
--
--   DROP POLICY IF EXISTS "companies_rbac_delete" ON public.companies;
--   DROP POLICY IF EXISTS "company_relationships_rbac_delete" ON public.company_relationships;
--
-- ATENCAO: reverter a UPDATE reintroduz o bloqueio do CRUD de Empresas
-- (HTTP 406/PGRST116) para as 11 empresas sem vinculo compativel.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 5. VERIFICACAO POS-APLICACAO (somente leitura; executar manualmente)
-- -----------------------------------------------------------------------------
--   select polname, polcmd,
--          pg_get_expr(polqual, polrelid)     as using_expr,
--          pg_get_expr(polwithcheck, polrelid) as check_expr
--   from pg_policy
--   where polrelid = 'public.companies'::regclass
--   order by polcmd, polname;
--
--   -- Simulacao de UPDATE como admin de tenant (nao executar em producao):
--   -- set local role authenticated;
--   -- set local request.jwt.claims = '{"sub":"<uuid-do-usuario>","role":"authenticated"}';
--   -- update public.companies set name = name
--   --  where id = '79c2a556-772e-4291-b727-8102c4dae127' returning id;
-- =============================================================================
