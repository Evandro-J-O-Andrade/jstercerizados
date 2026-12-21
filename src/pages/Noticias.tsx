import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Globe,
  Newspaper,
  Search,
} from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { Container } from '@/components/common/Container';
import { SEO } from '@/components/ui/SEO';
import { Button } from '@/components/ui/Button';
import { COMPANY } from '@/config';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';
import { formatIsoDate } from '@/content/blog-posts';
import {
  EDITORIAS,
  REGIOES,
  listarNoticias,
  type NoticiasResultado,
  type Noticia,
} from '@/content/noticias';
import {
  listarNoticiasExternas,
  type NoticiaExterna,
} from '@/content/noticias-externas';

/**
 * Portal do Jornal J&S — notícias e insights do mercado de trabalho.
 *
 * Reutiliza o CMS (`blog_posts`) sem criar módulo concorrente: a editoria é a
 * classificação editorial do conteúdo. Sem notícia publicada, a página mostra
 * estado vazio honesto — nunca manchete fictícia.
 *
 * Seção "Notícias de outras fontes": adaptador real (`noticias-externas.ts`)
 * de Agência Brasil (RSS) e GDELT DOC 2.0 (gratuitos, sem chave), com timeout,
 * cache em memória, deduplicação e sanitização. Nenhum conteúdo externo é
 * inventado ou republicado integralmente; sem fonte disponível, exibe estado
 * honesto e o conteúdo próprio continua acessível.
 */
