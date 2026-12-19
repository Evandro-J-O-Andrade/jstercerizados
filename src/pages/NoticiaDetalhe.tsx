import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Calendar, ExternalLink } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { COMPANY } from '@/config';
import { formatIsoDate } from '@/content/blog-posts';
import { getNoticiaBySlug, type Noticia } from '@/content/noticias';

/**
 * Página individual de notícia (Jornal J&S).
 *
 * Conteúdo vem do CMS como texto: renderizado em parágrafos, sem
 * `dangerouslySetInnerHTML`. `NewsArticle` só é emitido quando a matéria existe
 * e está publicada.
 */
export default function NoticiaDetalhe() {
  const { slug } = useParams<{ slug: string }>();
  const [noticia, setNoticia] = useState<Noticia | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setCarregando(true);
    (async () => {
      const resultado = await getNoticiaBySlug(slug || '');
      if (!cancelled) setNoticia(resultado);
      if (!cancelled) setCarregando(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (carregando) {
    return (
      <div className="min-h-screen">
        <SEO title={`Notícia — ${COMPANY.name}`} noindex />
        <Section className="pt-32 pb-24">
          <Container>
            <p className="text-muted-foreground">Carregando notícia...</p>
          </Container>
        </Section>
      </div>
    );
  }

  if (!noticia) {
    return (
      <div className="min-h-screen">
        <SEO
          title={`Notícia não encontrada — ${COMPANY.name}`}
          description="A notícia solicitada não está disponível."
          noindex
        />
        <Section className="pt-32 pb-24">
          <Container>
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="text-foreground text-3xl font-bold tracking-tight">
                Notícia não encontrada
              </h1>
              <p className="text-muted-foreground mt-4 leading-relaxed">
                A matéria pode ter sido despublicada ou o endereço está
                incorreto.
              </p>
              <Link to="/noticias" className="mt-8 inline-block">
                <Button>
                  Ver todas as notícias <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </Container>
        </Section>
      </div>
    );
  }

  const paragrafos = noticia.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);
  const shareUrl = `https://jsempregos.com.br/noticias/${noticia.slug}`;

  return (
    <div className="min-h-screen">
      <SEO
        title={`${noticia.title} — ${COMPANY.name}`}
        description={noticia.excerpt || noticia.title}
        image={noticia.coverImage}
        type="Article"
        article={{
          headline: noticia.title,
          description: noticia.excerpt,
          image: noticia.coverImage,
          datePublished: noticia.publishedAt,
          dateModified: noticia.updatedAt || noticia.publishedAt,
          authorName: noticia.authorName || COMPANY.name,
          slug: noticia.slug,
          schemaType: 'NewsArticle',
          articleSection: noticia.editoria || undefined,
        }}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Notícias', href: '/noticias' },
          { label: noticia.title, href: `/noticias/${noticia.slug}` },
        ]}
      />

      <Section className="pt-24 md:pt-32">
        <Container>
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <article className="min-w-0">
              <Link
                to="/noticias"
                className="text-muted-foreground hover:text-primary mb-6 inline-flex items-center gap-2 text-sm font-medium transition-colors"
              >
                <ArrowLeft className="h-4 w-4" /> Voltar ao Jornal
              </Link>

              {noticia.coverImage ? (
                <div className="border-border bg-card overflow-hidden rounded-3xl border shadow-sm">
                  <img
                    src={noticia.coverImage}
                    alt={`Imagem da notícia: ${noticia.title}`}
                    className="h-[220px] w-full object-cover sm:h-[320px] lg:h-[400px]"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              ) : null}

              {noticia.editoria && (
                <span className="bg-primary/10 text-primary mt-6 inline-flex rounded-full px-3 py-1 text-xs font-semibold">
                  {noticia.editoria}
                </span>
              )}
              <h1 className="text-foreground mt-4 text-3xl font-extrabold tracking-tight md:text-4xl lg:text-5xl">
                {noticia.title}
              </h1>
              {noticia.excerpt && (
                <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
                  {noticia.excerpt}
                </p>
              )}

              <p className="text-muted-foreground mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" />
                  {formatIsoDate(noticia.publishedAt)}
                </span>
                {noticia.updatedAt &&
                  noticia.updatedAt !== noticia.publishedAt && (
                    <span>
                      atualizada em {formatIsoDate(noticia.updatedAt)}
                    </span>
                  )}
                {noticia.regiao && <span>{noticia.regiao}</span>}
                <span>{noticia.authorName || COMPANY.name}</span>
              </p>

              <div className="mt-10 max-w-3xl">
                {paragrafos.length === 0 ? (
                  <p className="text-muted-foreground leading-relaxed">
                    Matéria sem corpo textual publicado.
                  </p>
                ) : (
                  paragrafos.map((paragrafo, index) => (
                    <p
                      key={index}
                      className="text-foreground/90 mt-4 text-base leading-relaxed"
                    >
                      {paragrafo}
                    </p>
                  ))
                )}
              </div>

              {noticia.fonteNome && (
                <div className="card-base card-border-refined mt-10 rounded-2xl p-5">
                  <h2 className="text-foreground text-sm font-semibold">
                    Fonte
                  </h2>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {noticia.fonteNome}
                    {noticia.fonteUrl && (
                      <>
                        {' — '}
                        <a
                          href={noticia.fonteUrl}
                          target="_blank"
                          rel="noopener noreferrer nofollow"
                          className="text-primary inline-flex items-center gap-1 hover:underline"
                        >
                          fonte original
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </>
                    )}
                  </p>
                </div>
              )}

              <div className="mt-10">
                <p className="text-muted-foreground mb-2 text-xs font-semibold">
                  Compartilhar
                </p>
                <div className="flex flex-wrap gap-2">
                  <a
                    href={`https://wa.me/?text=${encodeURIComponent(noticia.title + ' ' + shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-border hover:border-primary rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  >
                    WhatsApp
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-border hover:border-primary rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  >
                    LinkedIn
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(noticia.title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="border-border hover:border-primary rounded-lg border px-3 py-1.5 text-xs font-semibold"
                  >
                    X
                  </a>
                </div>
              </div>

              <div className="mt-10 flex flex-wrap gap-3">
                <Link to="/vagas/">
                  <Button variant="secondary">
                    Ver vagas <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/cursos">
                  <Button variant="secondary">
                    Cursos <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/noticias">
                  <Button>
                    Todas as notícias <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </article>

            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-6">
                <div className="border-border bg-card rounded-2xl border p-5">
                  <h2 className="text-foreground text-sm font-semibold">
                    Navegação
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm">
                    <li>
                      <Link
                        to="/noticias"
                        className="text-primary hover:underline"
                      >
                        Jornal J&amp;S
                      </Link>
                    </li>
                    <li>
                      <Link to="/blog" className="text-primary hover:underline">
                        Blog e guias
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/vagas/"
                        className="text-primary hover:underline"
                      >
                        Vagas
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/cursos"
                        className="text-primary hover:underline"
                      >
                        Cursos
                      </Link>
                    </li>
                    <li>
                      <Link
                        to="/empresas/conteudos"
                        className="text-primary hover:underline"
                      >
                        Conteúdos para empresas
                      </Link>
                    </li>
                  </ul>
                </div>
                <div className="border-border bg-card rounded-2xl border p-5">
                  <h2 className="text-foreground text-sm font-semibold">
                    Siga a J&amp;S
                  </h2>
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
        </Container>
      </Section>
    </div>
  );
}
