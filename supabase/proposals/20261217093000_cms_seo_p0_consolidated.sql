-- J&S Empregos LTDA — CMS/SEO P0 consolidado
-- PROPOSTA LOCAL — NÃO APLICAR REMOTAMENTE SEM REVISÃO E AUTORIZAÇÃO.
--
-- Fonte única: blog_posts/blog_categories já existentes.
-- ARTICLE -> /blog/:slug
-- NEWS    -> /noticias/:slug
-- Cursos permanecem em courses e são expostos apenas por list_public_courses().
-- domain_events/event_outbox/event_deliveries existentes são reutilizados.
-- Este lote não cria conteúdo, não toca no catálogo regional e não executa I/O.

BEGIN;

SET LOCAL lock_timeout = '3s';
SET LOCAL statement_timeout = '30s';

DO $$
BEGIN
  IF to_regclass('public.blog_posts') IS NULL
     OR to_regclass('public.blog_categories') IS NULL
     OR to_regclass('public.courses') IS NULL
     OR to_regclass('public.tenants') IS NULL
     OR to_regclass('public.permissions') IS NULL
     OR to_regclass('public.role_permissions') IS NULL
     OR to_regclass('public.roles') IS NULL
     OR to_regclass('public.domain_events') IS NULL THEN
    RAISE EXCEPTION 'CMS/SEO P0 requires the existing editorial, RBAC and event tables';
  END IF;

  IF to_regprocedure('public.user_has_permission(uuid,text,text,uuid)') IS NULL
     OR to_regprocedure('public.is_tenant_member(uuid)') IS NULL
     OR to_regprocedure('public.current_person_id()') IS NULL
     OR to_regprocedure('public.domain_event_emit(uuid,text,text,uuid,jsonb,text)') IS NULL THEN
    RAISE EXCEPTION 'CMS/SEO P0 requires the existing authorization and event helpers';
  END IF;
END $$;

-- 1. Editorial classification. Do not silently classify existing rows.
ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS content_kind text;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.blog_posts
    WHERE content_kind IS NULL
  ) THEN
    RAISE EXCEPTION
      'blog_posts contains unclassified rows; classify real content before enforcing content_kind NOT NULL';
  END IF;
END $$;

ALTER TABLE public.blog_posts
  ALTER COLUMN content_kind SET NOT NULL;

ALTER TABLE public.blog_posts
  DROP CONSTRAINT IF EXISTS blog_posts_content_kind_check;

ALTER TABLE public.blog_posts
  ADD CONSTRAINT blog_posts_content_kind_check
  CHECK (content_kind IN ('ARTICLE', 'NEWS'));

CREATE INDEX IF NOT EXISTS idx_blog_posts_public_content_kind
  ON public.blog_posts (tenant_id, content_kind, status, published_at DESC, slug)
  WHERE status = 'PUBLISHED';

COMMENT ON COLUMN public.blog_posts.content_kind IS
  'Canonical editorial destination: ARTICLE=/blog/:slug, NEWS=/noticias/:slug.';

-- 2. Minimal CMS permission vocabulary. Existing permission rows win.
--    Grants are restricted to admin_master, tenant_admin and the existing
--    content_manager role; no member-wide access is added.
INSERT INTO public.permissions (resource, action, code, description)
VALUES
  ('blog_posts', 'read',    'blog_posts.read',    'Ler conteúdo editorial do tenant autorizado'),
  ('blog_posts', 'create',  'blog_posts.create',  'Criar conteúdo editorial no tenant autorizado'),
  ('blog_posts', 'update',  'blog_posts.update',  'Editar conteúdo editorial no tenant autorizado'),
  ('blog_posts', 'publish', 'blog_posts.publish', 'Publicar ou despublicar conteúdo editorial'),
  ('blog_posts', 'delete',  'blog_posts.delete',  'Arquivar conteúdo editorial autorizado'),
  ('blog_categories', 'read',   'blog_categories.read',   'Ler categorias editoriais do tenant autorizado'),
  ('blog_categories', 'create', 'blog_categories.create', 'Criar categorias editoriais no tenant autorizado'),
  ('blog_categories', 'update', 'blog_categories.update', 'Editar categorias editoriais no tenant autorizado'),
  ('blog_categories', 'delete', 'blog_categories.delete', 'Arquivar categorias editoriais autorizadas')
ON CONFLICT (resource, action) DO NOTHING;

