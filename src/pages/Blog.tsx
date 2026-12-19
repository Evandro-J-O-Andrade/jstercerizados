import { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { SEO } from '@/components/ui/SEO';
import { COMPANY } from '@/config';
import { getSupabaseClient } from '@/lib/supabase';
import { BLOG_ARTICLES, BLOG_DRAFTS_PUBLIC_META } from '@/content/blog-posts';
import {
  buildBlogCards,
  type BlogArticleCard as BlogCard,
  type CmsBlogCardSource,
} from '@/content/blog-cards';
import BlogPostPage from '@/pages/BlogPost';
import JSEEditorialPortal, {
  type JSEArticle,
  type JSECourse,
} from '@/components/editorial/JSEEditorialPortal';
import { BLOG_EDITORIAL_TOPICS } from '@/components/editorial/editorial-topics';

/** Registro editorial vindo do banco (complementar ao catálogo local). */
type BlogListItem = CmsBlogCardSource;

function toImage(image?: string | null): string | undefined {
  if (!image) return undefined;
  if (/^https?:\/\//i.test(image)) return image;
  return image.startsWith('/') ? image : `/${image}`;
}

function toIsoDate(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  const clean = String(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(clean) ? `${clean}T12:00:00Z` : undefined;
}

export default function Blog() {
  const { slug } = useParams<{ slug?: string }>();
  const [searchParams] = useSearchParams();
  const requestedCategory = searchParams.get('categoria') || 'all';
  const [remotePosts, setRemotePosts] = useState<BlogListItem[]>([]);
  const [loadingRemote, setLoadingRemote] = useState(false);
  const [remoteSourceAvailable, setRemoteSourceAvailable] = useState(false);

  useEffect(() => {
    if (slug) return;
    let cancelled = false;
    (async () => {
      setLoadingRemote(true);
      setRemoteSourceAvailable(false);
      try {
        const supabase = getSupabaseClient();
        if (!supabase) {
          if (!cancelled) {
            setRemotePosts([]);
            setRemoteSourceAvailable(false);
          }
          return;
        }
        const query = supabase
          .from('blog_posts')
          .select(
            'slug,title,excerpt,cover_image_url,published_at,created_at,content,content_kind',
          )
          .eq('status', 'PUBLISHED')
          .order('published_at', { ascending: false })
          .order('created_at', { ascending: false });
        let { data, error } = await query;
        if (error && /content_kind/i.test(error.message || '')) {
          const fallback = await supabase
            .from('blog_posts')
            .select(
              'slug,title,excerpt,cover_image_url,published_at,created_at,content',
            )
            .eq('status', 'PUBLISHED')
            .order('published_at', { ascending: false })
            .order('created_at', { ascending: false });
          data = (fallback.data || []).map((post) => ({
            ...post,
            content_kind: 'ARTICLE',
          }));
          error = fallback.error;
        }
        if (error) throw error;
        const { data: categoryRows, error: categoryError } = await supabase
          .from('blog_categories')
          .select('id')
          .eq('active', true)
          .limit(1);
        if (!cancelled) {
          setRemotePosts(Array.isArray(data) ? (data as BlogListItem[]) : []);
          // Before the first CMS import, the genuine local catalogue remains
          // the source. Active CMS categories mark that editorial migration as
          // initialized, so an empty published result then stays empty.
          setRemoteSourceAvailable(
            (Array.isArray(data) && data.length > 0) ||
              (!categoryError &&
                Array.isArray(categoryRows) &&
                categoryRows.length > 0),
          );
        }
      } catch {
        if (!cancelled) {
          setRemotePosts([]);
          setRemoteSourceAvailable(false);
        }
      } finally {
        if (!cancelled) setLoadingRemote(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const cards = useMemo<BlogCard[]>(() => {
    return buildBlogCards(BLOG_ARTICLES, remotePosts, remoteSourceAvailable)
      .map((card) => ({ ...card, image: toImage(card.image) }))
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  }, [remotePosts, remoteSourceAvailable]);

  const articles: JSEArticle[] = useMemo(
    () =>
      cards.map((card) => ({
        id: card.slug,
        title: card.title,
        slug: card.slug,
        excerpt: card.excerpt,
        category: card.category || 'Blog',
        media: card.image
          ? { src: card.image, alt: card.imageAlt || card.title }
          : undefined,
        publishedAt: toIsoDate(card.date),
        readingMinutes: Number.parseInt(card.readTime, 10) || undefined,
        href: `/blog/${card.slug}`,
      })),
    [cards],
  );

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

      <JSEEditorialPortal
        hero={{
          eyebrow: 'Conteúdo J&S Empregos',
          title: 'Carreira, vagas, cursos e conteúdo profissional',
          description:
            'Dicas práticas, orientação profissional e informações para quem busca emprego e para empresas que querem contratar com clareza.',
          media: {
            src: '/images/blog/banner-hero-institucional.webp',
            alt: 'Profissionais em ambiente corporativo',
            objectPosition: 'center 35%',
          },
          action: { label: 'Ver oportunidades', href: '/vagas/' },
        }}
        journal={{
          eyebrow: 'Jornal J&S',
          title: 'Jornal J&S Empregos',
          description:
            'Notícias e análises do mercado de trabalho, com leitura útil para candidatos e empresas.',
          media: {
            src: '/images/blog/mercado-de-trabalho/capa.webp',
            alt: 'Leitura de notícias e tendências do mercado de trabalho',
            objectPosition: 'center 30%',
          },
          action: { label: 'Acessar Jornal', href: '/noticias' },
        }}
        topics={BLOG_EDITORIAL_TOPICS}
        articles={articles}
        courses={[] as JSECourse[]}
        socials={[
          {
            type: 'instagram',
            label: 'Instagram J&S Empregos',
            href: 'https://www.instagram.com/jsempregos_/',
          },
          {
            type: 'linkedin',
            label: 'LinkedIn J&S Empregos',
            href: 'https://www.linkedin.com',
          },
          {
            type: 'facebook',
            label: 'Facebook J&S Empregos',
            href: 'https://www.facebook.com',
          },
          {
            type: 'whatsapp',
            label: 'WhatsApp J&S Empregos',
            href: 'https://wa.me/5511970468387',
          },
        ]}
        loading={loadingRemote}
        blogHref="/blog"
        coursesHref="/cursos"
        journalHref="/noticias"
        initialCategory={requestedCategory}
      />

      {BLOG_DRAFTS_PUBLIC_META.length > 0 && (
        <section className="jse-ep" aria-label="Conteúdos em preparação">
          <div className="jse-ep__container">
            <div className="jse-ep__section">
              <div className="jse-ep__section-heading">
                <h2>Em preparação</h2>
                <span className="jse-ep__heading-rule" aria-hidden="true" />
              </div>
              <p className="jse-ep__empty" style={{ marginBottom: 16 }}>
                Temas editoriais em revisão. Os conteúdos não estão publicados
                nem disponíveis para acesso público até aprovação.
              </p>
              <div className="jse-ep__course-grid" role="list">
                {BLOG_DRAFTS_PUBLIC_META.map((item, index) => (
                  <article
                    key={`${item.category}-${index}`}
                    className="jse-ep__course"
                    role="listitem"
                    aria-label={`Tema em preparação: ${item.title}`}
                  >
                    <div className="jse-ep__course-copy">
                      <span>Em revisão · {item.category}</span>
                      <h3>{item.title}</h3>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
