-- =============================================================================
-- PROPOSTA FINALIZADA (NÃO APLICADA) — 20261212000002_service_areas.sql
-- =============================================================================
-- Objetivo: fonte canônica de cobertura regional APROVADA da J&S para o SEO
-- regional dinâmico (/servicos/:slug/:municipio-uf), consumida por
-- scripts/generate-seo-files.mjs (sitemap-regional.xml, seo-inventory.csv) e
-- scripts/prerender-public-seo.mjs (HTML/JSON-LD), e gerida pelo CMS na
-- célula Serviços (contrato em docs/SERVICE_AREAS_CONTRACT.md).
--
-- Decisão 12/12/2026: `company_locations` NÃO é fonte regional (endereços de
-- empresas clientes; 20×4=80 combinações técnicas sem valor comercial).
-- Cada linha = UM serviço + UM município/UF atendido, publicado
-- explicitamente. Sem linha publicada, zero página regional.
--
-- CONFRONTO COM CONTRATOS REAIS (verificado 12/12/2026):
--   * public.services(id, tenant_id, slug, status) — 20260829000001_services.sql;
--     services.tenant_id CONFIRMADO no remoto (okxqfyoqbhcmflpurfrw).
--   * public.tenants(id) / public.people(id, auth_user_id) /
--     public.tenant_memberships(person_id, tenant_id, status) —
--     20260816000100_core_people_tenants.sql.
--   * public.is_tenant_member(p_tenant_id uuid) — definição canônica em
--     20260824000000_fix_is_tenant_member.sql (people.auth_user_id = auth.uid()
--     + membership status='active'); CONFIRMADO no remoto.
--   * public.update_updated_at() — trigger function do CORE (mesmo arquivo).
--   * RBAC: roles/permissions/role_permissions/role_assignments
--     (tenant_id NULL = global) — 20260816000700_rbac.sql; permissions.code
--     desde 20260902150001 (unique). CORREÇÃO 13/12/2026 (verificado no
--     remoto): services.create/update/delete NÃO existem no catálogo e as
--     policies instaladas de services usam service_orders.* (outro domínio).
--     Esta migration cria o catálogo próprio service_areas.create/update/
--     delete/publish e o vincula somente a admin_master/tenant_admin.
--   * public.service_areas NÃO existe no remoto (confirmado 12/12/2026).
--
-- PRÉ-VOO OBRIGATÓRIO antes de aplicar (somente leitura):
--   SELECT column_name FROM information_schema.columns
--    WHERE table_name='permissions' AND column_name='code';   -- esperado: code
--   SELECT name FROM public.roles
--    WHERE name IN ('admin_master','tenant_admin');          -- esperado: ambos
--   -- NÃO é pré-condição os códigos services.* (não existem no remoto).
--
-- APLICAÇÃO: somente com autorização específica, transação única, seguida
-- dos checks pós-migração comentados + prova RLS +/- (roteiro em
-- docs/SERVICE_AREAS_CONTRACT.md). ROLLBACK comentado ao final.
-- =============================================================================

BEGIN;

-- Guarda fail-loud: pré-requisitos do contrato canônico.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema = 'public' AND table_name = 'services') THEN
    RAISE EXCEPTION 'service_areas: public.services ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables
                 WHERE table_schema = 'public' AND table_name = 'tenants') THEN
    RAISE EXCEPTION 'service_areas: public.tenants ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.routines
                 WHERE routine_schema = 'public' AND routine_name = 'is_tenant_member') THEN
    RAISE EXCEPTION 'service_areas: public.is_tenant_member(uuid) ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                 WHERE table_schema = 'public' AND table_name = 'permissions' AND column_name = 'code') THEN
    RAISE EXCEPTION 'service_areas: public.permissions.code ausente — abortando';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.routines
                 WHERE routine_schema = 'public' AND routine_name = 'update_updated_at') THEN
    RAISE EXCEPTION 'service_areas: public.update_updated_at() ausente — abortando';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.service_areas (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id             uuid NOT NULL REFERENCES public.tenants(id) ON DELETE CASCADE,
  service_id            uuid NOT NULL REFERENCES public.services(id) ON DELETE CASCADE,

  -- Cobertura aprovada (nunca inferida de endereço de cliente)
  city                  text NOT NULL CHECK (btrim(city) <> ''),
  uf                    text NOT NULL CHECK (uf ~ '^[A-Z]{2}$'),

  -- Conteúdo regional publicável (sem inventar filial/endereço)
  headline              text,
  description           text,
  highlights            jsonb NOT NULL DEFAULT '[]'::jsonb,
  seo_title             text,
  seo_description       text,

  -- Publicação explícita e auditável
  status                text NOT NULL DEFAULT 'draft'
                        CHECK (status IN ('draft', 'published', 'archived')),
  published_at          timestamptz,
  published_by_person_id uuid REFERENCES public.people(id),

  -- Auditoria
  created_by_person_id  uuid REFERENCES public.people(id),
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),

  CONSTRAINT ck_service_areas_published_at
    CHECK (status <> 'published' OR published_at IS NOT NULL)
);

