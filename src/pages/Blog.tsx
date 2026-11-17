import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { COMPANY } from '@/config';
import { cn } from '@/utils';
import { getSupabaseClient } from '@/lib/supabase';
import {
  BLOG_ARTICLES,
  BLOG_DRAFTS,
  estimateReadTime,
  formatIsoDate,
} from '@/content/blog-posts';
import BlogPostPage from '@/pages/BlogPost';

/** Registro editorial vindo do banco (complementar ao catálogo local). */
type BlogListItem = {
  slug: string;
  title: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  content?: string | null;
};

/** Cartão unificado exibido na listagem (origem local ou Supabase). */
type BlogCard = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image?: string;
  imageAlt?: string;
  isLocal: boolean;
  /** Rascunho editorial: rota de preview, sem publicação nem indexação. */
  isDraft?: boolean;
};

function toImage(image?: string | null): string | undefined {
  if (!image) return undefined;
  if (/^https?:\/\//i.test(image)) return image;
  return image.startsWith('/') ? image : `/${image}`;
}

/**
 * Normaliza categoria para comparação em URL: minúsculas, sem acento e sem
 * espaços nas pontas. Assim `/blog?categoria=tendencias` e
 * `/blog?categoria=Tend%C3%AAncias` chegam ao mesmo recorte.
 */
function normalizeCategory(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

export default function Blog() {
  const { slug } = useParams<{ slug?: string }>();
  const [remotePosts, setRemotePosts] = useState<BlogListItem[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);

  // A listagem local é renderizada imediatamente; a consulta ao banco apenas
  // acrescenta publicações que ainda não existam no catálogo editorial local.
  useEffect(() => {
    if (slug) return;
    let cancelled = false;
    (async () => {
      setLoadingRemote(true);
      try {
        const supabase = getSupabaseClient();
        if (!supabase) {
          if (!cancelled) setRemotePosts([]);
          return;
        }
        const { data } = await supabase
          .from('blog_posts')
          .select(
            'slug,title,excerpt,cover_image_url,published_at,created_at,content',
          )
          .eq('status', 'published')
          .order('published_at', { ascending: false })
          .order('created_at', { ascending: false });
        if (!cancelled) {
          setRemotePosts(Array.isArray(data) ? (data as BlogListItem[]) : []);
        }
      } catch {
        // Falha de consulta não deve esconder o conteúdo editorial local.
        if (!cancelled) setRemotePosts([]);
      } finally {
        if (!cancelled) setLoadingRemote(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const cards = useMemo<BlogCard[]>(() => {
    const localSlugs = new Set(BLOG_ARTICLES.map((article) => article.slug));

    // Rascunhos ficam fora da listagem principal: são exibidos na seção
    // "Em preparação" e nunca no sitemap (blog-posts.json não os contém).
    const localCards: BlogCard[] = BLOG_ARTICLES.filter(
      (article) => article.status !== 'rascunho',
    ).map((article) => ({
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      category: article.category,
      date: article.date,
      readTime: article.readTime,
      // Arte editorial do kit bronze quando existir para o tema do artigo.
      image: toImage(article.cardImage || article.coverImage),
      imageAlt: article.imageAlt,
      isLocal: true,
    }));

    // Publicações do banco entram apenas se não houver artigo local com o mesmo
    // slug (o catálogo local é a fonte autoritativa para os slugs que publica).
    const remoteCards: BlogCard[] = remotePosts
      .filter((post) => post?.slug && !localSlugs.has(post.slug))
      .map((post) => ({
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt || '',
        // blog_posts não expõe categoria (coluna inexistente no schema);
        // publicações remotas usam rótulo neutro.
        category: 'Blog',
        date: String(post.published_at || post.created_at || '').slice(0, 10),
        readTime: estimateReadTime(post.content || post.excerpt),
        image: toImage(post.cover_image_url),
        isLocal: false,
      }));

    const all = [...localCards, ...remoteCards];

    // Ordem cronológica decrescente, sem depender de fuso horário.
    return all.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [remotePosts]);

  // Rascunhos editoriais em revisão: existem como preview navegável, mas não
  // são publicados, não entram em sitemap e não têm HTML prerenderizado.
  const draftCards = useMemo<BlogCard[]>(
    () =>
      BLOG_DRAFTS.map((article) => ({
        slug: article.slug,
        title: article.title,
        excerpt: article.excerpt,
        category: article.category,
        date: article.date,
        readTime: article.readTime,
        image: toImage(article.cardImage || article.coverImage),
        imageAlt: article.imageAlt,
        isLocal: true,
        isDraft: true,
      })),
    [],
  );

  /**
   * Filtro por categoria via `?categoria=` (ex.: `/blog?categoria=RH`).
   * Existe para que rodapÃ© e campanhas possam apontar para recortes reais da
   * listagem sem criar pÃ¡ginas duplicadas. Sem parÃ¢metro, nada muda.
   */
  const [searchParams] = useSearchParams();
  const requestedCategory = normalizeCategory(searchParams.get('categoria'));
  const categoriaParam = searchParams.get('categoria');
  const resultsRef = useRef<HTMLDivElement>(null);
  const didMountRef = useRef(false);

  const availableCategories = useMemo(() => {
    const found = new Set<string>();
    for (const card of cards) {
      if (card.category) found.add(card.category);
    }
    return Array.from(found);
  }, [cards]);

  const visibleCards = useMemo(() => {
    if (!requestedCategory) return cards;
    return cards.filter(
      (card) => normalizeCategory(card.category) === requestedCategory,
    );
  }, [cards, requestedCategory]);

  // Ao trocar de categoria (clique, voltar/avançar ou URL direta), posiciona a
  // área de resultados logo abaixo dos filtros, compensando a navbar fixa.
  // Não roda no primeiro paint para não forçar rolagem em visitas diretas sem
  // intenção de filtro; navegações subsequentes e links com ?categoria= sim.
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      if (!categoriaParam) return;
    }
    const el = resultsRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    // Aguarda o layout estabilizar (resultados/estado vazio já renderizados).
    requestAnimationFrame(() => {
      el.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });
  }, [categoriaParam]);

  if (slug) return <BlogPostPage />;

  return (
    <div className="min-h-screen">
      <SEO
        title={`Blog — ${COMPANY.name}`}
        description="Conteúdos sobre carreira, recrutamento, seleção e gestão de pessoas para candidatos e empresas."
        keywords={[
          'blog',
          'RH',
          'recrutamento',
          'seleção',
          'carreira',
          'currículo',
          'entrevista',
          'gestão de pessoas',
          COMPANY.name,
        ]}
        type="WebPage"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Blog', href: '/blog' },
        ]}
      />
      <Section className="pt-24 md:pt-32">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center"
          >
            <h1 className="text-foreground text-4xl font-extrabold tracking-tight sm:text-5xl">
              Blog
            </h1>
            <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg">
              Conteúdo prático sobre carreira, recrutamento, seleção e gestão de
              pessoas para candidatos e empresas.
            </p>
          </motion.div>

          {availableCategories.length > 1 && (
            <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
              <Link
                to="/blog"
                className={cn(
                  'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                  requestedCategory
                    ? 'bg-muted text-muted-foreground hover:text-foreground'
                    : 'bg-primary text-primary-foreground',
                )}
              >
                Todos
              </Link>
              {availableCategories.map((category) => {
                const active =
                  normalizeCategory(category) === requestedCategory;
                return (
                  <Link
                    key={category}
                    to={`/blog?categoria=${encodeURIComponent(category)}`}
                    className={cn(
                      'rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {category}
                  </Link>
                );
              })}
            </div>
          )}

          <div
            ref={resultsRef}
            className="scroll-mt-24 md:scroll-mt-28"
            aria-live="polite"
          >
            {visibleCards.length === 0 ? (
              <div className="border-border bg-surface-alt/40 mt-10 rounded-3xl border px-6 py-10 text-center">
                {requestedCategory ? (
                  <>
                    <h2 className="text-foreground text-xl font-semibold">
                      Em preparação
                    </h2>
                    <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
                      Ainda não há artigos publicados na categoria &quot;
                      {searchParams.get('categoria')}&quot;. Assim que houver
                      conteúdos aprovados, eles aparecerão aqui.
                    </p>
                  </>
                ) : (
                  <p className="text-muted-foreground">
                    {loadingRemote
                      ? 'Carregando artigos...'
                      : 'Novos artigos serão publicados em breve.'}
                  </p>
                )}
              </div>
            ) : (
              <motion.div
                key={categoriaParam ?? 'all'}
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {},
                  visible: { transition: { staggerChildren: 0.08 } },
                }}
                className="3xl:grid-cols-5 mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {visibleCards.map((post) => (
                  <motion.article
                    key={post.slug}
                    variants={{
                      hidden: { opacity: 0, y: 20 },
                      visible: { opacity: 1, y: 0 },
                    }}
                    className="card-base card-hover card-border-refined overflow-hidden rounded-3xl"
                  >
                    <Link to={`/blog/${post.slug}`} className="block h-full">
                      {post.image && (
                        <img
                          src={post.image}
                          alt={post.imageAlt || post.title}
                          className="aspect-video w-full rounded-t-3xl object-cover"
                          loading="lazy"
                          decoding="async"
                          width={600}
                          height={352}
                        />
                      )}
                      <div className="p-6">
                        <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                          {post.category && (
                            <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 font-medium">
                              {post.category}
                            </span>
                          )}
                          {post.date && (
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3.5 w-3.5" />
                              {formatIsoDate(post.date)}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {post.readTime}
                          </span>
                        </div>
                        <h2 className="text-foreground mt-4 text-xl font-bold">
                          {post.title}
                        </h2>
                        {post.excerpt && (
                          <p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
                            {post.excerpt}
                          </p>
                        )}
                        <div className="text-primary mt-6 inline-flex items-center text-sm font-medium">
                          Ler artigo <ArrowRight className="ml-1 h-4 w-4" />
                        </div>
                      </div>
                    </Link>
                  </motion.article>
                ))}
              </motion.div>
            )}
          </div>

          {!requestedCategory && draftCards.length > 0 && (
            <div className="mt-16">
              <h2 className="text-foreground text-2xl font-bold tracking-tight">
                Em preparação
              </h2>
              <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
                Conteúdos editoriais em revisão. As páginas existem para preview
                e não são publicadas nem indexadas até aprovação.
              </p>
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {draftCards.map((post) => (
                  <article
                    key={post.slug}
                    className="card-base card-hover card-border-refined overflow-hidden rounded-3xl"
                  >
                    <Link to={`/blog/${post.slug}`} className="block h-full">
                      {post.image && (
                        <img
                          src={post.image}
                          alt={post.imageAlt || post.title}
                          className="aspect-video w-full rounded-t-3xl object-cover"
                          loading="lazy"
                          decoding="async"
                          width={600}
                          height={352}
                        />
                      )}
                      <div className="p-6">
                        <div className="text-muted-foreground flex flex-wrap items-center gap-3 text-xs">
                          <span className="bg-muted text-foreground rounded-full px-2.5 py-1 font-medium">
                            Rascunho
                          </span>
                          {post.category && (
                            <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 font-medium">
                              {post.category}
                            </span>
                          )}
                          <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {post.readTime}
                          </span>
                        </div>
                        <h3 className="text-foreground mt-4 text-xl font-bold">
                          {post.title}
                        </h3>
                        {post.excerpt && (
                          <p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
                            {post.excerpt}
                          </p>
                        )}
                        <div className="text-primary mt-6 inline-flex items-center text-sm font-medium">
                          Ver preview <ArrowRight className="ml-1 h-4 w-4" />
                        </div>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            </div>
          )}

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mt-14 flex justify-center"
          >
            <Link to="/contato">
              <Button variant="secondary" size="lg">
                Sugerir tema <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
        </Container>
      </Section>
    </div>
  );
}
