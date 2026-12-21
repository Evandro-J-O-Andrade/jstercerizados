import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { COMPANY } from '@/config';
import { EditorialDetailHero } from '@/components/editorial/EditorialDetailHero';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import {
  getCursoConceito,
  getCursoPublicadoBySlug,
  type CursoPublicado,
} from '@/content/cursos';

/**
 * Detalhe de curso (conceito editorial / preview).
 *
 * Página servida com `noindex`: não emite schema `Course` enquanto não houver
 * formação real publicada. Quando houver curso publicado, deve usar dados reais
 * do Supabase — nunca os conceitos editoriais.
 */
export default function CursoDetalhe() {
  const { slug } = useParams<{ slug: string }>();
  const curso = getCursoConceito(slug);
  const [publicado, setPublicado] = useState<CursoPublicado | null>(null);
  const [carregandoPublicado, setCarregandoPublicado] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setCarregandoPublicado(true);
    setPublicado(null);
    getCursoPublicadoBySlug(slug)
      .then((resultado) => {
        if (!cancelled) {
          setPublicado(resultado);
          setCarregandoPublicado(false);
        }
      })
      .catch(() => {
        if (!cancelled) setCarregandoPublicado(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (publicado) {
    const publishedHero = publicado.bannerImage || publicado.coverImage;
    return (
      <div className="min-h-screen">
        <SEO
          title={`${publicado.title} — ${COMPANY.name}`}
          description={publicado.summary || publicado.title}
          image={publicado.coverImage}
          imageAlt={publicado.imageAlt}
          keywords={[
            publicado.title,
            'qualificação profissional',
            COMPANY.name,
          ]}
          type="WebPage"
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Cursos', href: '/cursos' },
            { label: publicado.title, href: `/cursos/${publicado.slug}` },
          ]}
        />
        <Section className="pt-20 pb-16 sm:pb-20 lg:pb-24">
          <Container>
            <EditorialDetailHero
              title={publicado.title}
              description={publicado.summary}
              backHref="/cursos"
              backLabel="Voltar para cursos"
              media={
                publishedHero
                  ? {
                      src: publishedHero,
                      alt: publicado.imageAlt || publicado.title,
                    }
                  : undefined
              }
            />
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
              <article className="min-w-0">
                {/* Sem schema Course: o registro público expõe apenas
                    slug/título/resumo; modalidade, carga horária ou
                    certificado só entram quando existirem no cadastro real. */}
                <div className="mt-12 flex flex-wrap gap-3">
                  <Link to="/cursos">
                    <Button variant="secondary">
                      Ver todas as áreas <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                  <Link to="/contato">
                    <Button>
                      Falar com a J&amp;S{' '}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </article>
              <aside className="hidden lg:block">
                <div className="sticky top-24 space-y-6">
                  <div className="border-border bg-card rounded-2xl border p-5">
                    <h2 className="text-foreground text-sm font-semibold">
                      Conteúdos relacionados
                    </h2>
                    <ul className="mt-3 space-y-2 text-sm">
                      <li>
                        <Link
                          to="/blog"
                          className="text-primary hover:underline"
                        >
                          Blog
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
                    </ul>
                  </div>
                </div>
              </aside>
            </div>
          </Container>
        </Section>
      </div>
    );
  }

  if (carregandoPublicado) {
    return (
      <div className="min-h-screen">
        <SEO
          title={`Cursos — ${COMPANY.name}`}
          description="Carregando curso publicado."
          noindex
        />
        <Section className="pt-32 pb-24">
          <Container>
            <p
              className="text-muted-foreground text-center text-sm"
              role="status"
            >
              Carregando curso…
            </p>
          </Container>
        </Section>
      </div>
    );
  }

  if (!curso) {
    return (
      <div className="min-h-screen">
        <SEO
          title={`Curso não encontrado — ${COMPANY.name}`}
          description="A página solicitada não corresponde a um curso disponível."
          noindex
        />
        <Section className="pt-32 pb-24">
          <Container>
            <div className="mx-auto max-w-2xl text-center">
              <h1 className="text-foreground text-3xl font-bold tracking-tight">
                Conteúdo não encontrado
              </h1>
              <p className="text-muted-foreground mt-4 leading-relaxed">
                O curso solicitado não está disponível. Veja a lista completa de
                áreas de qualificação em acompanhamento.
              </p>
              <Link to="/cursos" className="mt-8 inline-block">
                <Button>
                  Voltar para cursos <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </Container>
        </Section>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SEO
        title={`${curso.title} — ${COMPANY.name}`}
        description={curso.summary}
        image={curso.coverImage}
        imageAlt={curso.imageAlt}
        keywords={[curso.title, 'qualificação profissional', COMPANY.name]}
        type="WebPage"
        noindex
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Cursos', href: '/cursos' },
          { label: curso.title, href: `/cursos/${curso.slug}` },
        ]}
      />

      <Section className="pt-20 pb-16 sm:pb-20 lg:pb-24">
        <Container>
          <EditorialDetailHero
            title={curso.title}
            description={curso.summary}
            backHref="/cursos"
            backLabel="Voltar para cursos"
            eyebrow="Qualificação profissional"
            media={
              curso.bannerImage || curso.coverImage
                ? {
                    src: curso.bannerImage || curso.coverImage,
                    alt: curso.imageAlt,
                  }
                : undefined
            }
            notice={
              <p className="bg-muted text-foreground flex items-start gap-2 rounded-xl px-4 py-3 text-sm leading-relaxed">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  <strong className="font-semibold">Em preparação.</strong> Não
                  há turma, matrícula, preço, carga horária ou certificado
                  disponível.
                </span>
              </p>
            }
          />
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <article className="min-w-0">
              <h2
                id="conteudo-previsto"
                className="text-foreground scroll-mt-28 text-2xl font-bold tracking-tight"
              >
                Conteúdo previsto
              </h2>
              <ul className="mt-6 space-y-3">
                {curso.program.map((item) => (
                  <li key={item} className="flex gap-3">
                    <CheckCircle2 className="text-primary mt-0.5 h-5 w-5 shrink-0" />
                    <span className="text-foreground/90 leading-relaxed">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>

              {curso.insideImage && (
                <figure className="border-border bg-card mt-10 overflow-hidden rounded-2xl border">
                  <img
                    src={curso.insideImage}
                    alt={curso.insideAlt || curso.imageAlt}
                    className="h-auto w-full object-contain"
                    loading="lazy"
                    decoding="async"
                  />
                </figure>
              )}

              {curso.gallery && curso.gallery.length > 0 && (
                <section className="mt-12" aria-label="Galeria de qualificação">
                  <h2 className="text-foreground text-2xl font-bold tracking-tight">
                    Galeria
                  </h2>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {curso.gallery.map((image) => (
                      <figure
                        key={image.src}
                        className="border-border bg-card overflow-hidden rounded-2xl border"
                      >
                        <ResponsiveMedia
                          src={image.src}
                          alt={image.alt}
                          ratio="banner"
                          fit="contain"
                          widths={[]}
                        />
                      </figure>
                    ))}
                  </div>
                </section>
              )}

              <h2 className="text-foreground mt-12 text-2xl font-bold tracking-tight">
                Antes de publicar e ofertar
              </h2>
              <p className="text-foreground/90 mt-4 leading-relaxed">
                Para virar oferta real, a formação precisa ter autoria, ementa,
                carga horária, instrutor, modalidade, avaliação, regras de
                certificado e política de pagamento definidos. Só então os dados
                aparecem no catálogo.
              </p>
              <p className="text-foreground/90 mt-4 leading-relaxed">
                O acesso às aulas e materiais é sempre autorizado pelo servidor,
                a partir de matrícula real — nunca por estado do frontend.
                Tutoriais internos do sistema (AVA), quando existirem, são
                distintos de cursos profissionais.
              </p>

              <div className="mt-12 flex flex-wrap gap-3">
                <Link to="/cursos">
                  <Button variant="secondary">
                    Ver todas as áreas <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/vagas/">
                  <Button variant="secondary">
                    Vagas relacionadas <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
                <Link to="/contato">
                  <Button>
                    Falar com a J&amp;S <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </div>
            </article>

            <aside className="hidden lg:block">
              <div className="sticky top-24 space-y-6">
                <div className="border-border bg-card rounded-2xl border p-5">
                  <h2 className="text-foreground text-sm font-semibold">
                    Conteúdos relacionados
                  </h2>
                  <ul className="mt-3 space-y-2 text-sm">
                    <li>
                      <Link
                        to="/blog?categoria=Cursos"
                        className="text-primary hover:underline"
                      >
                        Guias de qualificação
                      </Link>
                    </li>
                    <li>
                      <Link to="/blog" className="text-primary hover:underline">
                        Blog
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
