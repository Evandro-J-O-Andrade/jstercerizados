-- =============================================================================
-- PROPOSTA (NÃO APLICADA) — 20261213000002_media_assets_realtime.sql  [v3 fechamento 14/12/2026]
-- =============================================================================
-- Objetivo: eventos de invalidação do CMS para public.media_assets, sem
-- confiar payload e sem prometer isolamento que o Postgres Changes não dá.
--
-- CORREÇÃO TÉCNICA (docs oficiais do Supabase): REPLICA IDENTITY FULL NÃO
-- disponibiliza a linha antiga completa quando há RLS. Em DELETE, o payload
-- da linha antiga fica limitado à chave primária e o Realtime não consegue
-- aplicar a filtragem por tenant ao evento de exclusão da mesma forma que
-- aos eventos de leitura. Logo, FULL não resolve sozinho o isolamento de
-- DELETE entre tenants — e custa WAL/payload maior em todo UPDATE/DELETE.
-- Decisão desta revisão: FULL **sai** do escopo executável. A identity atual
-- da tabela não é alterada por este lote.
--
-- CONTRATO ESCOLHIDO — Postgres Changes como HINT de invalidação:
--   * INSERT/UPDATE: anon PODE receber hint somente das linhas cuja
--     leitura pública a RLS autoriza (contrato atual: mídia de SERVIÇO
--     PUBLICADO). Isso é conteúdo público, não quebra de isolamento.
--   * Linhas restritas ao tenant (empresas/vagas/privadas) são entregues
--     apenas a membros do próprio tenant; a outros tenants e a anon,
--     esses hints NÃO são entregues.
--   * DELETE: NÃO usar o payload (pode vir só com a PK, sem tenant
--     utilizável) e NÃO presumir entrega/filtragem por tenant. Deleção é
--     detectada por RECONCILIAÇÃO: refetch autorizado + diff com o cache.
--   * Cliente (contrato exato): assinatura com filtro tenant_id=eq.<próprio>
--     para tenants autenticados; anon assina SEM filtro (recebe só público).
--     Qualquer evento => invalida cache e refaz a consulta autorizada
--     (nunca renderiza dado do payload); reconexão => refetch completo;
--     TTL curto no cache como rede de segurança para eventos perdidos.
--   * ROOT/browse: admin_master sem membership no tenant não recebe eventos
--     desse tenant (RLS manda). Contextos privilegiados de governança são
--     server-side (service_role), nunca exposição nova ao browser.
--
-- ALTERNATIVA AVALIADA — Broadcast privado (Realtime Authorization):
--   Tópico por tenant (ex.: media:<tenant_id>) com policies de acesso por
--   tenant; payload mínimo {action, ids} publicado por componente confiável
--   server-side APÓS o commit (trigger + outbox/pg_net ou Edge), cobrindo
--   DELETE/publicação com isolamento real. Prós: payload mínimo, INSERT/
--   UPDATE/DELETE uniformes, autorização por tópico. Contras: exige o
--   publisher (infra nova) — fica como fase 2 separada, com desenho próprio.
--   storage.objects NÃO entra em nenhuma das duas fases por este lote.
--
-- PRÉ-VOO (somente leitura, projeto okxqfyoqbhcmflpurfrw):
--   SELECT 1 FROM pg_publication WHERE pubname='supabase_realtime';  -- esperado: 1
--   SELECT 1 FROM pg_publication_tables
--    WHERE pubname='supabase_realtime' AND tablename='media_assets'; -- esperado: 0
--   SELECT relrowsecurity FROM pg_class WHERE relname='media_assets'; -- esperado: true
--   SELECT count(*) FROM pg_publication_tables
--    WHERE pubname='supabase_realtime';  -- baseline: lote só adiciona media_assets
-- APLICAÇÃO: somente com autorização específica (lote próprio, separado dos
-- lotes A regional e B Admin Tenant). ROLLBACK no final.
-- =============================================================================

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    RAISE EXCEPTION 'media_realtime: publication supabase_realtime ausente — abortando';
  END IF;
  IF to_regclass('public.media_assets') IS NULL THEN
    RAISE EXCEPTION 'media_realtime: public.media_assets ausente — abortando';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.media_assets'::regclass) THEN
    RAISE EXCEPTION 'media_realtime: RLS desligada em media_assets — abortando';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'media_assets'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.media_assets;
  END IF;
END $$;

COMMIT;

-- =============================================================================
-- PÓS-MIGRAÇÃO (somente leitura + provas comportamentais, após aplicação)
-- =============================================================================
-- SELECT schemaname, tablename FROM pg_publication_tables
--  WHERE pubname = 'supabase_realtime' AND tablename = 'media_assets';  -- esperado: 1 linha
-- SELECT count(*) FROM pg_publication_tables
--  WHERE pubname = 'supabase_realtime';  -- esperado: baseline do pré-voo + 1
-- Provas obrigatórias (dois tenants de teste + anon; sem elas, não homologa):
--   a) INSERT/UPDATE de media_assets de SERVIÇO PUBLICADO: anon recebe
--      hint; membros de tenant A/B também (linha visível para todos);
--   b) INSERT/UPDATE de media_assets restrito ao tenant A (empresa/vaga):
--      membro de A recebe; hints dessa linha restrita não são entregues
--      a membro de B nem a anon;
--   c) DELETE de qualquer media_assets: comportamento observado
--      registrado — critério de aceite é reconciliação por refetch+diff,
--      nunca o payload; anon/B não aprendem conteúdo alheio;
--   d) reconexão: cliente refaz consulta completa e o estado converge;
--   e) payload nunca é renderizado (contrato do cliente).
--
-- ROLLBACK:
-- BEGIN;
-- ALTER PUBLICATION supabase_realtime DROP TABLE public.media_assets;
-- COMMIT;
-- (Este lote não altera REPLICA IDENTITY; nada a restaurar.)
-- =============================================================================
