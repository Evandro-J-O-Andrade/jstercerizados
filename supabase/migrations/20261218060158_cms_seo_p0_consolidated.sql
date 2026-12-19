-- J&S Empregos | CMS/SEO P0 | PROPOSTA LOCAL, sem aplicação remota.
-- Alvo: okxqfyoqbhcmflpurfrw, snapshot de catálogo 18/12/2026.
-- Um lote transacional, de aplicação ÚNICA. Não executar com propostas anteriores.
BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';
LOCK TABLE public.blog_posts, public.blog_categories IN ACCESS EXCLUSIVE MODE;

-- Preflight: falhar fechado se o banco mudou desde a auditoria.
DO $preflight$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.tenants WHERE slug='js-empregos' AND status='active') THEN
    RAISE EXCEPTION 'CMS P0: tenant público não encontrado/ativo';
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='blog_posts' AND column_name='content_kind') THEN
    RAISE EXCEPTION 'CMS P0: coluna já existe; reconciliar histórico antes de aplicar';
  END IF;
  IF EXISTS (SELECT 1 FROM public.blog_posts) OR EXISTS (SELECT 1 FROM public.blog_categories) THEN
    RAISE EXCEPTION 'CMS P0: catálogo não está vazio; classificar e validar registros antes da migration';
  END IF;
  IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename IN ('blog_posts','blog_categories')) <> 2
     OR NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='blog_posts' AND policyname='blog_posts_public_read' AND cmd='SELECT')
     OR NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='blog_categories' AND policyname='blog_categories_public_read' AND cmd='SELECT') THEN
    RAISE EXCEPTION 'CMS P0: policies divergentes; revisar antes de substituir';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgrelid='public.domain_events'::regclass AND tgname='trg_domain_event_to_outbox' AND tgenabled IN ('O','A')) THEN
    RAISE EXCEPTION 'CMS P0: outbox canônica indisponível';
  END IF;
  IF (SELECT count(*) FROM public.roles WHERE status='active' AND
      ((name='tenant_admin' AND scope='tenant') OR (name='admin_master' AND scope='global'))) <> 2 THEN
    RAISE EXCEPTION 'CMS P0: papéis administrativos não correspondem ao CORE';
  END IF;
END
$preflight$;

-- Sem novos catálogos de conteúdo; sem classificação inferida e sem seed comercial.
ALTER TABLE public.blog_categories ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE public.blog_posts ALTER COLUMN tenant_id SET NOT NULL;
ALTER TABLE public.blog_posts ADD COLUMN content_kind text NOT NULL;
ALTER TABLE public.blog_posts
 ADD CONSTRAINT cms_p0_content_kind_chk CHECK (content_kind IN ('ARTICLE','NEWS')),
 ADD CONSTRAINT cms_p0_post_slug_chk CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 ADD CONSTRAINT cms_p0_post_text_chk CHECK (btrim(title)<>'' AND btrim(content)<>''),
 ADD CONSTRAINT cms_p0_post_publication_date_chk CHECK (status NOT IN ('PUBLISHED','SCHEDULED') OR published_at IS NOT NULL);
ALTER TABLE public.blog_categories
 ADD CONSTRAINT cms_p0_category_slug_chk CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
 ADD CONSTRAINT cms_p0_category_name_chk CHECK (btrim(name)<>''),
 ADD CONSTRAINT cms_p0_category_id_tenant_key UNIQUE (id, tenant_id);
-- A FK antiga permitia referência a categoria de outro tenant.
-- RESTRICT: não excluir uma categoria vinculada silenciosamente.
ALTER TABLE public.blog_posts DROP CONSTRAINT blog_posts_category_id_fkey;
ALTER TABLE public.blog_posts ADD CONSTRAINT cms_p0_post_category_tenant_fkey
 FOREIGN KEY (category_id,tenant_id) REFERENCES public.blog_categories(id,tenant_id) ON DELETE RESTRICT;
CREATE INDEX cms_p0_post_tenant_kind_status_date_idx ON public.blog_posts(tenant_id,content_kind,status,published_at DESC);
CREATE INDEX cms_p0_post_category_tenant_idx ON public.blog_posts(category_id,tenant_id);

-- Reutiliza catálogo IAM. Não cria roles, nem atribui roles a pessoas.
INSERT INTO public.permissions (resource,action,code,description)
SELECT r,a,r||'.'||a,'CMS P0: '||r||'.'||a
FROM (VALUES ('blog_posts'),('blog_categories')) resources(r)
CROSS JOIN (VALUES ('read'),('create'),('update'),('delete'),('publish')) actions(a)
ON CONFLICT (resource,action) DO NOTHING;
DO $permissions$
BEGIN
 IF (SELECT count(*) FROM public.permissions WHERE resource IN ('blog_posts','blog_categories')
    AND action IN ('read','create','update','delete','publish') AND code=resource||'.'||action) <> 10 THEN
   RAISE EXCEPTION 'CMS P0: colisão de códigos de permissão';
 END IF;