INSERT INTO public.role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM public.roles AS r
JOIN public.permissions AS p
  ON p.resource IN ('blog_posts', 'blog_categories')
WHERE r.name IN ('admin_master', 'tenant_admin', 'content_manager')
ON CONFLICT (role_id, permission_id) DO NOTHING;

-- 3. Public projection: only active J&S tenant, published rows and reached dates.
DROP POLICY IF EXISTS blog_posts_public_read ON public.blog_posts;
CREATE POLICY blog_posts_public_read
  ON public.blog_posts
  AS PERMISSIVE
  FOR SELECT
  TO anon, authenticated
  USING (
    tenant_id IS NOT NULL
    AND status = 'PUBLISHED'
    AND published_at IS NOT NULL
    AND published_at <= now()
    AND btrim(slug) <> ''
    AND content_kind IN ('ARTICLE', 'NEWS')
    AND EXISTS (
      SELECT 1
      FROM public.tenants AS t
      WHERE t.id = blog_posts.tenant_id
        AND t.slug = 'js-empregos'
        AND t.status = 'active'
    )
  );

DROP POLICY IF EXISTS blog_categories_public_read ON public.blog_categories;
CREATE POLICY blog_categories_public_read
  ON public.blog_categories
  AS PERMISSIVE
  FOR SELECT
  TO anon, authenticated
  USING (
    tenant_id IS NOT NULL
    AND active = true
    AND btrim(slug) <> ''
    AND EXISTS (
      SELECT 1
      FROM public.tenants AS t
      WHERE t.id = blog_categories.tenant_id
        AND t.slug = 'js-empregos'
        AND t.status = 'active'
    )
  );

-- 4. Authenticated editorial policies. All writes require an active tenant
--    membership plus a canonical RBAC permission; tenant_id is never supplied
--    by public/anonymous callers.
DROP POLICY IF EXISTS blog_posts_editor_read ON public.blog_posts;
CREATE POLICY blog_posts_editor_read
  ON public.blog_posts
  AS PERMISSIVE
  FOR SELECT
  TO authenticated
  USING (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_posts', 'read', tenant_id)
  );

DROP POLICY IF EXISTS blog_posts_editor_insert ON public.blog_posts;
CREATE POLICY blog_posts_editor_insert
  ON public.blog_posts
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_posts', 'create', tenant_id)
    AND author_person_id = (SELECT public.current_person_id())
    AND EXISTS (
      SELECT 1
      FROM public.tenants AS t
      WHERE t.id = blog_posts.tenant_id
        AND t.status = 'active'
    )
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.blog_categories AS c
        WHERE c.id = blog_posts.category_id
          AND c.tenant_id = blog_posts.tenant_id
      )
    )
  );

DROP POLICY IF EXISTS blog_posts_editor_update ON public.blog_posts;
CREATE POLICY blog_posts_editor_update
  ON public.blog_posts
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_posts', 'update', tenant_id)
  )
  WITH CHECK (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_posts', 'update', tenant_id)
    AND (
      category_id IS NULL
      OR EXISTS (
        SELECT 1
        FROM public.blog_categories AS c
        WHERE c.id = blog_posts.category_id
          AND c.tenant_id = blog_posts.tenant_id
      )
    )
  );

DROP POLICY IF EXISTS blog_posts_editor_delete ON public.blog_posts;
CREATE POLICY blog_posts_editor_delete
  ON public.blog_posts
  AS PERMISSIVE
  FOR DELETE
  TO authenticated
  USING (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_posts', 'delete', tenant_id)
  );

DROP POLICY IF EXISTS blog_categories_editor_read ON public.blog_categories;
CREATE POLICY blog_categories_editor_read
  ON public.blog_categories
  AS PERMISSIVE
  FOR SELECT
  TO authenticated
  USING (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_categories', 'read', tenant_id)
  );

DROP POLICY IF EXISTS blog_categories_editor_insert ON public.blog_categories;
CREATE POLICY blog_categories_editor_insert
  ON public.blog_categories
  AS PERMISSIVE
  FOR INSERT
  TO authenticated
  WITH CHECK (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_categories', 'create', tenant_id)
    AND EXISTS (
      SELECT 1
      FROM public.tenants AS t
      WHERE t.id = blog_categories.tenant_id
        AND t.status = 'active'
    )
  );

