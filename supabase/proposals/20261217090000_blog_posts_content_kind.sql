-- PROPOSTA LOCAL — NÃO APLICAR REMOTAMENTE SEM HOMOLOGAÇÃO
-- Objetivo: separar artigos (ARTICLE) de notícias (NEWS) no CMS existente,
-- mantendo blog_posts como fonte única e evitando URLs canônicas duplicadas.

BEGIN;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_name = 'blog_posts'
  ) THEN
    RAISE EXCEPTION 'blog_posts ausente: abortando proposta content_kind';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'blog_posts'
      AND column_name = 'content_kind'
      AND data_type <> 'text'
  ) THEN
    RAISE EXCEPTION 'blog_posts.content_kind existe com tipo incompatível';
  END IF;
END $$;

ALTER TABLE public.blog_posts
  ADD COLUMN IF NOT EXISTS content_kind text;

UPDATE public.blog_posts
SET content_kind = 'ARTICLE'
WHERE content_kind IS NULL;

ALTER TABLE public.blog_posts
  ALTER COLUMN content_kind SET DEFAULT 'ARTICLE',
  ALTER COLUMN content_kind SET NOT NULL;

ALTER TABLE public.blog_posts
  DROP CONSTRAINT IF EXISTS blog_posts_content_kind_check;

ALTER TABLE public.blog_posts
  ADD CONSTRAINT blog_posts_content_kind_check
  CHECK (content_kind IN ('ARTICLE', 'NEWS'));

CREATE INDEX IF NOT EXISTS idx_blog_posts_public_content_kind
  ON public.blog_posts (tenant_id, content_kind, status, published_at DESC, slug)
  WHERE status = 'published';

COMMENT ON COLUMN public.blog_posts.content_kind IS
  'Canonical editorial destination: ARTICLE=/blog/:slug, NEWS=/noticias/:slug.';

COMMIT;

-- Validação posterior, somente leitura:
-- SELECT content_kind, status, count(*)
-- FROM public.blog_posts
-- GROUP BY content_kind, status
-- ORDER BY content_kind, status;
-- SELECT count(*) FROM public.blog_posts
-- WHERE status = 'published' AND content_kind = 'NEWS';