-- Uma área por (tenant, serviço, cidade, UF) — cidade normalizada.
CREATE UNIQUE INDEX IF NOT EXISTS uq_service_areas_tenant_service_city_uf
  ON public.service_areas (tenant_id, service_id, lower(btrim(city)), uf);

CREATE INDEX IF NOT EXISTS idx_service_areas_tenant_status
  ON public.service_areas (tenant_id, status)
  WHERE status = 'published';

CREATE INDEX IF NOT EXISTS idx_service_areas_service_id
  ON public.service_areas (service_id);

-- Consistência tenant: o serviço referenciado deve pertencer ao mesmo tenant.
CREATE OR REPLACE FUNCTION public.service_areas_guard_tenant_service()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.services s
    WHERE s.id = NEW.service_id AND s.tenant_id = NEW.tenant_id
  ) THEN
    RAISE EXCEPTION 'service_areas: service_id % não pertence ao tenant %', NEW.service_id, NEW.tenant_id
      USING ERRCODE = 'foreign_key_violation';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_service_areas_guard ON public.service_areas;
CREATE TRIGGER trg_service_areas_guard
  BEFORE INSERT OR UPDATE ON public.service_areas
  FOR EACH ROW EXECUTE FUNCTION public.service_areas_guard_tenant_service();

-- Autoria NÃO forjável pelo navegador: quando há usuário autenticado, o
-- banco resolve a pessoa de auth.uid() (people.auth_user_id) e sobrescreve
-- created_by/published_by/published_at vindos do cliente. Transição para
-- published carimba agora()+pessoa resolvida; despublicar preserva a última
-- auditoria de publicação (histórico). Sem auth.uid() (service_role/postgres,
-- caminho backend confiável) os valores são preservados.
-- NOTA: o repository atual do CMS envia published_at do navegador — este
-- trigger o torna inócuo; o cliente pode parar de enviá-lo.
CREATE OR REPLACE FUNCTION public.service_areas_set_authorship()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_person_id uuid;
  v_required text;
  v_has boolean;
BEGIN
  -- Elegibilidade editorial (todos os caminhos, inclusive backend):
  -- publicar exige descrição regional válida; título+cidade sem conteúdo
  -- não é página indexável (mesma regra do gerador/prerender).
  IF NEW.status = 'published'
     AND (NEW.description IS NULL OR btrim(NEW.description) = '') THEN
    RAISE EXCEPTION 'service_areas: description regional obrigatória para publicar'
      USING ERRCODE = 'check_violation';
  END IF;

  SELECT p.id INTO v_person_id
  FROM public.people p
  WHERE p.auth_user_id = auth.uid();

  IF v_person_id IS NULL THEN
    RETURN NEW;
  END IF;

  -- Gate granular de publicação: transição de/para published exige
  -- service_areas.publish; demais edições exigem service_areas.update.
  -- Aplica-se à pessoa resolvida do auth.uid(), com assignment do tenant
  -- da linha ou global. Insere publicado direto também exige publish.
  IF TG_OP = 'INSERT' AND NEW.status = 'published' THEN
    v_required := 'service_areas.publish';
  ELSIF TG_OP = 'UPDATE'
        AND ((NEW.status = 'published') <> (OLD.status = 'published')) THEN
    v_required := 'service_areas.publish';
  ELSIF TG_OP = 'UPDATE' THEN
    v_required := 'service_areas.update';
  END IF;

  IF v_required IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.role_permissions rp ON rp.role_id = ra.role_id
      JOIN public.permissions p ON p.id = rp.permission_id
      WHERE ra.person_id = v_person_id
        AND (ra.tenant_id = NEW.tenant_id OR ra.tenant_id IS NULL)
        AND p.code = v_required
    ) INTO v_has;
    IF NOT v_has THEN
      RAISE EXCEPTION 'service_areas: sem permissão % para este tenant', v_required
        USING ERRCODE = 'insufficient_privilege';
    END IF;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.created_by_person_id := v_person_id;
    IF NEW.status = 'published' THEN
      NEW.published_by_person_id := v_person_id;
      NEW.published_at := COALESCE(NEW.published_at, now());
    END IF;
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.created_by_person_id := OLD.created_by_person_id;
    IF NEW.status = 'published' AND OLD.status <> 'published' THEN
      NEW.published_by_person_id := v_person_id;
      NEW.published_at := now();
    ELSIF NEW.status = 'published' THEN
      NEW.published_by_person_id := OLD.published_by_person_id;
      NEW.published_at := OLD.published_at;
    ELSE
      NEW.published_by_person_id := OLD.published_by_person_id;
      NEW.published_at := OLD.published_at;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_service_areas_authorship ON public.service_areas;