export default function Noticias() {
  const [estado, setEstado] = useState<NoticiasResultado>({
    status: 'vazio',
    noticias: [],
  });
  const [editoria, setEditoria] = useState<string>('todas');
  const [regiao, setRegiao] = useState<string>('todas');
  const [busca, setBusca] = useState('');
  const [externas, setExternas] = useState<NoticiaExterna[]>([]);
  const [carregandoExternas, setCarregandoExternas] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const resultado = await listarNoticias();
      if (!cancelled) setEstado(resultado);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    listarNoticiasExternas()
      .then((itens) => {
        if (!cancelled) setExternas(itens);
      })
      .catch(() => {
        if (!cancelled) setExternas([]);
      })
      .finally(() => {
        if (!cancelled) setCarregandoExternas(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtradas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return estado.noticias.filter((n) => {
      if (editoria !== 'todas' && n.editoria !== editoria) return false;
      if (regiao !== 'todas' && n.regiao !== regiao) return false;
      if (!termo) return true;
      return (
        n.title.toLowerCase().includes(termo) ||
        n.excerpt.toLowerCase().includes(termo)
      );
    });
  }, [estado.noticias, editoria, regiao, busca]);

  const manchete: Noticia | undefined = filtradas[0];
  const demais = filtradas.slice(1);

  return (
    <div className="min-h-screen">
      <SEO
        title={`Jornal — notícias e mercado de trabalho — ${COMPANY.name}`}
        description="Notícias e análises sobre emprego, recrutamento, empresas, facilities e qualificação profissional no Alto Tietê e região."
        keywords={[
          'notícias de emprego',
          'mercado de trabalho',
          'recrutamento',
          'facilities',
          'qualificação profissional',
          'Alto Tietê',
          COMPANY.name,
        ]}
        type="WebPage"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Notícias', href: '/noticias' },
        ]}
      />

      <Section className="pt-20 pb-12 md:pt-24">
        <Container>
          <div className="border-border bg-card overflow-hidden rounded-3xl border shadow-sm">
            <div className="jse-public-hero jse-public-hero-media">
              <ResponsiveMedia
                src="/images/blog/banner-hero-institucional.webp"
                alt="Profissionais em ambiente corporativo — Jornal J&S Empregos"
                ratio="auto"
                focalX="center"
                focalY="35%"
                fit="contain"
                widths={[]}
                className="jse-public-hero-media__image"
                loading="eager"
                decoding="async"
                priority
              />
              <div className="jse-public-hero-media__overlay from-background/95 via-background/60 bg-gradient-to-r to-transparent" />
              <div className="jse-public-hero-media__content flex max-w-3xl flex-col justify-end p-6 sm:p-10">
                <span className="bg-primary/90 text-primary-foreground inline-flex w-fit items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold">
                  <Newspaper className="h-4 w-4" />
                  Jornal J&amp;S Empregos
                </span>
                <h1 className="text-foreground mt-4 text-3xl font-extrabold tracking-tight md:text-4xl lg:text-5xl">
                  Notícias e mercado de trabalho
                </h1>
                <p className="text-foreground/90 mt-3 max-w-2xl text-sm leading-relaxed sm:text-base">
                  Informação verificada sobre emprego, empresas, recursos
                  humanos, facilities e qualificação — com leitura prática para
                  candidatos e para quem contrata.
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <Link
                    to="/blog"
                    className="bg-primary text-primary-foreground inline-flex items-center rounded-lg px-4 py-2 text-sm font-semibold hover:opacity-90"
                  >
                    Ver blog <ArrowRight className="ml-1 h-4 w-4" />
                  </Link>
                  <Link
                    to="/cursos"
                    className="border-border bg-background/80 hover:border-primary inline-flex items-center rounded-lg border px-4 py-2 text-sm font-semibold"
                  >
                    Cursos
                  </Link>
                  <a
                    href="#noticias-externas"
                    className="border-border bg-background/80 hover:border-primary inline-flex items-center rounded-lg border px-4 py-2 text-sm font-semibold"
                  >
                    Explorar mais notícias
                  </a>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <Search className="text-muted-foreground h-4 w-4" />
                  <span className="sr-only">Buscar notícias</span>
                  <input
                    type="search"
                    value={busca}
                    onChange={(e) => setBusca(e.target.value)}
                    placeholder="Buscar notícia"
                    className="border-border bg-background rounded-lg border px-3 py-1.5 text-sm"
                  />
                </label>
                <select
                  aria-label="Filtrar por editoria"
                  value={editoria}
                  onChange={(e) => setEditoria(e.target.value)}
                  className="border-border bg-background rounded-lg border px-3 py-1.5 text-sm"
                >
                  <option value="todas">Todas as editorias</option>
                  {EDITORIAS.map((e) => (
                    <option key={e} value={e}>
                      {e}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filtrar por região"
                  value={regiao}
                  onChange={(e) => setRegiao(e.target.value)}
                  className="border-border bg-background rounded-lg border px-3 py-1.5 text-sm"
                >
                  <option value="todas">Todas as regiões</option>
                  {REGIOES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <h2 className="text-foreground mt-10 text-2xl font-bold tracking-tight">
                Jornal J&amp;S — matérias próprias
              </h2>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                Publicações editoriais do CMS, apuradas e aprovadas, com fonte e
                data identificadas.
              </p>

              {estado.status === 'vazio' && (
                <div className="card-base card-border-refined mt-6 rounded-3xl p-8 text-center">
                  <Newspaper className="text-muted-foreground mx-auto h-10 w-10" />
                  <h3 className="text-foreground mt-4 text-xl font-bold">
                    Nenhuma notícia publicada no momento
                  </h3>
                  <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
                    O Jornal está em estruturação editorial. As matérias entram
                    aqui depois de apuradas e aprovadas, com fonte e data
                    identificadas.
                  </p>
                  <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
                    Enquanto isso, veja as vagas publicadas e os conteúdos de
                    carreira já disponíveis.
                  </p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    <Link to="/vagas/">
                      <Button size="sm">Ver vagas</Button>
                    </Link>
                    <Link to="/blog">
                      <Button size="sm" variant="secondary">
                        Ir para o blog
                      </Button>
                    </Link>
                  </div>
                </div>
              )}

              {estado.status === 'indisponivel' && (
                <div className="card-base card-border-refined mt-6 rounded-3xl p-8 text-center">
                  <h3 className="text-foreground text-xl font-bold">
                    Conteúdo temporariamente indisponível
                  </h3>
                  <p className="text-muted-foreground mx-auto mt-3 max-w-2xl text-sm leading-relaxed">
                    Não foi possível carregar as notícias agora. Isso não
                    significa que não existam matérias publicadas.
                  </p>
                </div>
              )}

              {estado.status === 'ok' && (
                <>
                  {manchete ? (
                    <article className="card-base card-border-refined mt-6 overflow-hidden rounded-3xl">
                      <Link to={`/noticias/${manchete.slug}`} className="block">
                        {manchete.coverImage && (
                          <ResponsiveMedia
                            src={manchete.coverImage}
                            alt={`Capa da notícia: ${manchete.title}`}
                            ratio="banner"
                            fit="contain"
                            widths={[]}
                            className="w-full"
                            loading="eager"
                            decoding="async"
                            priority
                          />
                        )}
                        <div className="p-6 md:p-8">
                          <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-medium">
                            {manchete.editoria || 'Manchete'}
                          </span>
                          <h3 className="text-foreground mt-4 text-2xl font-bold md:text-3xl">
                            {manchete.title}
                          </h3>
                          {manchete.excerpt && (
                            <p className="text-muted-foreground mt-3 leading-relaxed">
                              {manchete.excerpt}
                            </p>
                          )}
                          <p className="text-muted-foreground mt-4 flex flex-wrap items-center gap-2 text-xs">
                            <Calendar className="h-3.5 w-3.5" />
                            {formatIsoDate(manchete.publishedAt)}
                            {manchete.regiao ? ` · ${manchete.regiao}` : ''}
                            {manchete.fonteNome
                              ? ` · Fonte: ${manchete.fonteNome}`
                              : ''}
                          </p>
                        </div>
                      </Link>
                    </article>
                  ) : (
                    <p className="text-muted-foreground mt-6 text-sm">
                      Nenhuma notícia corresponde aos filtros selecionados.
                    </p>
                  )}

                  {demais.length > 0 && (
                    <>
                      <h3 className="text-foreground mt-12 text-xl font-bold tracking-tight">
                        Últimas notícias
                      </h3>
                      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
                        {demais.map((n) => (
                          <article
                            key={n.slug}
                            className="card-base card-hover card-border-refined overflow-hidden rounded-3xl"
                          >
                            <Link
                              to={`/noticias/${n.slug}`}
                              className="block h-full"
                            >
                              {n.coverImage && (
                                <ResponsiveMedia
                                  src={n.coverImage}
                                  alt={`Capa da notícia: ${n.title}`}
                                  ratio="banner"
                                  fit="contain"
                                  widths={[]}
                                  className="w-full"
                                  loading="lazy"
                                  decoding="async"
                                />
                              )}
                              <div className="p-6">
                                {n.editoria && (
                                  <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 text-xs font-medium">
                                    {n.editoria}
                                  </span>
                                )}
                                <h4 className="text-foreground mt-4 text-xl font-bold">
                                  {n.title}
                                </h4>
                                {n.excerpt && (
                                  <p className="text-muted-foreground mt-3 line-clamp-3 text-sm leading-relaxed">
                                    {n.excerpt}
                                  </p>
                                )}
                                <p className="text-muted-foreground mt-4 flex items-center gap-2 text-xs">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {formatIsoDate(n.publishedAt)}
                                </p>
                              </div>
                            </Link>
                          </article>
                        ))}
                      </div>
                    </>
                  )}
                </>
              )}

              <section
                id="noticias-externas"
                className="border-border bg-card mt-14 scroll-mt-24 rounded-3xl border p-6 md:p-8"
                aria-labelledby="titulo-noticias-externas"
              >
                <div className="flex items-start gap-3">
                  <Globe className="text-primary mt-0.5 h-6 w-6 shrink-0" />
                  <div>
                    <h2
                      id="titulo-noticias-externas"
                      className="text-foreground text-2xl font-bold tracking-tight"
                    >
                      Notícias de outras fontes
                    </h2>
                    <p className="text-muted-foreground mt-2 max-w-3xl text-sm leading-relaxed">
                      Curadoria automática de publicações externas sobre mercado
                      de trabalho, emprego, economia e qualificação — sempre com
                      identificação do veículo original e link para leitura na
                      origem. Fontes (gratuitas, sem chave):{' '}
                      <strong>Agência Brasil (RSS)</strong> e{' '}
                      <strong>GDELT DOC 2.0</strong>. Nada aqui é autoria da
                      J&amp;S: são notícias de terceiros, creditadas e linkadas.
                    </p>
                  </div>
                </div>

                {carregandoExternas ? (
                  <p
                    className="text-muted-foreground mt-6 text-sm"
                    role="status"
                  >
                    Buscando notícias em outras fontes…
                  </p>
                ) : externas.length > 0 ? (
                  <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
                    {externas.map((item) => (
                      <article
                        key={item.id}
                        className="border-border bg-background/60 flex min-w-0 flex-col rounded-2xl border p-5"
                      >
                        <p className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="bg-primary/10 text-primary rounded-full px-2.5 py-1 font-medium">
                            {item.category}
                          </span>
                          <span className="text-muted-foreground">
                            {item.provider}
                          </span>
                        </p>
                        <h3 className="text-foreground mt-3 text-base leading-snug font-bold">
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="hover:text-primary transition-colors"
                          >
                            {item.title}
                          </a>
                        </h3>
                        {item.summary && (
                          <p className="text-muted-foreground mt-2 line-clamp-3 text-sm leading-relaxed">
                            {item.summary}
                          </p>
                        )}
                        <p className="text-muted-foreground mt-4 flex flex-wrap items-center gap-2 text-xs">
                          {item.publishedAt && (
                            <>
                              <Calendar className="h-3.5 w-3.5" />
                              {formatIsoDate(item.publishedAt)}
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>
                            Fonte: {item.sourceName} ({item.sourceDomain})
                          </span>
                        </p>
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary mt-4 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                        >
                          Ler notícia na origem
                          <ExternalLink
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                        </a>
                      </article>
                    ))}
                  </div>
                ) : (
                  <div className="border-border/70 bg-background/60 mt-6 rounded-2xl border p-5">
                    <h3 className="text-foreground font-semibold">
                      Nenhuma notícia externa disponível no momento
                    </h3>
                    <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                      As fontes externas não responderam agora ou não trouxeram
                      itens recentes sobre mercado de trabalho. Nenhuma manchete
                      é inventada: quando houver itens realmente obtidos, cada
                      card mostrará título, fonte original, data, resumo
                      permitido e o link
                      <span className="text-foreground font-medium">
                        {' '}
                        “Ler notícia na origem”
                      </span>
                      . Não republicamos artigos completos nem imagens de
                      terceiros sem autorização.
                    </p>
                    <ul className="text-muted-foreground mt-4 list-disc space-y-1 pl-5 text-sm">
                      <li>
                        Conteúdo próprio do Jornal J&amp;S permanece separado
                        das fontes externas.
                      </li>
                      <li>Sem links, resumos ou fontes inventadas.</li>
                    </ul>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <Link
                    to="/blog"
                    className="border-border hover:border-primary inline-flex items-center rounded-lg border px-4 py-2 text-sm font-semibold"
                  >
                    Ler guias no Blog
                  </Link>
                  <Link
                    to="/vagas/"
                    className="border-border hover:border-primary inline-flex items-center rounded-lg border px-4 py-2 text-sm font-semibold"
                  >
                    Ver vagas publicadas
                  </Link>
                </div>
              </section>
            </div>

            <aside className="space-y-6">
              <div className="card-base card-border-refined rounded-2xl p-6">
                <h2 className="text-foreground text-sm font-semibold">
                  Editorias e atalhos
                </h2>
                <ul className="text-muted-foreground mt-4 space-y-2 text-sm">
                  <li>
                    <Link to="/vagas/" className="text-primary hover:underline">
                      Vagas publicadas
                    </Link>
                  </li>
                  <li>
                    <Link
                      to="/servicos"
                      className="text-primary hover:underline"
                    >
                      Serviços para empresas
                    </Link>
                  </li>
                  <li>
                    <Link to="/cursos" className="text-primary hover:underline">
                      Cursos e qualificação
                    </Link>
                  </li>
                  <li>
                    <Link to="/blog" className="text-primary hover:underline">
                      Guias e artigos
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
                  Sua empresa está contratando?
                </h2>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  Divulgue a vaga e alcance candidatos da região.
                </p>
                <Link
                  to="/empresas/divulgar-vaga"
                  className="mt-4 inline-block"
                >
                  <Button size="sm">
                    Divulgar vaga <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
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
