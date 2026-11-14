-- =============================================================================
-- 20261113040000 -- CANDIDATE_PORTAL_MODULES: PERMISSION_KEYS INEXISTENTES
-- =============================================================================
-- Schema: public
-- Tabela: public.candidate_portal_modules
-- Estado: NAO APLICADA REMOTAMENTE. Correcao TRANSITORIA e autorizada.
-- =============================================================================
-- POR QUE ESTA MIGRATION EXISTE
--
-- O portal do candidato monta sidebar e bottom-nav a partir desta tabela
-- (src/repositories/navigation.repository.ts -> src/hooks/useNavigation.ts ->
-- src/types/navigation.ts::filterNavigation). O filtro de permissao e
-- igualdade EXATA:
--
--     const permSet = new Set(permissions.map((p) => p.name));
--     const passesPermission = (key) => (key ? permSet.has(key) : true);
--
-- Duas linhas ativas apontam para permissoes que NAO existem em
-- public.permissions. O efeito nao e erro: o link simplesmente desaparece da
-- navegacao para todo usuario, para sempre.
--
--   key        permission_key atual              existe?  efeito
--   ---------  --------------------------------  -------  -------------------------
--   favorites  candidate_favorite_jobs.manage    NAO      link nunca aparece
--   settings   account.manage                    NAO      link nunca aparece
--
-- As permissoes de destino existem e estao concedidas ao papel candidato
-- (confirmado em public.permissions):
--
--   jobs.read        (resource 'jobs',     action 'read')
--   account.update   (resource 'account',  action 'update')
--
-- O codigo da aplicacao JA usa exatamente esses codigos:
--   src/modules/candidato/permissions/index.ts
--     favoritas:      'jobs.read'
--     configuracoes:  'account.update'
-- Ou seja, esta migration apenas alinha o catalogo ao contrato que o codigo
-- ja segue. NENHUMA permissao nova e criada e NENHUMA permissao e concedida a
-- usuarios.
--
-- ESCOPO / TRANSITORIEDADE
-- O catalogo `candidate_portal_modules` esta sendo aposentado: a navegacao
-- definitiva da Celula Candidato passa a derivar do contrato canonico de rotas
-- (CandidatoRoutes / CellContract), com o banco fornecendo apenas ordem,
-- visibilidade e personalizacao -- nunca autorizacao. Esta migration existe
-- somente para destravar a navegacao enquanto o catalogo antigo ainda estiver
-- no fluxo ativo. NAO investir em novos registros nesta tabela.
-- =============================================================================

DO $$
DECLARE
  v_favorites int := 0;
  v_settings  int := 0;
  v_jobs_read boolean;
  v_account_update boolean;
BEGIN
  -- ---------------------------------------------------------------
  -- 1. Validacao previa: as permissoes de destino precisam existir.
  --    Se nao existirem, nada e alterado (a migration nao quebra).
  -- ---------------------------------------------------------------
  SELECT EXISTS (
    SELECT 1 FROM public.permissions
    WHERE resource = 'jobs' AND action = 'read'
  ) INTO v_jobs_read;

  SELECT EXISTS (
    SELECT 1 FROM public.permissions
    WHERE resource = 'account' AND action = 'update'
  ) INTO v_account_update;

  IF NOT v_jobs_read THEN
    RAISE WARNING '[candidato-nav] abortando: permissao jobs.read inexistente em public.permissions. Nenhuma linha alterada.';
    RETURN;
  END IF;

  IF NOT v_account_update THEN
    RAISE WARNING '[candidato-nav] abortando: permissao account.update inexistente em public.permissions. Nenhuma linha alterada.';
    RETURN;
  END IF;

  -- ---------------------------------------------------------------
  -- 2. favorites: candidate_favorite_jobs.manage -> jobs.read
  --    Condicionado ao valor antigo para nao sobrescrever uma
  --    correcao feita manualmente depois (idempotencia real).
  -- ---------------------------------------------------------------
  UPDATE public.candidate_portal_modules
     SET permission_key = 'jobs.read',
         updated_at = now()
   WHERE key = 'favorites'
     AND permission_key = 'candidate_favorite_jobs.manage';

  GET DIAGNOSTICS v_favorites = ROW_COUNT;

  -- ---------------------------------------------------------------
  -- 3. settings: account.manage -> account.update
  -- ---------------------------------------------------------------
  UPDATE public.candidate_portal_modules
     SET permission_key = 'account.update',
         updated_at = now()
   WHERE key = 'settings'
     AND permission_key = 'account.manage';

  GET DIAGNOSTICS v_settings = ROW_COUNT;

  -- ---------------------------------------------------------------
  -- 4. Relatorio. `is_active` nao e condicao do UPDATE: uma linha
  --    inativa com a chave errada tambem precisa ser corrigida, para
  --    nao reaparecer quebrada quando for reativada.
  -- ---------------------------------------------------------------
  RAISE NOTICE '[candidato-nav] favorites atualizadas: %', v_favorites;
  RAISE NOTICE '[candidato-nav] settings atualizadas: %', v_settings;
END;
$$;


-- -----------------------------------------------------------------------------
-- ROLLBACK (nao executar automaticamente)
-- -----------------------------------------------------------------------------
-- Reverter exige recriar exatamente os valores antigos:
--
--   UPDATE public.candidate_portal_modules
--      SET permission_key = 'candidate_favorite_jobs.manage', updated_at = now()
--    WHERE key = 'favorites' AND permission_key = 'jobs.read';
--
--   UPDATE public.candidate_portal_modules
--      SET permission_key = 'account.manage', updated_at = now()
--    WHERE key = 'settings' AND permission_key = 'account.update';
--
-- Reverter devolve a navegacao ao estado quebrado (links invisiveis).
-- -----------------------------------------------------------------------------

-- -----------------------------------------------------------------------------
-- VERIFICACAO POS-APLICACAO (somente leitura)
-- -----------------------------------------------------------------------------
--   select key, label, route, permission_key, is_active, sort_order
--     from public.candidate_portal_modules
--    order by sort_order;
--
--   -- Nenhuma linha ativa deve referenciar permissao inexistente:
--   select m.key, m.permission_key
--     from public.candidate_portal_modules m
--     left join public.permissions p
--       on p.code = m.permission_key
--    where m.is_active
--      and m.permission_key is not null
--      and p.id is null;
-- =============================================================================