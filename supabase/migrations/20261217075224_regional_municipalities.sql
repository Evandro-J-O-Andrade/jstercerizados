-- =============================================================================
-- PROPOSTA REVISADA (NÃO APLICADA) — 20261214000002_regional_municipalities.sql
-- =============================================================================
-- Objetivo: catálogo mestre de municípios de atendimento (tenant js-empregos),
-- para a página Sobre listar cidades independentemente de vínculos com
-- serviços. Os vínculos serviço × município continuam em public.service_areas
-- (Lote A, 20261212000002) — nenhum par é criado por este arquivo.
--
-- DEPENDÊNCIA/ORDEM: aplicar SOMENTE depois do Lote A
-- (public.service_areas). Guardas abaixo abortam se a dependência faltar.
-- Sede (Poá) é um flag editorial (is_headquarters); nenhum endereço,
-- coordenada ou filial é inferido para os demais municípios.
--
-- Contratos públicos (views, tenant público js-empregos, sem tenant_id):
--   * public_regional_municipalities_v1 — municípios publicados do catálogo.
--   * public_regional_coverage_v1       — vínculos publicados service_areas
--     (service publicado + description) resolvidos para o catálogo quando
--     houver correspondência; municipality_id pode vir nulo em vínculo
--     legado sem FK (a cidade continua legível por city/uf).
-- Escrita no catálogo: nenhum grant/policy de escrita para authenticated
-- neste lote (deny-by-default). Seed e gestão editorial entram por backend
-- privilegiado; um lote CMS futuro adiciona policies/permissões próprias.
-- =============================================================================

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema = 'public' AND table_name = 'service_areas') THEN
    RAISE EXCEPTION 'regional_municipalities: dependência ausente — aplique antes o Lote A (20261212000002_service_areas)';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema = 'public' AND table_name = 'tenants') THEN
    RAISE EXCEPTION 'regional_municipalities: public.tenants ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.routines
                 WHERE routine_schema = 'public' AND routine_name = 'update_updated_at') THEN
    RAISE EXCEPTION 'regional_municipalities: public.update_updated_at() ausente — abortando';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.regional_municipalities (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,

  -- Município atendido (catálogo editorial; sem IBGE/coordenadas inventados)
  city                  text NOT NULL CHECK (btrim(city) <> ''),
  uf                    text NOT NULL CHECK (uf ~ '^[A-Z]{2}$'),
  slug                  text NOT NULL CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  is_headquarters       boolean NOT NULL DEFAULT false,
  display_order         integer NOT NULL DEFAULT 0,
  editorial_source      text,

  -- Publicação explícita do item de catálogo
  status                text NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'published', 'archived')),
  published_at          timestamptz,
  published_by_person_id uuid REFERENCES public.people(id),

  created_by_person_id  uuid REFERENCES public.people(id),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT ck_regional_municipalities_published_at
    CHECK (status <> 'published' OR published_at IS NOT NULL)
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_regional_municipalities_tenant_city_uf
  ON public.regional_municipalities (tenant_id, lower(btrim(city)), uf);

CREATE UNIQUE INDEX IF NOT EXISTS uq_regional_municipalities_tenant_uf_slug
  ON public.regional_municipalities (tenant_id, uf, slug);

-- No máximo uma sede por tenant.
CREATE UNIQUE INDEX IF NOT EXISTS uq_regional_municipalities_one_hq_per_tenant
  ON public.regional_municipalities (tenant_id)
  WHERE is_headquarters;

CREATE INDEX IF NOT EXISTS idx_regional_municipalities_tenant_status
  ON public.regional_municipalities (tenant_id, status)
  WHERE status = 'published';

DROP TRIGGER IF EXISTS update_regional_municipalities_updated_at ON public.regional_municipalities;
CREATE TRIGGER update_regional_municipalities_updated_at
  BEFORE UPDATE ON public.regional_municipalities
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.regional_municipalities ENABLE ROW LEVEL SECURITY;

-- Leitura autenticada somente dentro do próprio tenant. Anon lê pela view
-- pública restrita ao slug js-empregos (nunca pela tabela).
DROP POLICY IF EXISTS regional_municipalities_member_read ON public.regional_municipalities;
CREATE POLICY regional_municipalities_member_read
  ON public.regional_municipalities
  FOR SELECT TO authenticated
  USING (public.is_tenant_member(tenant_id));

REVOKE ALL ON public.regional_municipalities FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.regional_municipalities TO authenticated;

-- Vínculo opcional service_areas -> catálogo (city/uf denormalizados do
-- Lote A permanecem a fonte do pipeline SEO; a FK só amarra a seleção).
ALTER TABLE public.service_areas
  ADD COLUMN IF NOT EXISTS municipality_id uuid
  REFERENCES public.regional_municipalities(id) ON DELETE RESTRICT;

CREATE INDEX IF NOT EXISTS idx_service_areas_municipality_id
  ON public.service_areas (municipality_id)
  WHERE municipality_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.service_areas_guard_municipality()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_mun record;
BEGIN
  IF NEW.municipality_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT tenant_id, city, uf INTO v_mun
  FROM public.regional_municipalities
  WHERE id = NEW.municipality_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'service_areas: municipality_id % inexistente', NEW.municipality_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF v_mun.tenant_id <> NEW.tenant_id THEN
    RAISE EXCEPTION 'service_areas: município % pertence a outro tenant', NEW.municipality_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;
  IF lower(btrim(v_mun.city)) <> lower(btrim(NEW.city)) OR v_mun.uf <> NEW.uf THEN
    RAISE EXCEPTION 'service_areas: city/uf divergem do município do catálogo'
      USING ERRCODE = 'check_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_service_areas_municipality_guard ON public.service_areas;
