import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { NotFoundState } from '@/components/fallback/NotFoundState';
import { COMPANY } from '@/config';
import { getSupabaseClient } from '@/lib/supabase';
import {
  BLOG_ARTICLES,
  blogArticlePlainText,
  estimateReadTime,
  formatIsoDate,
  getAdjacentBlogArticles,
  getBlogArticleBySlug,
  type BlogArticleBlock,
} from '@/content/blog-posts';

type BlogPostRow = {
  id?: string;
  slug: string;
  title: string;
  excerpt?: string | null;
  content?: string | null;
  cover_image_url?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  category?: string | null;
  published_at?: string | null;
  updated_at?: string | null;
  created_at?: string | null;
  status?: string | null;
};

function toAbsoluteImageUrl(image?: string | null): string | undefined {
  if (!image) return undefined;
  if (/^https?:\/\//i.test(image)) return image;
  return image.startsWith('/') ? image : `/${image}`;
}

/** Renderiza os blocos editoriais do artigo local. */
function ArticleBlocks({ blocks }: { blocks: BlogArticleBlock[] }) {
  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <h2
              key={index}
              className="text-foreground mt-10 text-2xl font-bold tracking-tight"
            >
              {block.text}
            </h2>
          );
        }
        if (block.type === 'list') {
          return (
            <ul
              key={index}
              className="text-foreground/90 mt-4 list-disc space-y-2 pl-6 leading-relaxed"
            >
              {(block.items || []).map((item, itemIndex) => (
                <li key={itemIndex}>{item}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={index} className="text-foreground/90 mt-4 leading-relaxed">
            {block.text}
          </p>
        );
      })}
    </>
  );
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const localArticle = useMemo(() => getBlogArticleBySlug(slug), [slug]);

  const [post, setPost] = useState<BlogPostRow | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [notFound, setNotFound] = useState(false);

  // Só consulta o banco quando o slug não pertence ao catálogo editorial local:
  // assim os artigos locais são renderizados sem depender de rede/RLS.
  useEffect(() => {
    if (localArticle) {
      setPost(null);
      setNotFound(false);
      setLoadingRemote(false);
      return;
    }
    if (!slug) {
      setNotFound(true);
      setLoadingRemote(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setLoadingRemote(true);
      try {
        const supabase = getSupabaseClient();
        if (!supabase) {
          if (!cancelled) setNotFound(true);
          return;
        }
        // Colunas reais de blog_posts: category não existe no schema.
        const { data, error } = await supabase
          .from('blog_posts')
          .select(
            'id,slug,title,excerpt,content,cover_image_url,seo_title,seo_description,published_at,updated_at,created_at,status',
          )
          .eq('slug', slug)
          .eq('status', 'published')
          .maybeSingle();
        if (cancelled) return;
        if (error || !data) {
          setNotFound(true);
          return;
        }
        setPost(data as BlogPostRow);
      } catch {
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoadingRemote(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, localArticle]);

  const remoteParagraphs = useMemo(() => {
    const text = (post?.content || '').trim();
    if (!text) return [] as string[];
    return text
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }, [post?.content]);

  if (loadingRemote) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <p className="text-muted-foreground">Carregando artigo...</p>
      </div>
    );
  }

  if (localArticle) {
    const title = localArticle.title;
    const description = localArticle.excerpt;
    const published = localArticle.date;
    const modified = localArticle.updatedDate || published;
    const related = getAdjacentBlogArticles(localArticle.slug);

    return (
      <div className="min-h-screen">
        <SEO
          title={`${title} — ${COMPANY.name}`}
          description={description}
          type="Article"
          keywords={[
            localArticle.category,
            'blog',
            'carreira',
            'recrutamento',
            COMPANY.name,
            ...localArticle.keywords,
          ]}
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Blog', href: '/blog' },
            { label: title, href: `/blog/${localArticle.slug}` },
          ]}
          article={{
            headline: title,
            description,
            datePublished: published,
            dateModified: modified,
            authorName: localArticle.authorName,
            slug: localArticle.slug,
          }}
        />
        <Section className="pt-24 md:pt-32">
          <Container>
            <article className="mx-auto max-w-3xl">
              <Link
                to="/blog"
                className="text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-2 text-sm font-medium transition-colors"
              >
                <ArrowLeft className="h-4 w-4" /> Voltar ao blog
              </Link>
              <p className="text-primary mb-3 text-sm font-medium">
                {localArticle.category}
              </p>
              <h1 className="text-foreground text-3xl font-extrabold tracking-tight sm:text-4xl">
                {title}
              </h1>
              <div className="text-muted-foreground mt-4 flex flex-wrap items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatIsoDate(published)}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {localArticle.readTime ||
                    estimateReadTime(blogArticlePlainText(localArticle))}
                </span>
                <span className="inline-flex items-center gap-1">
                  <User className="h-4 w-4" />
                  {localArticle.authorName}
                </span>
              </div>
              <p className="text-muted-foreground mt-8 text-lg leading-relaxed">
                {description}
              </p>
              <div className="mt-8">
                <ArticleBlocks blocks={localArticle.blocks} />
              </div>

              <div className="mt-12 flex flex-wrap gap-3">
                <Link
                  to="/vagas"
                  className="border-border hover:border-primary hover:text-primary inline-flex items-center gap-1 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors"
                >
                  Ver vagas <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/servicos"
                  className="border-border hover:border-primary hover:text-primary inline-flex items-center gap-1 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors"
                >
                  Serviços para empresas <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </article>

            <nav
              aria-label="Outros artigos"
              className="mx-auto mt-16 grid max-w-3xl grid-cols-1 gap-4 sm:grid-cols-2"
            >
              {related.previous && (
                <Link
                  to={`/blog/${related.previous.slug}`}
                  className="card-base card-hover rounded-2xl p-5"
                >
                  <span className="text-muted-foreground text-xs">
                    Artigo anterior
                  </span>
                  <p className="text-foreground mt-2 font-semibold">
                    {related.previous.title}
                  </p>
                </Link>
              )}
              {related.next && (
                <Link
                  to={`/blog/${related.next.slug}`}
                  className="card-base card-hover rounded-2xl p-5 sm:text-right"
                >
                  <span className="text-muted-foreground text-xs">
                    Próximo artigo
                  </span>
                  <p className="text-foreground mt-2 font-semibold">
                    {related.next.title}
                  </p>
                </Link>
              )}
            </nav>
          </Container>
        </Section>
      </div>
    );
  }

  if (notFound || !post) {
    return (
      <div className="min-h-screen">
        <SEO
          title={`Artigo não encontrado — ${COMPANY.name}`}
          description="O artigo solicitado não está publicado ou não existe."
          noindex
        />
        <Section className="pt-24 md:pt-32">
          <Container>
            <NotFoundState
              title="Artigo não encontrado"
              message="O artigo solicitado não está publicado ou não existe."
              backLabel="Voltar ao blog"
              onBack={() => {
                window.location.href = '/blog';
              }}
            />
          </Container>
        </Section>
      </div>
    );
  }

  const title = post.seo_title || post.title;
  const description =
    post.seo_description ||
    post.excerpt ||
    `Leia "${post.title}" no blog da ${COMPANY.name}.`;
  const image = toAbsoluteImageUrl(post.cover_image_url);
  const date = post.published_at || post.created_at || undefined;

  const relatedPosts = BLOG_ARTICLES.filter(
    (article) => article.slug !== post.slug,
  ).slice(0, 3);

  return (
    <div className="min-h-screen">
      <SEO
        title={`${title} — ${COMPANY.name}`}
        description={description}
        image={image}
        type="Article"
        keywords={[
          post.category || 'RH',
          'blog',
          'carreira',
          'recrutamento',
          COMPANY.name,
        ].filter(Boolean)}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Blog', href: '/blog' },
          { label: post.title, href: `/blog/${post.slug}` },
        ]}
        article={{
          headline: post.title,
          description,
          image,
          datePublished: date,
          dateModified: post.updated_at || date,
          authorName: COMPANY.name,
          slug: post.slug,
        }}
      />
      <Section className="pt-24 md:pt-32">
        <Container>
          <article className="mx-auto max-w-3xl">
            <Link
              to="/blog"
              className="text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-2 text-sm font-medium transition-colors"
            >
              <ArrowLeft className="h-4 w-4" /> Voltar ao blog
            </Link>
            {post.category && (
              <p className="text-primary mb-3 text-sm font-medium">
                {post.category}
              </p>
            )}
            <h1 className="text-foreground text-3xl font-extrabold tracking-tight sm:text-4xl">
              {post.title}
            </h1>
            <div className="text-muted-foreground mt-4 flex flex-wrap items-center gap-4 text-sm">
              {date && (
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {new Date(date).toLocaleDateString('pt-BR')}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Clock className="h-4 w-4" />
                {estimateReadTime(post.content || post.excerpt)}
              </span>
              <span className="inline-flex items-center gap-1">
                <User className="h-4 w-4" />
                {COMPANY.name}
              </span>
            </div>
            {image && (
              <figure className="mt-8">
                <img
                  src={image}
                  alt={post.title}
                  className="h-auto w-full rounded-2xl object-cover"
                  loading="eager"
                />
              </figure>
            )}
            {post.excerpt && (
              <p className="text-muted-foreground mt-8 text-lg leading-relaxed">
                {post.excerpt}
              </p>
            )}
            <div className="prose prose-neutral dark:prose-invert mt-8 max-w-none">
              {remoteParagraphs.length > 0 ? (
                remoteParagraphs.map((paragraph, index) => (
                  <p key={index} className="text-foreground/90 leading-relaxed">
                    {paragraph}
                  </p>
                ))
              ) : post.content ? (
                <p className="text-foreground/90 leading-relaxed">
                  {post.content}
                </p>
              ) : null}
            </div>
          </article>

          {relatedPosts.length > 0 && (
            <section className="mx-auto mt-16 max-w-5xl">
              <h2 className="text-foreground mb-6 text-2xl font-bold">
                Artigos relacionados
              </h2>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                {relatedPosts.map((article) => (
                  <Link
                    key={article.slug}
                    to={`/blog/${article.slug}`}
                    className="card-base card-hover block rounded-2xl p-5"
                  >
                    <p className="text-primary text-xs font-medium">
                      {article.category}
                    </p>
                    <h3 className="text-foreground mt-2 text-lg font-semibold">
                      {article.title}
                    </h3>
                    <p className="text-muted-foreground mt-2 line-clamp-3 text-sm">
                      {article.excerpt}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </Container>
      </Section>
    </div>
  );
}
