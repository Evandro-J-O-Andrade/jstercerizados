-- =============================================================================
-- 20261113020000 -- COMPANY STATUS: ADD ARCHIVED TO CHECK CONSTRAINTS (CORRIGIDA)
-- =============================================================================
-- Schema: public
-- Order: after 20261113010000_companies_update_delete_policies.sql
-- Dependencies: 20260816000300_companies, 20261113010000_companies_update_delete_policies
-- Estado: NAO APLICADA REMOTAMENTE. Preparada para revisao e homologacao.
-- GATE: Exige gate de homologacao antes de aplicacao remota.
-- =============================================================================
-- CORRECOES EM RELACAO A VERSAO ANTERIOR (auditoria 2026-11-13):
--
-- 1. A versao anterior usava DO  com RAISE EXCEPTION quando nao encontrava a
--    CHECK constraint. No remoto, public.companies NAO possui CHECK constraint
--    em status (apenas companies_cnpj_format_check). O RAISE EXCEPTION causaria
--    falha da migration. Corrigido: usar CREATE CONSTRAINT IF NOT EXISTS pattern
--    com abordagem de drop existente + add novo, sem falhar quando inexistente.
--
-- 2. public.company_relationships tambem NAO possui CHECK constraint em status
--    (apenas pkey + FK). A versao anterior falharia da mesma forma. Corrigido.
--
-- 3. Ambas as tabelas sao alteradas de forma idempotente: se a constraint
--    companies_status_check / company_relationships_status_check ja existir,
--    nao há erro (DROP IF EXISTS + ADD CONSTRAINT com nome estavel).
--
-- 4. Validacao de dados: como nao ha constraint anterior, nao ha valores
--    invalidos existentes. A validacao de dados continua sendo feita para
--    garantir que nao haja valores fora do conjunto em caso de reexecucao.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. PUBLIC.COMPANIES — ampliar CHECK constraint de status para incluir "archived"
-- -----------------------------------------------------------------------------
-- Valores atuais (migration 20260816000300_companies.sql linha 71):
--   check (status in ('active','inactive','suspended','pending'))
-- Novo conjunto: active, inactive, suspended, pending, archived
-- NOTA: No remoto, esta constraint NAO existe (confirmado via pg_constraint).
--       Criamos do zero com nome estavel.
-- -----------------------------------------------------------------------------

-- Remover constraint existente (se houver) para evitar duplicidade
ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS companies_status_check;

-- Validar que nao existem valores fora do novo conjunto antes de recriar
DO 
DECLARE
  v_bad_count int;
BEGIN
  EXECUTE format(
    'SELECT count(*) FROM public.companies WHERE status NOT IN (%L,%L,%L,%L,%L)',
    'active','inactive','suspended','pending','archived'
  ) INTO v_bad_count;

  IF v_bad_count > 0 THEN
    RAISE EXCEPTION 'Existem % linhas em public.companies com status fora do conjunto permitido (active,inactive,suspended,pending,archived). Corrija antes de prosseguir.', v_bad_count;
  END IF;
END ;

-- Criar constraint com nome estvel e previsvel
ALTER TABLE public.companies
  ADD CONSTRAINT companies_status_check
  CHECK (status IN ('active','inactive','suspended','pending','archived'));

COMMENT ON CONSTRAINT companies_status_check ON public.companies IS
'Status da empresa: active (operando), inactive (inativo), suspended (suspenso), pending (pendente), archived (arquivado logicamente — soft delete preferido pelo produto). Nome estável para manutenção.';

-- -----------------------------------------------------------------------------
-- 2. PUBLIC.COMPANY_RELATIONSHIPS — ampliar CHECK constraint de status
-- -----------------------------------------------------------------------------
-- Valores atuais (migration 20260816000300_companies.sql linha 112):
--   check (status in ('active','inactive','pending','suspended'))
-- Novo conjunto: active, inactive, pending, suspended, archived
-- NOTA: No remoto, esta constraint NAO existe (confirmado via pg_constraint).
--       Criamos do zero com nome estavel.
-- -----------------------------------------------------------------------------

ALTER TABLE public.company_relationships DROP CONSTRAINT IF EXISTS company_relationships_status_check;

DO 
DECLARE
  v_bad_count int;
BEGIN
  EXECUTE format(
    'SELECT count(*) FROM public.company_relationships WHERE status NOT IN (%L,%L,%L,%L,%L)',
    'active','inactive','pending','suspended','archived'
  ) INTO v_bad_count;

  IF v_bad_count > 0 THEN
    RAISE EXCEPTION 'Existem % linhas em public.company_relationships com status fora do conjunto permitido (active,inactive,pending,suspended,archived). Corrija antes de prosseguir.', v_bad_count;
  END IF;
END ;

ALTER TABLE public.company_relationships
  ADD CONSTRAINT company_relationships_status_check
  CHECK (status IN ('active','inactive','pending','suspended','archived'));

COMMENT ON CONSTRAINT company_relationships_status_check ON public.company_relationships IS
'Status do relacionamento empresa-tenant: active, inactive, pending, suspended, archived (arquivado logicamente). Nome estável para manutenção.';

-- =============================================================================
-- FIM DA MIGRATION
-- =============================================================================