CREATE TRIGGER trg_service_areas_municipality_guard
  BEFORE INSERT OR UPDATE OF municipality_id, city, uf, tenant_id ON public.service_areas
  FOR EACH ROW EXECUTE FUNCTION public.service_areas_guard_municipality();

REVOKE ALL ON FUNCTION public.service_areas_guard_municipality() FROM PUBLIC, anon, authenticated;

-- Catálogo público: somente o tenant do site, somente publicados.
DROP VIEW IF EXISTS public.public_regional_municipalities_v1;
CREATE VIEW public.public_regional_municipalities_v1 AS
SELECT
  m.id              AS municipality_id,
  m.city,
  m.uf,
  m.slug,
  m.is_headquarters,
  m.display_order
FROM public.regional_municipalities m
JOIN public.tenants t ON t.id = m.tenant_id
WHERE t.slug = 'js-empregos'
  AND t.status = 'active'
  AND m.status = 'published'
  AND m.published_at <= now();

COMMENT ON VIEW public.public_regional_municipalities_v1 IS
  'Public read-only catalog of published regional municipalities for the '
  'public site tenant (slug = js-empregos). tenant_id is intentionally '
  'not exposed. Listing a municipality here does NOT promise any specific '
  'service availability; service links live in service_areas.';

ALTER VIEW public.public_regional_municipalities_v1 SET (security_invoker = false, security_barrier = true);
REVOKE ALL ON public.public_regional_municipalities_v1 FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_regional_municipalities_v1 TO anon, authenticated;

-- Cobertura publicada consultável (filtro município/serviço da página Sobre):
-- service_areas published com description + serviço published do tenant público.
DROP VIEW IF EXISTS public.public_regional_coverage_v1;
CREATE VIEW public.public_regional_coverage_v1 AS
SELECT
  a.id AS area_id,
  coalesce(m.id, mc.id) AS municipality_id,
  a.city,
  a.uf,
  coalesce(m.slug, mc.slug) AS slug,
  coalesce(m.is_headquarters, mc.is_headquarters, false) AS is_headquarters,
  a.service_id,
  s.name AS service_name,
  s.slug AS service_slug,
  a.headline,
  a.description,
  a.seo_title,
  a.seo_description,
  a.published_at
FROM public.service_areas a
JOIN public.services s
  ON s.id = a.service_id
 AND s.tenant_id = a.tenant_id
 AND s.status = 'published'
 AND s.published_at <= now()
 AND btrim(s.slug) <> ''
JOIN public.tenants t
  ON t.id = a.tenant_id
 AND t.slug = 'js-empregos'
 AND t.status = 'active'
LEFT JOIN public.regional_municipalities m
  ON m.id = a.municipality_id
 AND m.tenant_id = a.tenant_id
 AND lower(btrim(m.city)) = lower(btrim(a.city))
 AND m.uf = a.uf
LEFT JOIN public.regional_municipalities mc
  ON mc.tenant_id = a.tenant_id
 AND lower(btrim(mc.city)) = lower(btrim(a.city))
 AND mc.uf = a.uf
WHERE a.status = 'published'
  AND a.published_at <= now()
  AND a.description IS NOT NULL
  AND btrim(a.description) <> ''
  -- A linked municipality must still match the tenant and city and be public.
  -- A legacy record without a catalog match remains visible (null slug).
  -- A legacy record with an explicitly archived/draft/future catalog item
  -- is not public coverage.
  AND (
    (a.municipality_id IS NOT NULL AND m.id IS NOT NULL
      AND m.status = 'published' AND m.published_at <= now())
    OR
    (a.municipality_id IS NULL AND (mc.id IS NULL
      OR (mc.status = 'published' AND mc.published_at <= now())))
  );

COMMENT ON VIEW public.public_regional_coverage_v1 IS
  'Public read-only published regional coverage for the public tenant: '
  'service_areas (published, with description) joined to published services '
  'and resolved to the municipality catalog when present. No tenant_id.';

ALTER VIEW public.public_regional_coverage_v1 SET (security_invoker = false, security_barrier = true);
REVOKE ALL ON public.public_regional_coverage_v1 FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.public_regional_coverage_v1 TO anon, authenticated;

COMMIT;

-- =============================================================================
-- PÓS-MIGRAÇÃO (manual, somente leitura)
-- =============================================================================
-- SELECT count(*) FROM public.regional_municipalities;                  -- esperado: 0 antes do seed
-- SELECT count(*) FROM public.public_regional_municipalities_v1;       -- esperado: 0 antes do seed
-- SELECT column_name FROM information_schema.columns WHERE table_schema='public' AND table_name='service_areas' AND column_name='municipality_id'; -- esperado: municipality_id
-- Prova RLS +/-: anon lê a view (0 linhas pré-seed); authenticated sem
-- membership não lê a tabela; outro tenant não escreve vínculo cruzado.
--
-- ROLLBACK:
-- BEGIN;
-- DROP VIEW IF EXISTS public.public_regional_coverage_v1;
-- DROP VIEW IF EXISTS public.public_regional_municipalities_v1;
-- DROP TRIGGER IF EXISTS trg_service_areas_municipality_guard ON public.service_areas;
-- DROP FUNCTION IF EXISTS public.service_areas_guard_municipality();
-- ALTER TABLE public.service_areas DROP COLUMN IF EXISTS municipality_id;
-- DROP TABLE IF EXISTS public.regional_municipalities;
-- COMMIT;
-- =============================================================================