END
$permissions$;
INSERT INTO public.role_permissions(role_id,permission_id)
SELECT r.id,p.id FROM public.roles r CROSS JOIN public.permissions p
WHERE r.status='active' AND ((r.name='tenant_admin' AND r.scope='tenant') OR (r.name='admin_master' AND r.scope='global'))
  AND p.resource IN ('blog_posts','blog_categories') AND p.action IN ('read','create','update','delete','publish')
ON CONFLICT (role_id,permission_id) DO NOTHING;

-- Escopo privado (não adicionar aos exposed schemas do PostgREST).
-- CORE atual não verifica status da pessoa/role; este helper é restrito ao CMS.
CREATE SCHEMA cms_internal;
REVOKE ALL ON SCHEMA cms_internal FROM PUBLIC,anon,authenticated;
GRANT USAGE ON SCHEMA cms_internal TO authenticated;
CREATE FUNCTION cms_internal.can_edit(p_tenant uuid,p_resource text,p_action text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth','pg_temp'
AS $fn$
 SELECT p_resource IN ('blog_posts','blog_categories') AND p_action IN ('read','create','update','delete','publish')
 AND auth.uid() IS NOT NULL AND EXISTS (
   SELECT 1 FROM public.people p
   JOIN public.tenant_memberships tm ON tm.person_id=p.id AND tm.tenant_id=p_tenant AND tm.status='active'
   JOIN public.tenants t ON t.id=tm.tenant_id AND t.status='active'
   JOIN public.role_assignments ra ON ra.person_id=p.id AND (ra.expires_at IS NULL OR ra.expires_at>now())
   JOIN public.roles r ON r.id=ra.role_id AND r.status='active'
   JOIN public.role_permissions rp ON rp.role_id=r.id
   JOIN public.permissions perm ON perm.id=rp.permission_id
   WHERE p.auth_user_id=auth.uid() AND p.status='active'
     AND ((r.scope='tenant' AND ra.tenant_id=p_tenant) OR (r.scope='global' AND ra.tenant_id IS NULL))
     AND perm.resource=p_resource AND perm.action=p_action AND perm.code=perm.resource||'.'||perm.action
 )
$fn$;
REVOKE ALL ON FUNCTION cms_internal.can_edit(uuid,text,text) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION cms_internal.can_edit(uuid,text,text) TO authenticated;

ALTER TABLE public.blog_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blog_categories ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.blog_posts,public.blog_categories FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.blog_posts,public.blog_categories TO anon;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.blog_posts,public.blog_categories TO authenticated;
DROP POLICY blog_posts_public_read ON public.blog_posts;
DROP POLICY blog_categories_public_read ON public.blog_categories;
CREATE POLICY blog_posts_public_read ON public.blog_posts FOR SELECT TO anon,authenticated
USING (status='PUBLISHED' AND published_at<=now() AND EXISTS (
 SELECT 1 FROM public.tenants t WHERE t.id=tenant_id AND t.slug='js-empregos' AND t.status='active'));
CREATE POLICY blog_categories_public_read ON public.blog_categories FOR SELECT TO anon,authenticated
USING (active IS TRUE AND EXISTS (
 SELECT 1 FROM public.tenants t WHERE t.id=tenant_id AND t.slug='js-empregos' AND t.status='active'));

CREATE POLICY cms_p0_post_read ON public.blog_posts FOR SELECT TO authenticated
 USING (cms_internal.can_edit(tenant_id,'blog_posts','read'));
CREATE POLICY cms_p0_post_insert ON public.blog_posts FOR INSERT TO authenticated
 WITH CHECK (cms_internal.can_edit(tenant_id,'blog_posts','create'));
CREATE POLICY cms_p0_post_update ON public.blog_posts FOR UPDATE TO authenticated
 USING (cms_internal.can_edit(tenant_id,'blog_posts','update'))
 WITH CHECK (cms_internal.can_edit(tenant_id,'blog_posts','update'));
CREATE POLICY cms_p0_post_delete ON public.blog_posts FOR DELETE TO authenticated
 USING (cms_internal.can_edit(tenant_id,'blog_posts','delete'));
CREATE POLICY cms_p0_category_read ON public.blog_categories FOR SELECT TO authenticated
 USING (cms_internal.can_edit(tenant_id,'blog_categories','read'));
CREATE POLICY cms_p0_category_insert ON public.blog_categories FOR INSERT TO authenticated
 WITH CHECK (cms_internal.can_edit(tenant_id,'blog_categories','create'));
CREATE POLICY cms_p0_category_update ON public.blog_categories FOR UPDATE TO authenticated
 USING (cms_internal.can_edit(tenant_id,'blog_categories','update'))
 WITH CHECK (cms_internal.can_edit(tenant_id,'blog_categories','update'));
CREATE POLICY cms_p0_category_delete ON public.blog_categories FOR DELETE TO authenticated
 USING (cms_internal.can_edit(tenant_id,'blog_categories','delete'));

-- Publicação é permissão distinta de CRUD. Proíbe reparenting/IDOR mesmo
-- quando a pessoa possui autorização nos dois tenants. Não confia em actor do JSON.
CREATE FUNCTION cms_internal.guard_post() RETURNS trigger LANGUAGE plpgsql
SET search_path TO 'pg_catalog','public','auth','pg_temp'
AS $fn$
DECLARE v_requires_publish boolean := false; v_actor uuid;
BEGIN
 IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id
                       OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
   RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: identidade do registro imutável';
 END IF;
 IF current_user='authenticated' THEN
   v_actor:=public.current_person_id();
   IF auth.uid() IS NULL OR v_actor IS NULL THEN RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: identidade inválida'; END IF;
   IF TG_OP='INSERT' THEN
     IF NEW.author_person_id IS NOT NULL AND NEW.author_person_id IS DISTINCT FROM v_actor THEN
       RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: autoria inválida';
     END IF;
     NEW.author_person_id:=v_actor;
     NEW.created_at:=now();
   ELSIF TG_OP='UPDATE' AND NEW.author_person_id IS DISTINCT FROM OLD.author_person_id THEN
     RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: autoria imutável';
   END IF;
   IF TG_OP<>'INSERT' THEN v_requires_publish:=OLD.status IN ('PUBLISHED','SCHEDULED'); END IF;
   IF TG_OP<>'DELETE' THEN v_requires_publish:=v_requires_publish OR NEW.status IN ('PUBLISHED','SCHEDULED'); END IF;
   IF v_requires_publish AND NOT cms_internal.can_edit(CASE WHEN TG_OP='DELETE' THEN OLD.tenant_id ELSE NEW.tenant_id END,'blog_posts','publish') THEN
     RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: publicação não autorizada';
   END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 IF NEW.status='PUBLISHED' AND (NEW.published_at IS NULL OR NEW.published_at>now()) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='CMS: publicação exige data vigente';
 ELSIF NEW.status='SCHEDULED' AND (NEW.published_at IS NULL OR NEW.published_at<=now()) THEN
   RAISE EXCEPTION USING ERRCODE='23514',MESSAGE='CMS: agendamento exige data futura';
 END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END
$fn$;
CREATE FUNCTION cms_internal.guard_category() RETURNS trigger LANGUAGE plpgsql
SET search_path TO 'pg_catalog','public','pg_temp'
AS $fn$
DECLARE v_requires_publish boolean := false;
BEGIN
 IF TG_OP='UPDATE' AND (NEW.id IS DISTINCT FROM OLD.id OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id OR NEW.created_at IS DISTINCT FROM OLD.created_at) THEN
   RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: identidade da categoria imutável';
 END IF;
 IF current_user='authenticated' THEN
   IF TG_OP<>'INSERT' THEN v_requires_publish:=OLD.active IS TRUE; END IF;
   IF TG_OP<>'DELETE' THEN v_requires_publish:=v_requires_publish OR NEW.active IS TRUE; END IF;
   IF v_requires_publish AND NOT cms_internal.can_edit(CASE WHEN TG_OP='DELETE' THEN OLD.tenant_id ELSE NEW.tenant_id END,'blog_categories','publish') THEN
     RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: publicação de categoria não autorizada';
   END IF;
   IF TG_OP='INSERT' THEN NEW.created_at:=now(); END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 NEW.updated_at:=now();
 RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION cms_internal.guard_post(),cms_internal.guard_category() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER cms_p0_guard_post BEFORE INSERT OR UPDATE OR DELETE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION cms_internal.guard_post();
CREATE TRIGGER cms_p0_guard_category BEFORE INSERT OR UPDATE OR DELETE ON public.blog_categories FOR EACH ROW EXECUTE FUNCTION cms_internal.guard_category();

-- Mantém exatamente a assinatura consumida por frontend/prerender.
CREATE OR REPLACE FUNCTION public.list_public_courses()
RETURNS TABLE(slug text,title text,summary text) LANGUAGE sql STABLE SECURITY DEFINER
SET search_path TO 'pg_catalog','public','pg_temp'
AS $fn$
 SELECT c.slug,c.title,c.summary FROM public.courses c JOIN public.tenants t ON t.id=c.tenant_id
 WHERE t.slug='js-empregos' AND t.status='active' AND c.status='published'
   AND c.published_at<=now() AND c.slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND btrim(c.title)<>''
$fn$;
REVOKE ALL ON FUNCTION public.list_public_courses() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.list_public_courses() TO anon,authenticated;

-- Preserva RBAC de cursos, mas impede transferência de identidade entre tenants.
-- Um curso em outra organização deve passar por um fluxo explícito, não UPDATE do tenant.
CREATE FUNCTION cms_internal.guard_course_identity() RETURNS trigger LANGUAGE plpgsql
SET search_path TO 'pg_catalog','pg_temp'
AS $fn$
BEGIN
 IF NEW.id IS DISTINCT FROM OLD.id OR NEW.tenant_id IS DISTINCT FROM OLD.tenant_id THEN
   RAISE EXCEPTION USING ERRCODE='42501',MESSAGE='CMS: identidade do curso imutável';
 END IF;
 RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION cms_internal.guard_course_identity() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER cms_p0_guard_course_identity BEFORE UPDATE ON public.courses FOR EACH ROW EXECUTE FUNCTION cms_internal.guard_course_identity();

-- Reutiliza domain_events e seu trigger de outbox. Não invoca CI, não marca sent.
-- A fila é sinal de invalidação, jamais autorização ou fonte do conteúdo.
CREATE FUNCTION cms_internal.enqueue_seo_change() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER
SET search_path TO 'pg_catalog','public','auth','pg_temp'
AS $fn$
DECLARE v_old jsonb; v_new jsonb; v_row jsonb; v_relevant boolean:=false;
 v_aggregate text; v_actor uuid; v_kind text;
BEGIN
 IF TG_OP<>'INSERT' THEN v_old:=to_jsonb(OLD); END IF;
 IF TG_OP<>'DELETE' THEN v_new:=to_jsonb(NEW); END IF;
 IF TG_OP='UPDATE' AND (v_old-'updated_at')=(v_new-'updated_at') THEN RETURN NEW; END IF;
 v_row:=coalesce(v_new,v_old);
 CASE TG_TABLE_SCHEMA||'.'||TG_TABLE_NAME
 WHEN 'public.blog_posts' THEN
   v_aggregate:='blog_post'; v_kind:=v_row->>'content_kind';
   v_relevant:=coalesce(v_old->>'status' IN ('PUBLISHED','SCHEDULED'),false) OR coalesce(v_new->>'status' IN ('PUBLISHED','SCHEDULED'),false);
 WHEN 'public.blog_categories' THEN
   v_aggregate:='blog_category';
   v_relevant:=coalesce((v_old->>'active')::boolean,false) OR coalesce((v_new->>'active')::boolean,false);
 WHEN 'public.courses' THEN
   v_aggregate:='course';
   v_relevant:=coalesce(v_old->>'status'='published',false) OR coalesce(v_new->>'status'='published',false);
 ELSE RAISE EXCEPTION 'CMS: trigger fora do contrato';
 END CASE;
 IF v_relevant THEN
   -- Não usar GUC app.current_person_id, campos de auditoria do cliente ou payload arbitrário.
   SELECT p.id INTO v_actor FROM public.people p WHERE p.auth_user_id=auth.uid();
   INSERT INTO public.domain_events(tenant_id,event_type,aggregate_type,aggregate_id,actor_person_id,payload,idempotency_key)
   VALUES ((v_row->>'tenant_id')::uuid,'cms.seo.publication.changed',v_aggregate,(v_row->>'id')::uuid,v_actor,
     jsonb_build_object('version',1,'operation',lower(TG_OP),'kind',v_kind,'previous_status',v_old->>'status','current_status',v_new->>'status'),
     'cms-seo:'||gen_random_uuid()::text);
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF; RETURN NEW;
END
$fn$;
REVOKE ALL ON FUNCTION cms_internal.enqueue_seo_change() FROM PUBLIC,anon,authenticated,service_role;
CREATE TRIGGER cms_p0_post_seo AFTER INSERT OR UPDATE OR DELETE ON public.blog_posts FOR EACH ROW EXECUTE FUNCTION cms_internal.enqueue_seo_change();
CREATE TRIGGER cms_p0_category_seo AFTER INSERT OR UPDATE OR DELETE ON public.blog_categories FOR EACH ROW EXECUTE FUNCTION cms_internal.enqueue_seo_change();
CREATE TRIGGER cms_p0_course_seo AFTER INSERT OR UPDATE OR DELETE ON public.courses FOR EACH ROW EXECUTE FUNCTION cms_internal.enqueue_seo_change();
COMMIT;