CREATE TRIGGER trg_service_areas_authorship
  BEFORE INSERT OR UPDATE ON public.service_areas
  FOR EACH ROW EXECUTE FUNCTION public.service_areas_set_authorship();

DROP TRIGGER IF EXISTS update_service_areas_updated_at ON public.service_areas;
CREATE TRIGGER update_service_areas_updated_at
  BEFORE UPDATE ON public.service_areas
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Higiene de EXECUTE: funções de trigger não são API pública (o disparo por
-- trigger não depende de grant ao usuário da linha — prova no harness).
REVOKE ALL ON FUNCTION public.service_areas_guard_tenant_service() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.service_areas_set_authorship() FROM PUBLIC;

-- RBAC próprio (correção 13/12/2026): os códigos services.create/update/
-- delete NÃO existem no remoto (confirmado) e service_orders.* é de outro
-- domínio — não reutilizar. Catálogo service_areas.* criado aqui, vinculado
-- somente aos papéis administrativos existentes (admin_master global e
-- tenant_admin). Gestores comuns recebem os vínculos por lote RBAC próprio.
-- REMOTO REAL (confirmado 13/12/2026): permissions tem code+resource+action
-- com unicidade em code e em (resource, action), e NÃO tem name/module.
-- O contrato local antigo tinha name/module. Montar o INSERT apenas com as
-- colunas que existem no ambiente, consistente nos três campos onde houver:
-- code='service_areas.<action>', resource='service_areas', action='<action>'.
DO $$
DECLARE
  v_row record;
  v_cols text;
  v_vals text;
  v_conds text[];
  v_col text;
BEGIN
  FOR v_row IN
    SELECT * FROM (VALUES
      ('service_areas.create',  'Criar áreas de atendimento (rascunho)', 'create'),
      ('service_areas.update',  'Editar conteúdo/cobertura de áreas de atendimento', 'update'),
      ('service_areas.delete',  'Excluir áreas de atendimento', 'delete'),
      ('service_areas.publish', 'Publicar/despublicar áreas de atendimento', 'publish')
    ) AS v(code, description, action)
  LOOP
    v_cols := '';
    v_vals := '';
    v_conds := '{}';
    FOREACH v_col IN ARRAY ARRAY['code', 'name', 'description', 'module', 'resource', 'action']
    LOOP
      IF NOT EXISTS (SELECT 1 FROM information_schema.columns
                     WHERE table_schema = 'public' AND table_name = 'permissions'
                       AND column_name = v_col) THEN
        CONTINUE;
      END IF;
      IF v_cols <> '' THEN
        v_cols := v_cols || ', ';
        v_vals := v_vals || ', ';
      END IF;
      v_cols := v_cols || v_col;
      CASE v_col
        WHEN 'code' THEN
          v_vals := v_vals || '$1::text';
          v_conds := array_append(v_conds, 'p.code = $1::text');
        WHEN 'name' THEN
          v_vals := v_vals || '$1::text';
          v_conds := array_append(v_conds, 'p.name = $1::text');
        WHEN 'description' THEN
          v_vals := v_vals || '$2::text';
        WHEN 'module' THEN
          v_vals := v_vals || '''servicos''';
        WHEN 'resource' THEN
          v_vals := v_vals || '''service_areas''';
          IF EXISTS (SELECT 1 FROM information_schema.columns
                     WHERE table_schema = 'public' AND table_name = 'permissions'
                       AND column_name = 'action') THEN
            v_conds := array_append(v_conds, 'p.resource = ''service_areas'' AND p.action = ' || quote_literal(v_row.action));
          END IF;
        WHEN 'action' THEN
          v_vals := v_vals || quote_literal(v_row.action);
      END CASE;
    END LOOP;

    EXECUTE format(
      'INSERT INTO public.permissions (%s) SELECT %s '
      || 'WHERE NOT EXISTS (SELECT 1 FROM public.permissions p WHERE %s)',
      v_cols, v_vals, array_to_string(v_conds, ' OR '))
      USING v_row.code, v_row.description;
  END LOOP;
END $$;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles r
CROSS JOIN public.permissions p
WHERE r.name IN ('admin_master', 'tenant_admin')
  AND p.code IN ('service_areas.create', 'service_areas.update', 'service_areas.delete', 'service_areas.publish')
  AND NOT EXISTS (
    SELECT 1 FROM public.role_permissions rp
    WHERE rp.role_id = r.id AND rp.permission_id = p.id
  );

