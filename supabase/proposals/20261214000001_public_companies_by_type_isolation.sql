-- =============================================================================
-- PROPOSTA (NÃO APLICADA) — 20261214000001_public_companies_by_type_isolation.sql
-- =============================================================================
-- Objetivo: adicionar isolamento explícito do tenant público (js-empregos) à
-- view public_companies_by_type, espelhando o padrão de public_services_v1.
--
-- PROBLEMA IDENTIFICADO: a view atual (Bloco 8) filtra por
--   c.status = 'active' AND cr.status = 'active' AND is_test <> true
-- mas NÃO restringe ao tenant do site público. Em multi-tenant, empresas
-- active de OUTROS tenants com relacionamento active vazariam para a view
-- pública anônima.
--
-- CORREÇÃO: adicionar WHERE c.tenant_id = (SELECT id FROM tenants WHERE slug = 'js-empregos' LIMIT 1)
-- e propagar para as subconsultas de media_assets (já usam ma.tenant_id = c.tenant_id).
--
-- IMPACTO: zero para o tenant atual (js-empregos); impede vazamento futuro.
-- Não altera contratos de colunas, grants, security_invoker=false permanece.
-- =============================================================================

BEGIN;

-- Validação pré-voo
DO $$
BEGIN
  IF to_regclass('public.public_companies_by_type') IS NULL THEN
    RAISE EXCEPTION 'public_companies_by_type ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE slug = 'js-empregos') THEN
    RAISE EXCEPTION 'tenant js-empregos ausente — abortando';
  END IF;
END $$;

-- Recriar view com filtro explícito do tenant público
DROP VIEW IF EXISTS public.public_companies_by_type;

CREATE VIEW public.public_companies_by_type AS
SELECT
  c.id              AS company_id,
  c.name            AS company_name,
  c.legal_name      AS legal_name,
  c.trading_name    AS trading_name,

  -- LOGO: media_assets (primary logo) -> companies.logo_url
  COALESCE(
    (
      SELECT ma.file_url
      FROM public.media_assets ma
      WHERE ma.tenant_id = c.tenant_id
        AND ma.entity_type = 'company'
        AND ma.entity_id = c.id
        AND (ma.is_primary = true OR ma.alt_text ILIKE '%logo%')
      ORDER BY ma.is_primary DESC, ma.sort_order ASC, ma.created_at ASC
      LIMIT 1
    ),
    c.logo_url
  ) AS logo_url,

  -- HERO IMAGE: media_assets (non-primary or hero tagged) ->
  --              company_relationships.metadata->>'hero_image_url'
  COALESCE(
    (
      SELECT ma.file_url
      FROM public.media_assets ma
      WHERE ma.tenant_id = c.tenant_id
        AND ma.entity_type = 'company'
        AND ma.entity_id = c.id
        AND (ma.alt_text ILIKE '%hero%' OR ma.title ILIKE '%hero%')
      ORDER BY ma.sort_order ASC, ma.created_at ASC
      LIMIT 1
    ),
    cr.metadata->>'hero_image_url',
    NULL
  ) AS image_url,

  -- DESCRIPTION: company_relationships.metadata->>'description' ->
  --              companies.description
  COALESCE(
    cr.metadata->>'description',
    c.description
  ) AS description,

  c.website         AS website,
  c.industry        AS industry,
  c.size            AS company_size,
  c.status          AS company_status,

  cr.id             AS relationship_id,
  cr.status         AS relationship_status,
  crt.code          AS relationship_type,
  crt.name          AS relationship_type_name,
  cr.metadata       AS relationship_metadata,
  cr.started_at     AS relationship_started_at,

  -- SOCIALS: jsonb agregado de company_social_links
  COALESCE(
    (
      SELECT jsonb_object_agg(
        lower(csl.platform),
        csl.url
      )
      FROM public.company_social_links csl
      WHERE csl.tenant_id = cr.tenant_id
        AND csl.company_id = c.id
        AND csl.is_active = true
    ),
    '{}'::jsonb
  ) AS socials

FROM public.companies c
INNER JOIN public.company_relationships cr
  ON cr.company_id = c.id
INNER JOIN public.company_relationship_types crt
  ON crt.code = cr.relationship_type
WHERE c.status = 'active'
  AND cr.status = 'active'
  AND coalesce(c.metadata->>'is_test', 'false') <> 'true'
  AND c.tenant_id = (
    SELECT id FROM public.tenants WHERE slug = 'js-empregos' LIMIT 1
  );

COMMENT ON VIEW public.public_companies_by_type IS
  'Public read-only view exposing active companies of the public tenant '
  '(slug = js-empregos) by commercial relationship type. Contract: '
  'company_id, company_name, legal_name, trading_name, '
  'logo_url (media_assets -> companies.logo_url), image_url '
  '(media_assets -> company_relationships.metadata.hero_image_url), '
  'description (company_relationships.metadata.description -> '
  'companies.description), website, industry, company_size, company_status, '
  'relationship_id, relationship_status, relationship_type, '
  'relationship_type_name, relationship_metadata, relationship_started_at, '
  'socials (jsonb aggregated from company_social_links). '
  'Test companies (metadata.is_test=true) are excluded. '
  'Tenant isolation enforced by explicit slug filter.';

ALTER VIEW public.public_companies_by_type SET (security_invoker = false);
GRANT SELECT ON public.public_companies_by_type TO anon, authenticated;

COMMIT;

-- =============================================================================
-- PÓS-MIGRAÇÃO (somente leitura)
-- =============================================================================
-- SELECT count(*) FROM public.public_companies_by_type;  -- esperado: mesmo count de hoje para js-empregos
-- SELECT company_id, company_name, logo_url, image_url FROM public.public_companies_by_type; -- conferir dados
-- Tentar inserir empresa active em outro tenant e confirmar que NÃO aparece na view.
--
-- ROLLBACK:
-- BEGIN;
-- DROP VIEW IF EXISTS public.public_companies_by_type;
-- -- Recriar versão anterior (Bloco 8) sem o filtro de tenant
-- -- (código omitido; manter backup da view anterior antes de aplicar)
-- COMMIT;
-- =============================================================================
