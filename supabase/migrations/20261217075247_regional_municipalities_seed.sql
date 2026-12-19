-- =============================================================================
-- PROPOSTA (NÃO APLICADA) — 20261214000003_regional_municipalities_seed.sql
-- =============================================================================
-- Objetivo: popular o catálogo regional com os 20 municípios de atendimento
-- da J&S Empregos LTDA (tenant slug 'js-empregos'), todos SP, publicados.
-- Poá é a sede (is_headquarters); os demais são cobertura regional — NÃO
-- são filiais, e nenhum endereço/coordenada/IBGE é inventado para eles.
--
-- ORDEM OBRIGATÓRIA: depois do Lote A (20261212000002_service_areas) e do
-- catálogo (20261214000002_regional_municipalities). Guardas abortam fora
-- de ordem. Este seed NÃO cria nenhum vínculo serviço × município —
-- associações vivem em public.service_areas e só são publicadas pelo CMS
-- com confirmação editorial real (sem produto cartesiano 20×20).
--
-- Idempotência: INSERT ... ON CONFLICT DO NOTHING sobre os índices únicos
-- do catálogo (tenant+cidade/UF normalizada, tenant+UF+slug, uma sede por
-- tenant). Reexecução não duplica nem sobrescreve estado editorial
-- existente (ex.: município arquivado pelo CMS permanece arquivado).
-- Procedência editorial em `editorial_source`; autoria de publicação fica
-- nula porque o seed roda em backend privilegiado, não como pessoa do CMS.
-- =============================================================================

BEGIN;

DO $$
DECLARE
  v_tenants integer;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema = 'public'
                   AND table_name = 'regional_municipalities') THEN
    RAISE EXCEPTION 'seed regional: public.regional_municipalities ausente — aplique antes 20261214000002_regional_municipalities';
  END IF;
  SELECT count(*) INTO v_tenants FROM public.tenants WHERE slug = 'js-empregos';
  IF v_tenants <> 1 THEN
    RAISE EXCEPTION 'seed regional: esperado exatamente 1 tenant com slug js-empregos, encontrados %', v_tenants;
  END IF;
END $$;

INSERT INTO public.regional_municipalities (
  tenant_id, city, uf, slug, is_headquarters, display_order,
  editorial_source, status, published_at
)
SELECT
  t.id,
  v.city,
  'SP',
  v.slug,
  v.is_headquarters,
  v.display_order,
  'seed:regional-coverage-2026-12-14 — base de cobertura regional fornecida'
    || ' pelo proprietário; disponibilidade de serviços por município é'
    || ' vínculo próprio em service_areas (publicação editorial no CMS).',
  'published',
  now()
FROM public.tenants t
JOIN (VALUES
  -- Sede confirmada (ordem de exibição 0)
  ('Poá',                      'poa',                    0,  true),
  -- Alto Tietê e entorno
  ('Suzano',                   'suzano',                 1,  false),
  ('Ferraz de Vasconcelos',    'ferraz-de-vasconcelos',  2,  false),
  ('Itaquaquecetuba',          'itaquaquecetuba',        3,  false),
  ('Mogi das Cruzes',          'mogi-das-cruzes',        4,  false),
  ('Arujá',                    'aruja',                  5,  false),
  ('Santa Isabel',             'santa-isabel',           6,  false),
  ('Guararema',                'guararema',              7,  false),
  ('Biritiba Mirim',           'biritiba-mirim',         8,  false),
  ('Salesópolis',              'salesopolis',            9,  false),
  -- Grande São Paulo e ABC
  ('São Paulo',                'sao-paulo',              10, false),
  ('Guarulhos',                'guarulhos',              11, false),
  ('Mauá',                     'maua',                   12, false),
  ('Ribeirão Pires',           'ribeirao-pires',         13, false),
  ('Rio Grande da Serra',      'rio-grande-da-serra',    14, false),
  ('Santo André',              'santo-andre',            15, false),
  ('São Bernardo do Campo',    'sao-bernardo-do-campo',  16, false),
  ('São Caetano do Sul',       'sao-caetano-do-sul',     17, false),
  ('Diadema',                  'diadema',                18, false),
  ('Mairiporã',                'mairipora',              19, false)
) AS v(city, slug, display_order, is_headquarters) ON true
WHERE t.slug = 'js-empregos'
ON CONFLICT DO NOTHING;

COMMIT;

-- =============================================================================
-- PÓS-SEED (manual, somente leitura)
-- =============================================================================
-- SELECT count(*) FROM public.regional_municipalities;                 -- esperado: 20
-- SELECT count(*) FROM public.public_regional_municipalities_v1;       -- esperado: 20
-- SELECT city FROM public.regional_municipalities
--  WHERE is_headquarters;                                              -- esperado: Poá
-- SELECT count(*) FROM public.service_areas;                           -- esperado: inalterado (0 vínculos criados)
-- SELECT count(*) FROM public.public_regional_coverage_v1;             -- esperado: 0 até o CMS publicar vínculos
--
-- ROLLBACK (somente linhas do seed, ainda publicadas):
-- BEGIN;
-- DELETE FROM public.regional_municipalities
--  WHERE editorial_source LIKE 'seed:regional-coverage-2026-12-14%'
--    AND status = 'published';
-- COMMIT;
-- =============================================================================