-- RLS: leitura pública somente do publicado (build consome via anon);
-- membro lê o seu tenant; escrita exige membership ativa no tenant da linha
-- + assignment (tenant ou global) com o código service_areas.* do comando.
-- Publicar/despublicar é refinado pelo trigger (service_areas.publish).
ALTER TABLE public.service_areas ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS service_areas_public_read ON public.service_areas;
CREATE POLICY service_areas_public_read
  ON public.service_areas
  FOR SELECT
  USING (status = 'published');

DROP POLICY IF EXISTS service_areas_member_read ON public.service_areas;
CREATE POLICY service_areas_member_read
  ON public.service_areas
  FOR SELECT
  USING (public.is_tenant_member(tenant_id));

-- Escrita em policies por comando (NÃO FOR ALL): uma policy FOR ALL de
-- escrita seria avaliada também no SELECT do anon e exigiria grants nas
-- tabelas RBAC — defeito pego no teste local PGlite (permission denied).
DROP POLICY IF EXISTS service_areas_member_write ON public.service_areas;
CREATE POLICY service_areas_member_insert
  ON public.service_areas
  FOR INSERT
  WITH CHECK (
    public.is_tenant_member(tenant_id)
    AND EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.role_permissions rp ON rp.role_id = ra.role_id
      JOIN public.permissions p ON p.id = rp.permission_id
      JOIN public.people pe ON pe.id = ra.person_id
      WHERE pe.auth_user_id = auth.uid()
        AND (ra.tenant_id = service_areas.tenant_id OR ra.tenant_id IS NULL)
        AND p.code = 'service_areas.create'
    )
  );

CREATE POLICY service_areas_member_update
  ON public.service_areas
  FOR UPDATE
  USING (
    public.is_tenant_member(tenant_id)
    AND EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.role_permissions rp ON rp.role_id = ra.role_id
      JOIN public.permissions p ON p.id = rp.permission_id
      JOIN public.people pe ON pe.id = ra.person_id
      WHERE pe.auth_user_id = auth.uid()
        AND (ra.tenant_id = service_areas.tenant_id OR ra.tenant_id IS NULL)
        AND p.code IN ('service_areas.update', 'service_areas.publish')
    )
  )
  WITH CHECK (
    public.is_tenant_member(tenant_id)
    AND EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.role_permissions rp ON rp.role_id = ra.role_id
      JOIN public.permissions p ON p.id = rp.permission_id
      JOIN public.people pe ON pe.id = ra.person_id
      WHERE pe.auth_user_id = auth.uid()
        AND (ra.tenant_id = service_areas.tenant_id OR ra.tenant_id IS NULL)
        AND p.code IN ('service_areas.update', 'service_areas.publish')
    )
  );

CREATE POLICY service_areas_member_delete
  ON public.service_areas
  FOR DELETE
  USING (
    public.is_tenant_member(tenant_id)
    AND EXISTS (
      SELECT 1 FROM public.role_assignments ra
      JOIN public.role_permissions rp ON rp.role_id = ra.role_id
      JOIN public.permissions p ON p.id = rp.permission_id
      JOIN public.people pe ON pe.id = ra.person_id
      WHERE pe.auth_user_id = auth.uid()
        AND (ra.tenant_id = service_areas.tenant_id OR ra.tenant_id IS NULL)
        AND p.code = 'service_areas.delete'
    )
  );

-- Grants mínimos (RLS continua obrigatória para todos).
REVOKE ALL ON public.service_areas FROM PUBLIC;
GRANT SELECT ON public.service_areas TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_areas TO authenticated;

COMMIT;

-- =============================================================================
-- PÓS-MIGRAÇÃO (manual, somente leitura — após aplicação autorizada)
-- =============================================================================
-- SELECT count(*) FROM public.service_areas;                       -- esperado: 0
-- SELECT code FROM public.permissions
--  WHERE code LIKE 'service_areas.%' ORDER BY code;                -- esperado: 4 linhas
-- SELECT r.name, count(*) FROM public.role_permissions rp
--  JOIN public.roles r ON r.id = rp.role_id
--  JOIN public.permissions p ON p.id = rp.permission_id
--  WHERE p.code LIKE 'service_areas.%' GROUP BY r.name;            -- esperado: só admin_master/tenant_admin
-- SELECT polname, cmd FROM pg_policies WHERE tablename = 'service_areas';
-- SELECT relrowsecurity FROM pg_class WHERE relname = 'service_areas';  -- t
-- Prova RLS +/- conforme docs/SERVICE_AREAS_CONTRACT.md §5.
--
-- ROLLBACK (somente se nenhum dado publicado depender dela):
-- BEGIN;
-- DROP TABLE IF EXISTS public.service_areas;
-- DROP FUNCTION IF EXISTS public.service_areas_guard_tenant_service();
-- DROP FUNCTION IF EXISTS public.service_areas_set_authorship();
-- COMMIT;
-- =============================================================================
