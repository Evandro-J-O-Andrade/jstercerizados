import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, Clock, User } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { NotFoundState } from '@/components/fallback/NotFoundState';
import { COMPANY } from '@/config';
import { canonicalizePublicJobHref } from '@/utils/job-slug-alias';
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
import {
  decodeCmsBlogArticle,
  isCmsBlogArticleEnvelope,
} from '@/content/cms-blog-content';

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
  content_kind?: 'ARTICLE' | 'NEWS' | null;
};

type RemoteLookupStatus = 'pending' | 'available' | 'unavailable';

function toAbsoluteImageUrl(image?: string | null): string | undefined {
  if (!image) return undefined;
  if (/^https?:\/\//i.test(image)) return image;
  return image.startsWith('/') ? image : `/${image}`;
}

/** Renderiza os blocos editoriais do artigo local. */
function ArticleBlocks({ blocks }: { blocks: BlogArticleBlock[] }) {
  let headingIndex = -1;

  return (
    <>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          headingIndex += 1;
          return (
            <h2
              key={index}
              id={headingId(block.text, headingIndex)}
              className="text-foreground mt-10 scroll-mt-24 text-2xl font-bold tracking-tight"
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
        if (block.type === 'cta') {
          return (
            <p key={index} className="mt-10">
              <Link
                to={canonicalizePublicJobHref(block.href)}
                className="bg-primary text-primary-foreground inline-flex items-center rounded-xl px-6 py-3 text-sm font-semibold"
              >
                {block.label}
              </Link>
            </p>
          );
        }

        // Imagem interna: arte sem texto impresso, inserida entre seções para
        // quebrar blocos longos de leitura. `loading="lazy"` porque nunca está
        // acima da dobra (a capa é a imagem de prioridade do artigo).
        if (block.type === 'image') {
          return (
            <figure key={index} className="mt-8">
              <img
                src={block.src}
                alt={block.alt}
                loading="lazy"
                decoding="async"
                className="aspect-video w-full rounded-xl object-cover"
              />
              {block.caption ? (
                <figcaption className="text-muted-foreground mt-2 text-sm">
                  {block.caption}
                </figcaption>
              ) : null}
            </figure>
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

/** Gera um id estável e único para cada H2, usado pelo sumário do artigo. */
function headingId(text: string, index: number): string {
  const base =
    text
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60) || 'secao';
  return `${base}-${index}`;
}

/**
 * Barra de progresso de leitura. Lê a posição do scroll do documento (o artigo
 * é a única região rolável da página) e expõe `aria-valuenow` para leitores de
 * tela — não é apenas decorativa.
 */
function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    function update() {
      const doc = document.documentElement;
      const total = doc.scrollHeight - doc.clientHeight;
      const ratio = total > 0 ? doc.scrollTop / total : 0;
      setProgress(Math.min(100, Math.max(0, Math.round(ratio * 100))));
    }
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      className="bg-primary/15 fixed inset-x-0 top-0 z-40 h-1"
      role="progressbar"
      aria-label="Progresso de leitura"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={progress}
    >
      <div
        className="bg-primary h-full transition-[width] duration-150"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

/** Índice recolhível (mobile): fica antes do conteúdo, sem rolagem horizontal. */
function TocMobile({ items }: { items: Array<{ id: string; text: string }> }) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Neste artigo" className="text-sm lg:hidden">
      <details className="border-border rounded-2xl border p-4">
        <summary className="text-foreground cursor-pointer font-semibold">
          Neste artigo
        </summary>
        <ul className="text-muted-foreground mt-3 space-y-2">
          {items.map((item) => (
            <li key={item.id}>
              <a className="hover:text-primary" href={`#${item.id}`}>
                {item.text}
              </a>
            </li>
          ))}
        </ul>
      </details>
    </nav>
  );
}

/** Índice fixo (desktop): sidebar sticky ao lado do artigo. */
function TocDesktop({ items }: { items: Array<{ id: string; text: string }> }) {
  if (items.length === 0) return null;

  return (
    <nav aria-label="Neste artigo" className="hidden text-sm lg:block">
      <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
        Neste artigo
      </p>
      <ul className="border-border/60 mt-3 space-y-2 border-l pl-4">
        {items.map((item) => (
          <li key={item.id}>
            <a
              className="text-muted-foreground hover:text-primary block leading-snug transition-colors"
              href={`#${item.id}`}
            >
              {item.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** Compartilhamento real (abre o canal escolhido); não simula envio. */
function ShareLinks({ title, url }: { title: string; url: string }) {
  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const links = [
    {
      label: 'WhatsApp',
      href: `https://wa.me/?text=${encodedTitle}%20${encodedUrl}`,
    },
    {
      label: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
    },
    {
      label: 'X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
    },
    {
      label: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
    },
  ];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-muted-foreground text-xs font-semibold">
        Compartilhar
      </span>
      {links.map((link) => (
        <a
          key={link.label}
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
          className="border-border hover:border-primary hover:text-primary rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
        >
          {link.label}
        </a>
      ))}
    </div>
  );
}

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const fallbackArticle = useMemo(() => getBlogArticleBySlug(slug), [slug]);

  const [post, setPost] = useState<BlogPostRow | null>(null);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [remoteLookupStatus, setRemoteLookupStatus] =
    useState<RemoteLookupStatus>('pending');

  useEffect(() => {
    if (!slug) {
      setPost(null);
      setNotFound(true);
      setRemoteLookupStatus('unavailable');
      setLoadingRemote(false);
      return;
    }

    let cancelled = false;
    (async () => {
      setPost(null);
      setNotFound(false);
      setRemoteLookupStatus('pending');
      setLoadingRemote(true);
      try {
        const supabase = getSupabaseClient();
        if (!supabase) {
          if (!cancelled) {
            setNotFound(true);
            setRemoteLookupStatus('unavailable');
          }
          return;
        }
        // Colunas reais de blog_posts: category não existe no schema.
        const query = supabase
          .from('blog_posts')
          .select(
            'id,slug,title,excerpt,content,cover_image_url,seo_title,seo_description,published_at,updated_at,created_at,status,content_kind',
          )
          .eq('slug', slug)
          .eq('status', 'PUBLISHED')
          .maybeSingle();
        let { data, error } = await query;
        if (error && /content_kind/i.test(error.message || '')) {
          const fallback = await supabase
            .from('blog_posts')
            .select(
              'id,slug,title,excerpt,content,cover_image_url,seo_title,seo_description,published_at,updated_at,created_at,status',
            )
            .eq('slug', slug)
            .eq('status', 'PUBLISHED')
            .maybeSingle();
          data = fallback.data
            ? { ...fallback.data, content_kind: 'ARTICLE' }
            : fallback.data;
          error = fallback.error;
        }
        const isNews =
          !error && data && (data as BlogPostRow).content_kind === 'NEWS';
        if (isNews) data = null;
        if (cancelled) return;
        if (error) {
          setRemoteLookupStatus('unavailable');
          setNotFound(true);
          return;
        }
        if (isNews) {
          setRemoteLookupStatus('available');
          setNotFound(true);
          return;
        }
        if (!data) {
          const { data: categories, error: categoryError } = await supabase
            .from('blog_categories')
            .select('id')
            .eq('active', true)
            .limit(1);
          if (cancelled) return;
          setRemoteLookupStatus(
            !categoryError && Array.isArray(categories) && categories.length > 0
              ? 'available'
              : 'unavailable',
          );
          setNotFound(true);
          return;
        }
        setRemoteLookupStatus('available');
        setPost(data as BlogPostRow);
      } catch {
        if (!cancelled) {
          setNotFound(true);
          setRemoteLookupStatus('unavailable');
        }
      } finally {
        if (!cancelled) setLoadingRemote(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug]);

  const cmsArticle = useMemo(
    () => decodeCmsBlogArticle(post?.content, post?.slug),
    [post?.content, post?.slug],
  );
  const articleToRender =
    cmsArticle ?? (remoteLookupStatus === 'available' ? null : fallbackArticle);

  const remoteParagraphs = useMemo(() => {
    const text = (post?.content || '').trim();
    if (!text || isCmsBlogArticleEnvelope(text)) return [] as string[];
    return text
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean);
  }, [post?.content]);

  if (loadingRemote && !articleToRender) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <p className="text-muted-foreground">Carregando artigo...</p>
      </div>
    );
  }

  if (articleToRender) {
    // O CMS é a fonte primária quando o envelope estruturado está íntegro;
    // o catálogo local permanece como fallback offline para o mesmo slug.
    const localArticle = articleToRender;
    const title = localArticle.title;
    const description = localArticle.excerpt;
    // Hero editorial: prefere a arte SEM texto impresso (`cardImage`, 800×450).
    // A `coverImage` de alguns artigos é uma capa com o título gravado na
    // própria imagem; desenhá-la sob o H1 duplicava o título e prejudicava a
    // leitura. O H1 fica fora/sob a imagem, como texto semântico real.
    const heroImage = localArticle.cardImage || localArticle.coverImage;
    const published = localArticle.date;
    const modified = localArticle.updatedDate || published;
    const related = getAdjacentBlogArticles(localArticle.slug);
    const articleUrl = `https://jsempregos.com.br/blog/${localArticle.slug}`;
    const tocItems = localArticle.blocks
      .filter(
        (block): block is Extract<BlogArticleBlock, { type: 'heading' }> =>
          block.type === 'heading',
      )
      .map((block, headingIndex) => ({
        id: headingId(block.text, headingIndex),
        text: block.text,
      }));

    return (
      <div className="min-h-screen">
        <ReadingProgress />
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
          noindex={localArticle.status === 'rascunho'}
        />

        <Section className="pt-24 md:pt-32">
          <Container>
            <div className="w-full min-w-0">
              {localArticle.status === 'rascunho' && (
                <p className="bg-muted text-foreground mb-6 rounded-xl px-4 py-3 text-sm leading-relaxed">
                  <strong className="font-semibold">Rascunho editorial.</strong>{' '}
                  Conteúdo em revisão, ainda não publicado. Esta página existe
                  para preview e não é indexada.
                </p>
              )}
              <Link
                to="/blog"
                className="text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-2 text-sm font-medium transition-colors"
              >
                <ArrowLeft className="h-4 w-4" /> Voltar ao blog
              </Link>

              {heroImage && (
                <figure className="border-border bg-card w-full max-w-6xl overflow-hidden rounded-3xl border shadow-sm">
                  <img
                    src={heroImage}
                    alt={localArticle.imageAlt || title}
                    className="aspect-video w-full object-cover object-[center_30%]"
                    loading="eager"
                    decoding="async"
                    width={800}
                    height={450}
                  />
                </figure>
              )}

              <p className="text-primary mt-8 mb-3 text-sm font-medium">
                {localArticle.category}
              </p>
              <h1 className="text-foreground max-w-4xl text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                {title}
              </h1>

              <div className="text-muted-foreground mt-5 flex flex-wrap items-center gap-4 text-sm">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-4 w-4" />
                  {formatIsoDate(published)}
                </span>
                {modified !== published && (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4" />
                    Atualizado em {formatIsoDate(modified)}
                  </span>
                )}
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

              <p className="text-muted-foreground mt-6 max-w-4xl text-lg leading-relaxed">
                {description}
              </p>

              <div className="mt-8 lg:hidden">
                <TocMobile items={tocItems} />
              </div>

              <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] xl:gap-14">
                <article className="min-w-0">
                  <div className="max-w-[48rem]">
                    <ArticleBlocks blocks={localArticle.blocks} />
                  </div>

                  {localArticle.gallery && localArticle.gallery.length > 0 && (
                    <section aria-label="Galeria do artigo" className="mt-12">
                      <h2 className="text-foreground text-xl font-bold">
                        Galeria
                      </h2>
                      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {localArticle.gallery.map((image) => (
                          <figure key={image}>
                            <img
                              src={image}
                              alt={
                                localArticle.imageAlt
                                  ? `${localArticle.imageAlt} (variação)`
                                  : `${title} — imagem complementar`
                              }
                              className="h-auto w-full rounded-xl object-cover"
                              loading="lazy"
                              decoding="async"
                              width={800}
                              height={450}
                            />
                            <figcaption className="text-muted-foreground mt-2 text-xs">
                              Arte editorial J&amp;S Empregos.
                            </figcaption>
                          </figure>
                        ))}
                      </div>
                    </section>
                  )}

                  <div className="mt-12">
                    <ShareLinks title={title} url={articleUrl} />
                  </div>

                  <div className="mt-8 flex flex-wrap gap-3">
                    <Link
                      to="/vagas/"
                      className="bg-primary text-primary-foreground inline-flex items-center gap-1 rounded-lg px-4 py-2 text-sm font-semibold transition-opacity hover:opacity-90"
                    >
                      Ver vagas <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/cursos"
                      className="border-border hover:border-primary hover:text-primary inline-flex items-center gap-1 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors"
                    >
                      Ver cursos <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/servicos"
                      className="border-border hover:border-primary hover:text-primary inline-flex items-center gap-1 rounded-lg border px-4 py-2 text-sm font-semibold transition-colors"
                    >
                      Serviços para empresas <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>

                <aside className="hidden lg:block">
                  <div className="sticky top-24 space-y-6">
                    <div className="border-border bg-card rounded-2xl border p-4">
                      <TocDesktop items={tocItems} />
                    </div>
                    <nav
                      aria-label="Outros artigos"
                      className="border-border bg-card rounded-2xl border p-4 text-sm"
                    >
                      <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Conteúdos relacionados
                      </p>
                      <ul className="mt-3 space-y-3">
                        {related.previous && (
                          <li>
                            <Link
                              to={`/blog/${related.previous.slug}`}
                              className="text-foreground hover:text-primary block leading-snug transition-colors"
                            >
                              {related.previous.title}
                            </Link>
                          </li>
                        )}
                        {related.next && (
                          <li>
                            <Link
                              to={`/blog/${related.next.slug}`}
                              className="text-foreground hover:text-primary block leading-snug transition-colors"
                            >
                              {related.next.title}
                            </Link>
                          </li>
                        )}
                        <li>
                          <Link
                            to="/noticias"
                            className="text-primary font-medium hover:underline"
                          >
                            Jornal J&amp;S
                          </Link>
                        </li>
                      </ul>
                    </nav>
                    <div className="border-border bg-card rounded-2xl border p-4">
                      <p className="text-foreground text-sm font-semibold">
                        Siga a J&amp;S
                      </p>
                      <a
                        href="https://www.instagram.com/jsempregos_/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary mt-2 inline-block text-sm font-medium hover:underline"
                      >
                        Instagram @jsempregos_
                      </a>
                    </div>
                  </div>
                </aside>
              </div>
            </div>

            <nav
              aria-label="Outros artigos"
              className="mx-auto mt-16 grid max-w-6xl grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden"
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
          <article className="mx-auto w-full max-w-4xl">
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
            <section className="mt-16 w-full">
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