DROP POLICY IF EXISTS blog_categories_editor_update ON public.blog_categories;
CREATE POLICY blog_categories_editor_update
  ON public.blog_categories
  AS PERMISSIVE
  FOR UPDATE
  TO authenticated
  USING (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_categories', 'update', tenant_id)
  )
  WITH CHECK (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_categories', 'update', tenant_id)
  );

DROP POLICY IF EXISTS blog_categories_editor_delete ON public.blog_categories;
CREATE POLICY blog_categories_editor_delete
  ON public.blog_categories
  AS PERMISSIVE
  FOR DELETE
  TO authenticated
  USING (
    tenant_id IS NOT NULL
    AND public.is_tenant_member(tenant_id)
    AND public.user_has_permission(auth.uid(), 'blog_categories', 'delete', tenant_id)
  );

-- 5. Prevent cross-tenant reassignment and enforce publish-date semantics.
CREATE OR REPLACE FUNCTION public.guard_cms_editorial_row()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  v_is_authenticated boolean := auth.uid() IS NOT NULL;
BEGIN
  IF TG_TABLE_NAME = 'blog_posts' THEN
    IF NEW.tenant_id IS NULL THEN
      RAISE EXCEPTION 'blog_posts.tenant_id is required for editorial content';
    END IF;

    IF NEW.status = 'PUBLISHED'
       AND (NEW.published_at IS NULL OR NEW.published_at > now()) THEN
      RAISE EXCEPTION 'published editorial content requires a reached published_at';
    END IF;

    IF NEW.status = 'SCHEDULED'
       AND (NEW.published_at IS NULL OR NEW.published_at <= now()) THEN
      RAISE EXCEPTION 'scheduled editorial content requires a future published_at';
    END IF;

    IF TG_OP = 'INSERT' AND v_is_authenticated
       AND NEW.author_person_id IS DISTINCT FROM (SELECT public.current_person_id()) THEN
      RAISE EXCEPTION 'author_person_id must be the authenticated person';
    END IF;

    IF TG_OP = 'UPDATE' THEN
      IF NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
        RAISE EXCEPTION 'editorial tenant_id is immutable';
      END IF;
      IF NEW.author_person_id IS DISTINCT FROM OLD.author_person_id THEN
        RAISE EXCEPTION 'editorial author_person_id is immutable';
      END IF;
      IF v_is_authenticated
         AND (NEW.status IS DISTINCT FROM OLD.status
              OR NEW.published_at IS DISTINCT FROM OLD.published_at)
         AND NOT public.user_has_permission(auth.uid(), 'blog_posts', 'publish', OLD.tenant_id) THEN
        RAISE EXCEPTION 'missing blog_posts.publish permission';
      END IF;
    END IF;
  ELSIF TG_TABLE_NAME = 'blog_categories' AND TG_OP = 'UPDATE'
        AND NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
    RAISE EXCEPTION 'editorial category tenant_id is immutable';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS guard_cms_editorial_row ON public.blog_posts;
CREATE TRIGGER guard_cms_editorial_row
  BEFORE INSERT OR UPDATE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.guard_cms_editorial_row();

DROP TRIGGER IF EXISTS guard_cms_category_row ON public.blog_categories;
CREATE TRIGGER guard_cms_category_row
  BEFORE INSERT OR UPDATE ON public.blog_categories
  FOR EACH ROW EXECUTE FUNCTION public.guard_cms_editorial_row();

REVOKE ALL ON FUNCTION public.guard_cms_editorial_row() FROM PUBLIC, anon, authenticated;

-- 6. Domain events only. The existing domain_event_emit() trigger path enqueues
--    event_outbox; this function never calls a network service or marks delivery.
CREATE OR REPLACE FUNCTION public.enqueue_cms_domain_event()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public, auth, pg_temp
AS $$
DECLARE
  v_row jsonb;
  v_old jsonb;
  v_tenant_id uuid;
  v_aggregate_id uuid;
  v_aggregate_type text;
  v_event_type text;
  v_status text;
  v_old_status text;
  v_slug text;
  v_updated_at text;
  v_key text;
