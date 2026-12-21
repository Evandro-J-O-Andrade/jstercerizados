import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, GraduationCap, Wrench } from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { COMPANY } from '@/config';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import {
  getUnpublishedCourseConcepts,
  listarCursosPublicados,
  type CatalogoResultado,
} from '@/content/cursos';

/**
 * Catálogo público de cursos.
 *
 * O Supabase é a fonte da verdade: só existe oferta comercial quando há registro
 * publicado em `courses`. Conceitos editoriais aparecem como "em preparação" —
 * sem preço, carga horária, certificado ou matrícula fictícios.
 */
export default function Cursos() {
  const [catalogo, setCatalogo] = useState<CatalogoResultado>({
    status: 'vazio',
    cursos: [],
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const resultado = await listarCursosPublicados();
      if (!cancelled) setCatalogo(resultado);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen">
      <SEO
        title={`Cursos e qualificação — ${COMPANY.name}`}
        description="Conheça as áreas de qualificação profissional acompanhadas pela J&S Empregos: portaria, recepção, limpeza e conservação, facilities e informática básica."
        keywords={[
          'cursos',
          'qualificação profissional',
          'capacitação',
          'portaria',
          'recepção',
          'facilities',
          'informática básica',
          COMPANY.name,
        ]}
        type="WebPage"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Cursos', href: '/cursos' },
        ]}
      />

      <Section className="pt-20 pb-12 md:pt-24">
        <Container>
          <div className="border-border bg-card overflow-hidden rounded-3xl border shadow-sm">
            <div className="jse-public-hero jse-public-hero-media">
              <ResponsiveMedia
                src="/images/blog/banner-hero-institucional.webp"
                alt="Profissionais em qualificação — Cursos J&S Empregos"
                ratio="auto"
                focalX="center"
                focalY="40%"
                fit="cover"
                className="jse-public-hero-media__image"
                loading="eager"
                decoding="async"
                priority
              />
              <div className="jse-public-hero-media__overlay from-background/95 via-background/60 bg-gradient-to-r to-transparent" />
              <div className="jse-public-hero-media__content flex max-w-3xl flex-col justify-end p-6 sm:p-10">
                <span className="bg-primary/90 text-primary-foreground inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
                  <GraduationCap className="h-4 w-4" />
                  Qualificação profissional
                </span>
                <h1 className="text-foreground mt-4 text-3xl font-extrabold tracking-tight md:text-4xl lg:text-5xl">
                  Cursos e capacitação
                </h1>
                <p className="text-foreground/90 mt-3 max-w-2xl text-sm leading-relaxed sm:text-base">
                  Áreas de qualificação ligadas à operação de serviços,
                  portaria, facilities e atendimento. O catálogo exibe formações
                  realmente publicadas; conteúdos em desenvolvimento aparecem
                  como “em preparação”, sem oferta comercial fictícia.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to="/vagas/"
                    className="bg-primary text-primary-foreground inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold hover:opacity-90"
                  >
                    Ver vagas <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                  <Link
                    to="/blog"
                    className="border-border bg-background/80 hover:border-primary inline-flex items-center rounded-lg border px-4 py-2 text-sm font-semibold"
                  >
                    Conteúdos do blog
                  </Link>
                </div>
              </div>
            </div>
          </div>

          <div className="mx-auto mt-12 grid w-full grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="min-w-0">
              {catalogo.status === 'ok' && (
                <section>
                  <h2 className="text-foreground text-2xl font-bold tracking-tight">
                    Cursos disponíveis
                  </h2>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    Formações publicadas com informações reais de conteúdo e
                    inscrição, conforme cadastro.
                  </p>
                  <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                    {catalogo.cursos.map((curso) => (
                      <article
                        key={curso.slug}
                        className="card-base card-hover card-border-refined overflow-hidden rounded-3xl"
                      >
                        <Link
                          to={`/cursos/${curso.slug}`}
                          className="block h-full"
                        >
                          {curso.coverImage && (
                            <ResponsiveMedia
                              src={curso.coverImage}
                              alt={
                                curso.imageAlt || `Capa do curso ${curso.title}`
                              }
                              ratio="banner"
                              fit="contain"
                              widths={[]}
                              className="w-full"
                              loading="lazy"
                              decoding="async"
                            />
                          )}
                          <div className="p-6">
                            <h3 className="text-foreground text-xl font-bold">
                              {curso.title}
                            </h3>
                            {curso.summary && (
                              <p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
                                {curso.summary}
                              </p>
                            )}
                            <div className="text-primary mt-6 inline-flex items-center text-sm font-medium">
                              Ver detalhes{' '}
                              <ArrowRight className="ml-1 h-4 w-4" />
                            </div>
                          </div>
                        </Link>
                      </article>
                    ))}
                  </div>
                </section>
              )}

              {catalogo.status !== 'ok' && (
                <div className="card-base card-border-refined rounded-3xl p-8 text-center">
                  <BookOpen className="text-muted-foreground mx-auto h-10 w-10" />
                  <h2 className="text-foreground mt-4 text-xl font-bold">
                    Nenhuma formação publicada no momento
                  </h2>
                  <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
                    A grade de cursos está em estruturação. Assim que houver
                    turmas publicadas, elas aparecem aqui com informações reais
                    de conteúdo, modalidade e inscrição.
                  </p>
                  <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
                    Não exibimos preços, carga horária ou certificados de cursos
                    que ainda não existem.
                  </p>
                  {catalogo.status === 'indisponivel' && (
                    <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-xs">
                      Consulta ao catálogo indisponível no momento.
                    </p>
                  )}
                </div>
              )}

              <section className="mt-14">
                <h2 className="text-foreground text-2xl font-bold tracking-tight">
                  Em preparação
                </h2>
                <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-relaxed">
                  Temas em desenvolvimento editorial. As páginas existem para
                  apresentar o conteúdo previsto e não representam turma aberta,
                  matrícula ou certificação. Tutoriais internos do sistema
                  (AVA), quando aplicável, são distintos de cursos
                  profissionais.
                </p>
                <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
                  {getUnpublishedCourseConcepts(catalogo.cursos).map(
                    (curso) => (
                      <article
                        key={curso.slug}
                        className="card-base card-hover card-border-refined overflow-hidden rounded-3xl"
                      >
                        <Link
                          to={`/cursos/${curso.slug}`}
                          className="block h-full"
                        >
                          <ResponsiveMedia
                            src={curso.cardImage}
                            alt={curso.imageAlt}
                            ratio="banner"
                            fit="contain"
                            widths={[]}
                            className="w-full"
                            loading="lazy"
                            decoding="async"
                          />
                          <div className="p-6">
                            <span className="bg-muted text-foreground rounded-full px-2.5 py-1 text-xs font-medium">
                              Em preparação
                            </span>
                            <h3 className="text-foreground mt-4 text-xl font-bold">
                              {curso.title}
                            </h3>
                            <p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
                              {curso.summary}
                            </p>
                            <div className="text-primary mt-6 inline-flex items-center text-sm font-medium">
                              Ver conteúdo previsto{' '}
                              <ArrowRight className="ml-1 h-4 w-4" />
                            </div>
                          </div>
                        </Link>
                      </article>
                    ),
                  )}
                </div>
              </section>

              <div className="mt-14 flex flex-wrap gap-4">
                <Link to="/vagas/">
                  <Button variant="secondary" size="lg">
                    <Wrench className="mr-2 h-5 w-5" />
                    Ver vagas abertas
                  </Button>
                </Link>
                <Link to="/contato">
                  <Button size="lg">
                    Falar com a J&amp;S <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>

            <aside className="space-y-6">
              <div className="card-base card-border-refined rounded-2xl p-6">
                <h2 className="text-foreground text-sm font-semibold">
                  Áreas de qualificação
                </h2>
                <ul className="text-muted-foreground mt-3 space-y-2 text-sm">
                  <li>Portaria e controle de acesso</li>
                  <li>Recepção e atendimento</li>
                  <li>Limpeza e conservação</li>
                  <li>Facilities e operações</li>
                  <li>Informática básica</li>
                </ul>
              </div>
              <div className="card-base card-border-refined rounded-2xl p-6">
                <h2 className="text-foreground text-sm font-semibold">
                  Conteúdos relacionados
                </h2>
                <ul className="mt-3 space-y-2 text-sm">
                  <li>
                    <Link to="/blog" className="text-primary hover:underline">
                      Blog e guias de carreira
                    </Link>
                  </li>
                  <li>
                    <Link to="/vagas/" className="text-primary hover:underline">
                      Vagas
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
              <div className="card-base card-border-refined rounded-2xl p-6">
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
            </aside>
          </div>
        </Container>
      </Section>
    </div>
  );
}
