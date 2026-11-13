import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Link, useParams } from 'react-router-dom';
import { Calendar, Clock, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { COMPANY } from '@/config';
import { getSupabaseClient } from '@/lib/supabase';
import { BLOG_ARTICLES, estimateReadTime, formatIsoDate } from '@/content/blog-posts';
import BlogPostPage from '@/pages/BlogPost';

/** Registro editorial vindo do banco (complementar ao catÃ¡logo local). */
type BlogListItem = {
  slug: string;
  title: string;
  excerpt?: string | null;
  cover_image_url?: string | null;
  published_at?: string | null;
  created_at?: string | null;
  content?: string | null;
};

/** CartÃ£o unificado exibido na listagem (origem local ou Supabase). */
type BlogCard = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image?: string;
  isLocal: boolean;
};

function toImage(image?: string | null): string | undefined {
  if (!image) return undefined;
  if (/^https?:\/\//i.test(image)) return image;
  return image.startsWith('/') ? image : `/${image}`;
}

export default function Blog() {
  const { slug } = useParams<{ slug?: string }>();
  const [remotePosts, setRemotePosts] = useState<BlogListItem[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);

  // A listagem local Ã© renderizada imediatamente; a consulta ao banco apenas
  // acrescenta publicaÃ§Ãµes que ainda nÃ£o existam no catÃ¡logo editorial local.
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
        // Falha de consulta nÃ£o deve esconder o conteÃºdo editorial local.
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

    const localCards: BlogCard[] = BLOG_ARTICLES.map((article) => ({
      slug: article.slug,
      title: article.title,
      excerpt: article.excerpt,
      category: article.category,
      date: article.date,
      readTime: article.readTime,
      isLocal: true,
    }));

    // PublicaÃ§Ãµes do banco entram apenas se nÃ£o houver artigo local com o mesmo
    // slug (o catÃ¡logo local Ã© a fonte autoritativa para os slugs que publica).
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

    // Ordem cronolÃ³gica decrescente, sem depender de fuso horÃ¡rio.
    return all.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [remotePosts]);

  if (slug) return <BlogPostPage />;

  return (
    <div className="min-h-screen">
      <SEO
        title={`Blog â€” ${COMPANY.name}`}
        description="ConteÃºdos sobre carreira, recrutamento, seleÃ§Ã£o e gestÃ£o de pessoas para candidatos e empresas."
        keywords={[
          'blog',
          'RH',
          'recrutamento',
          'seleÃ§Ã£o',
          'carreira',
          'currÃ­culo',
          'entrevista',
          'gestÃ£o de pessoas',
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
              ConteÃºdo prÃ¡tico sobre carreira, recrutamento, seleÃ§Ã£o e gestÃ£o de
              pessoas para candidatos e empresas.
            </p>
          </motion.div>

          {cards.length === 0 ? (
            <div className="mt-14 text-center">
              <p className="text-muted-foreground">
                {loadingRemote
                  ? 'Carregando artigos...'
                  : 'Novos artigos serÃ£o publicados em breve.'}
              </p>
            </div>
          ) : (
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              variants={{
                hidden: {},
                visible: { transition: { staggerChildren: 0.08 } },
              }}
              className="3xl:grid-cols-5 mt-14 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {cards.map((post) => (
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
                        alt={post.title}
                        className="h-44 w-full object-cover"
                        loading="lazy"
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

