-- =============================================================================
-- Vaga: Auxiliar de Laminação — Poá/SP
--
-- STATUS: RASCUNHO (draft). NÃO PUBLICAR sem completar os dados faltantes.
--
-- Origem: anúncio fornecido pelo proprietário em 19/11/2026.
-- Dados confirmados no anúncio:
--   cargo, cidade/UF, salário de R$ 2.100,00, segunda a sexta,
--   07h às 17h, benefícios, e-mail e telefone de contato.
--
-- Dados NÃO informados (permanecem NULL de propósito):
--   empresa contratante, tipo de contrato, requisitos, atribuições,
--   quantidade de vagas, prazo de candidatura.
--
-- PENDÊNCIAS ANTES DE PUBLICAR:
--   1. Confirmar jornada, intervalos e carga horária com o contratante.
--   2. Obter requisitos e atribuições reais.
--   3. Definir tipo de contrato e prazo de candidatura.
--   4. Definir se o empregador será confidencial.
--
-- Este arquivo NÃO foi executado no Supabase remoto. Execução exige
-- autorização explícita e revisão prévia.
-- =============================================================================

BEGIN;

WITH tenant AS (
  SELECT id
  FROM public.tenants
  WHERE slug = 'js-empregos'
  ORDER BY created_at ASC
  LIMIT 1
)
INSERT INTO public.jobs (
  tenant_id,
  title,
  slug,
  description,
  responsibilities,
  requirements,
  benefits,
  salary_min,
  salary_max,
  salary_type,
  contract_type,
  seniority,
  work_hours,
  work_mode,
  city,
  state,
  location_detail,
  status,
  metadata
)
SELECT
  tenant.id,
  'Auxiliar de Laminação',
  'auxiliar-de-laminacao-poa',
  'Oportunidade para Auxiliar de Laminação em Poá/SP. '
    || 'Condições anunciadas: salário de R$ 2.100,00, de segunda a sexta, '
    || 'das 07h às 17h, com vale-transporte, cesta básica e refeição no local. '
    || 'Requisitos, atribuições e tipo de contrato serão informados pela '
    || 'equipe da J&S Empregos durante o processo seletivo.',
  NULL,
  NULL,
  'Vale-transporte, Cesta básica, Refeição no local',
  2100.00,
  NULL,
  'monthly',
  NULL,
  NULL,
  '07h às 17h',
  NULL,
  'Poá',
  'SP',
  NULL,
  'draft',
  jsonb_build_object(
    'area', 'Indústria',
    'workload', '07h às 17h',
    'workSchedule', 'Segunda a sexta, das 07h às 17h',
    'origem', 'anuncio_fornecido',
    'anuncio_data', '2026-11-19',
    'contato_email', 'selecao@jsempregos.com.br',
    'contato_telefone', '11968380592',
    'validacao_pendente', jsonb_build_array(
      'jornada_intervalos',
      'requisitos',
      'atribuicoes',
      'tipo_contrato',
      'prazo_candidatura'
    )
  )
FROM tenant
WHERE NOT EXISTS (
  SELECT 1
  FROM public.jobs existing
  WHERE existing.slug = 'auxiliar-de-laminacao-poa'
     OR existing.slug LIKE 'auxiliar-de-laminacao%'
     OR existing.title ILIKE 'auxiliar de lamina%'
);

COMMIT;

-- ATENÇÃO — CONFLITO IDENTIFICADO EM 19/11/2026
-- O banco publicado já possui uma vaga "Auxiliar de Laminação" com slug
-- `auxiliar-de-laminacao-poa-2026-11` (sitemap-vagas.xml do build).
-- A guarda acima impede duplicidade: se esse registro existir, este INSERT
-- não cria nada. Antes de rodar, revise o registro existente e decida entre
-- editar o existente ou criar uma oportunidade realmente nova.

-- Conferência (executar somente leitura):
-- SELECT id, slug, status, title, city, state, salary_min, work_hours, metadata
-- FROM public.jobs
-- WHERE slug = 'auxiliar-de-laminacao-poa';