BEGIN
  v_row := CASE WHEN TG_OP = 'DELETE' THEN to_jsonb(OLD) ELSE to_jsonb(NEW) END;
  v_old := CASE WHEN TG_OP = 'UPDATE' THEN to_jsonb(OLD) ELSE '{}'::jsonb END;
  v_tenant_id := nullif(v_row ->> 'tenant_id', '')::uuid;
  v_aggregate_id := nullif(v_row ->> 'id', '')::uuid;
  v_status := v_row ->> 'status';
  v_old_status := v_old ->> 'status';
  v_slug := v_row ->> 'slug';
  v_updated_at := coalesce(v_row ->> 'updated_at', v_row ->> 'created_at', clock_timestamp()::text);

  IF v_tenant_id IS NULL OR v_aggregate_id IS NULL THEN
    RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
  END IF;

  v_aggregate_type := CASE TG_TABLE_NAME
    WHEN 'blog_posts' THEN 'blog_post'
    WHEN 'blog_categories' THEN 'blog_category'
    WHEN 'courses' THEN 'course'
    ELSE TG_TABLE_NAME
  END;

  v_event_type := 'cms.' || v_aggregate_type || '.' || lower(TG_OP);
  IF TG_OP = 'UPDATE' AND v_status = 'PUBLISHED' AND v_old_status IS DISTINCT FROM v_status THEN
    v_event_type := 'cms.' || v_aggregate_type || '.published';
  ELSIF TG_OP = 'UPDATE' AND v_old_status = 'PUBLISHED' AND v_status IS DISTINCT FROM v_old_status THEN
    v_event_type := 'cms.' || v_aggregate_type || '.unpublished';
  END IF;

  v_key := 'cms:' || TG_TABLE_NAME || ':' || v_aggregate_id::text || ':' ||
    lower(TG_OP) || ':' || v_updated_at;

  PERFORM public.domain_event_emit(
    v_tenant_id,
    v_event_type,
    v_aggregate_type,
    v_aggregate_id,
    jsonb_build_object(
      'source_table', TG_TABLE_NAME,
      'operation', TG_OP,
      'slug', v_slug,
      'status', v_status,
      'content_kind', v_row ->> 'content_kind'
    ),
    v_key
  );

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS enqueue_cms_blog_posts_event ON public.blog_posts;
CREATE TRIGGER enqueue_cms_blog_posts_event
  AFTER INSERT OR UPDATE OR DELETE ON public.blog_posts
  FOR EACH ROW EXECUTE FUNCTION public.enqueue_cms_domain_event();

DROP TRIGGER IF EXISTS enqueue_cms_blog_categories_event ON public.blog_categories;
CREATE TRIGGER enqueue_cms_blog_categories_event
  AFTER INSERT OR UPDATE OR DELETE ON public.blog_categories
  FOR EACH ROW EXECUTE FUNCTION public.enqueue_cms_domain_event();

DROP TRIGGER IF EXISTS enqueue_cms_courses_event ON public.courses;
CREATE TRIGGER enqueue_cms_courses_event
  AFTER INSERT OR UPDATE OR DELETE ON public.courses
  FOR EACH ROW EXECUTE FUNCTION public.enqueue_cms_domain_event();

REVOKE ALL ON FUNCTION public.enqueue_cms_domain_event() FROM PUBLIC, anon, authenticated;

-- 7. Public course RPC hardening. Keep the existing return contract and grants.
CREATE OR REPLACE FUNCTION public.list_public_courses()
RETURNS TABLE(slug text, title text, summary text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'pg_catalog', 'public'
AS $function$
  SELECT c.slug, c.title, c.summary
  FROM public.courses AS c
  JOIN public.tenants AS t ON t.id = c.tenant_id
  WHERE t.slug = 'js-empregos'
    AND t.status = 'active'
    AND c.status = 'published'
    AND c.published_at IS NOT NULL
    AND c.published_at <= now()
    AND c.slug IS NOT NULL
    AND btrim(c.slug) <> ''
    AND c.title IS NOT NULL
    AND btrim(c.title) <> '';
$function$;

-- 8. Read-only postconditions for reviewers:
-- SELECT column_name, data_type, is_nullable FROM information_schema.columns
-- WHERE table_schema='public' AND table_name='blog_posts' AND column_name='content_kind';
-- SELECT tablename, policyname, permissive, roles, cmd FROM pg_policies
-- WHERE schemaname='public' AND tablename IN ('blog_posts','blog_categories');
-- SELECT tgname FROM pg_trigger WHERE NOT tgisinternal
-- AND tgrelid IN ('public.blog_posts'::regclass,'public.blog_categories'::regclass,'public.courses'::regclass);
-- SELECT count(*) FROM public.blog_posts;
-- SELECT count(*) FROM public.blog_categories;
-- SELECT count(*) FROM public.courses;

COMMIT;
