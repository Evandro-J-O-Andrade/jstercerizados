import { useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  ClipboardList,
  Facebook,
  GraduationCap,
  Instagram,
  Linkedin,
  MapPin,
  Megaphone,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { SEO_PAGES } from '@/config/seoPages';
import { Container } from '@/components/common/Container';
import { ErrorState } from '@/components/fallback/ErrorState';
import { EmptyState } from '@/components/fallback/EmptyState';
import { PageLoader } from '@/components/ui/PageLoader';
import { usePublicJobsAsVagas } from '@/hooks/useJobs';
import { VacancyCard } from '@/components/vagas/VacancyCard';
import {
  inferVacancyCategory,
  type VacancyCategory,
} from '@/components/vagas/vacancyVisual';
import { VACANCY_PORTAL_BANNER } from '@/components/vagas/vacancyPhotos';
import { BLOG_ARTICLES } from '@/content/blog-posts';
import { COMPANY, SOCIAL_LINKS } from '@/config';
import { PUBLIC_PRIMARY_ACTIONS } from '@/config/publicNavigation';
import '@/components/editorial/jse-editorial-portal.css';
import '@/components/vagas/vacancy-portal.css';
import type { Vaga } from '@/types/common';

interface VagasFilters {
  searchTerm: string;
  cidade: string;
  tipoContrato: string;
  modalidade: string;
  categoria: VacancyCategory | '';
}

const CATEGORY_LABELS: Record<VacancyCategory, string> = {
  administrativo: 'Administrativo e financeiro',
  atendimento: 'Atendimento e comercial',
  facilities: 'Limpeza e conservação',
  gestao: 'Gestão e liderança',
  industria: 'Indústria e produção',
  logistica: 'Logística e estoque',
  portaria: 'Portaria e controle de acesso',
  rh: 'Recursos humanos',
  tecnologia: 'Tecnologia',
  geral: 'Outras oportunidades',
};

const CONTRACT_LABELS: Record<string, string> = {
  CLT: 'CLT',
  ESTAGIO: 'Estágio',
  TEMPORARIO: 'Temporário',
  TERCEIRIZADO: 'Terceirizado',
};

const MODALITY_LABELS: Record<string, string> = {
  PRESENCIAL: 'Presencial',
  HIBRIDO: 'Híbrido',
  REMOTO: 'Remoto',
};

function categoryOf(vaga: Vaga): VacancyCategory {
  return inferVacancyCategory(vaga.titulo, vaga.area);
}

function filterVagas(list: Vaga[], filters: VagasFilters): Vaga[] {
  let result = list;
  const search = filters.searchTerm.trim().toLowerCase();

  if (search) {
    result = result.filter(
      (v) =>
        v.titulo?.toLowerCase().includes(search) ||
        v.empresa?.toLowerCase().includes(search) ||
        v.descricao?.toLowerCase().includes(search) ||
        v.area?.toLowerCase().includes(search),
    );
  }
  if (filters.cidade.trim()) {
    const cidade = filters.cidade.trim().toLowerCase();
    result = result.filter((v) => v.cidade?.toLowerCase().includes(cidade));
  }
  if (filters.tipoContrato) {
    result = result.filter((v) => v.tipoContrato === filters.tipoContrato);
  }
  if (filters.modalidade) {
    result = result.filter((v) => v.modalidade === filters.modalidade);
  }
  if (filters.categoria) {
    result = result.filter((v) => categoryOf(v) === filters.categoria);
  }
  return result;
}

const PROCESS_STEPS = [
  'Candidate-se pela vaga ou envie seu currículo ao banco de talentos.',
  'Nossa equipe confere o perfil e as informações de contato.',
  'Você é convidado para a entrevista e recebe as orientações.',
  'Aprovado o perfil, a J&S encaminha a candidatura à empresa contratante.',
];

export default function Vagas() {
  const { jobs: dbJobs, isLoading, error, refetch } = usePublicJobsAsVagas();
  const [filters, setFilters] = useState<VagasFilters>({
    searchTerm: '',
    cidade: '',
    tipoContrato: '',
    modalidade: '',
    categoria: '',
  });
  const [sortOrder, setSortOrder] = useState<'recentes' | 'antigas'>(
    'recentes',
  );
  const navigate = useNavigate();
  const resultsRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const hasAnyFilter = Boolean(
    filters.searchTerm ||
    filters.cidade ||
    filters.tipoContrato ||
    filters.modalidade ||
    filters.categoria,
  );

  const vagas = useMemo(() => {
    const timestamp = (vaga: Vaga) => {
      const value = Date.parse(
        vaga.dataPublicacao || vaga.data_publicacao || '',
      );
      return Number.isNaN(value) ? 0 : value;
    };
    return [...filterVagas(dbJobs, filters)].sort((a, b) =>
      sortOrder === 'recentes'
        ? timestamp(b) - timestamp(a)
        : timestamp(a) - timestamp(b),
    );
  }, [dbJobs, filters, sortOrder]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<VacancyCategory, number>();
    for (const vaga of dbJobs) {
      const key = categoryOf(vaga);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return counts;
  }, [dbJobs]);

  const featured = useMemo(
    () => (hasAnyFilter ? [] : dbJobs.slice(0, 3)),
    [dbJobs, hasAnyFilter],
  );

  const recentArticles = useMemo(
    () =>
      BLOG_ARTICLES.filter((article) => article.status !== 'rascunho').slice(
        0,
        3,
      ),
    [],
  );

  const update = <K extends keyof VagasFilters>(
    key: K,
    value: VagasFilters[K],
  ) => setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () =>
    setFilters({
      searchTerm: '',
      cidade: '',
      tipoContrato: '',
      modalidade: '',
      categoria: '',
    });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="jse-vp">
      <Section className="pt-3 pb-0 sm:pt-4 sm:pb-0 lg:pt-4 lg:pb-0">
        <Container>
          <SEO
            title={SEO_PAGES['/vagas'].title}
            description={SEO_PAGES['/vagas'].description}
            keywords={SEO_PAGES['/vagas'].keywords}
            image={VACANCY_PORTAL_BANNER}
            breadcrumbs={[
              { label: 'Home', href: '/' },
              { label: 'Vagas', href: '/vagas/' },
            ]}
            type="WebPage"
          />

          <section
            className="jse-public-hero jse-vp__hero"
            aria-labelledby="vagas-hero-title"
          >
            <div className="jse-vp__hero-media">
              <img
                src={VACANCY_PORTAL_BANNER}
                alt="Profissionais trabalhando em ambiente industrial e administrativo"
                width={1600}
                height={900}
                decoding="async"
                fetchPriority="high"
              />
            </div>
            <div className="jse-vp__hero-overlay" aria-hidden="true" />
            <div className="jse-vp__hero-content">
              <span className="jse-vp__eyebrow">
                <Sparkles aria-hidden="true" size={14} />
                Oportunidades J&amp;S · {COMPANY.name}
              </span>
              <h1 id="vagas-hero-title">
                Seu talento encontra novas oportunidades
              </h1>
              <p>
                Oportunidades publicadas pela J&amp;S Empregos em indústria,
                logística, facilities, atendimento e áreas administrativas.
                Busque por cargo, cidade ou modalidade e candidate-se.
              </p>

              <div className="jse-vp__hero-actions">
                <button
                  type="button"
                  className="jse-vp__button jse-vp__button--primary"
                  onClick={() => {
                    const field = searchInputRef.current;
                    field?.focus({ preventScroll: true });
                    field?.scrollIntoView({
                      behavior: 'smooth',
                      block: 'center',
                    });
                  }}
                >
                  <Search aria-hidden="true" size={16} />
                  Buscar vagas
                </button>
                <Link
                  className="jse-vp__button jse-vp__button--ghost"
                  to={PUBLIC_PRIMARY_ACTIONS.cadastrarCurriculo}
                >
                  Cadastrar currículo
                  <ArrowRight aria-hidden="true" size={16} />
                </Link>
              </div>
            </div>
          </section>

          {/*
           * A barra de busca fica em faixa própria abaixo da fotografia.
           * Sobrepor os campos ao banner prejudica leitura e esconde a imagem.
           */}
          <div className="jse-vp__search-band">
            <form
              className="jse-vp__search"
              role="search"
              onSubmit={handleSubmit}
              aria-label="Buscar vagas"
            >
              <label className="jse-vp__sr-only" htmlFor="vagas-busca">
                Cargo, palavra-chave ou empresa
              </label>
              <input
                id="vagas-busca"
                ref={searchInputRef}
                type="search"
                placeholder="Cargo, palavra-chave ou empresa"
                value={filters.searchTerm}
                onChange={(e) => update('searchTerm', e.target.value)}
              />

              <label className="jse-vp__sr-only" htmlFor="vagas-cidade">
                Cidade
              </label>
              <input
                id="vagas-cidade"
                type="text"
                placeholder="Localização"
                value={filters.cidade}
                onChange={(e) => update('cidade', e.target.value)}
              />

              <label className="jse-vp__sr-only" htmlFor="vagas-categoria">
                Área de atuação
              </label>
              <select
                id="vagas-categoria"
                value={filters.categoria}
                onChange={(e) =>
                  update('categoria', e.target.value as VacancyCategory | '')
                }
              >
                <option value="">Todas as áreas</option>
                {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <label className="jse-vp__sr-only" htmlFor="vagas-contrato">
                Tipo de contrato
              </label>
              <select
                id="vagas-contrato"
                value={filters.tipoContrato}
                onChange={(e) => update('tipoContrato', e.target.value)}
              >
                <option value="">Todos os contratos</option>
                {Object.entries(CONTRACT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <label className="jse-vp__sr-only" htmlFor="vagas-modalidade">
                Modalidade
              </label>
              <select
                id="vagas-modalidade"
                value={filters.modalidade}
                onChange={(e) => update('modalidade', e.target.value)}
              >
                <option value="">Todas as modalidades</option>
                {Object.entries(MODALITY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>

              <button type="submit">
                <Search aria-hidden="true" size={16} />
                Filtrar
              </button>
            </form>
          </div>

          <div className="jse-vp__layout">
            <div className="jse-vp__main">
              {!isLoading && !error && featured.length > 0 && (
                <section aria-labelledby="vagas-destaque">
                  <div className="jse-vp__section-heading">
                    <h2 id="vagas-destaque">
                      <Sparkles aria-hidden="true" />
                      Vagas em destaque
                    </h2>
                  </div>
                  <div className="jse-vp__grid jse-vp__grid--featured">
                    {featured.map((vaga) => (
                      <VacancyCard key={`destaque-${vaga.id}`} vaga={vaga} />
                    ))}
                  </div>
                </section>
              )}

              <div className="jse-vp__section-heading jse-vp__all-heading">
                <h2>Todas as vagas</h2>
              </div>
              <div
                className="jse-vp__results-bar"
                ref={resultsRef}
                id="resultados"
              >
                <p aria-live="polite">
                  {isLoading ? (
                    'Carregando oportunidades…'
                  ) : error ? (
                    'Não foi possível carregar as vagas agora.'
                  ) : (
                    <>
                      <strong>{vagas.length}</strong>{' '}
                      {vagas.length === 1
                        ? 'oportunidade encontrada'
                        : 'oportunidades encontradas'}
                    </>
                  )}
                </p>
                <label>
                  Ordenar por{' '}
                  <select
                    value={sortOrder}
                    onChange={(event) =>
                      setSortOrder(event.target.value as 'recentes' | 'antigas')
                    }
                  >
                    <option value="recentes">Mais recentes</option>
                    <option value="antigas">Mais antigas</option>
                  </select>
                </label>
                {hasAnyFilter && (
                  <button
                    type="button"
                    className="jse-vp__button jse-vp__button--outline"
                    onClick={clearFilters}
                  >
                    Limpar filtros
                  </button>
                )}
              </div>

              {isLoading ? (
                <PageLoader />
              ) : error ? (
                <ErrorState
                  title="Erro ao carregar vagas"
                  message={error}
                  onRetry={refetch}
                  onBack={() => navigate('/vagas/')}
                />
              ) : vagas.length === 0 ? (
                <EmptyState
                  title="Nenhuma vaga com esses filtros"
                  description={
                    hasAnyFilter
                      ? 'Ajuste a busca ou limpe os filtros para ver todas as oportunidades.'
                      : 'Não encontramos vagas disponíveis neste momento. Cadastre seu currículo para ser considerado em novas seleções.'
                  }
                  actionLabel={
                    hasAnyFilter ? 'Limpar filtros' : 'Cadastrar currículo'
                  }
                  onAction={hasAnyFilter ? clearFilters : undefined}
                />
              ) : (
                <section aria-label="Lista de vagas publicadas">
                  <div className="jse-vp__grid">
                    {vagas.map((vaga) => (
                      <VacancyCard key={vaga.id} vaga={vaga} />
                    ))}
                  </div>
                </section>
              )}
            </div>

            <aside
              className="jse-vp__aside"
              aria-label="Apoio à busca de vagas"
            >
              <section className="jse-vp__panel">
                <h2>
                  <Users aria-hidden="true" />
                  Banco de talentos
                </h2>
                <p>
                  Não encontrou a vaga certa agora? Cadastre seu perfil e
                  currículo para participar de próximas seleções.
                </p>
                <Link
                  className="jse-vp__button jse-vp__button--primary"
                  to="/trabalhe-conosco"
                >
                  Cadastrar currículo
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </section>

              <section className="jse-vp__panel">
                <h2>
                  <Megaphone aria-hidden="true" />
                  Para empresas
                </h2>
                <p>
                  É empresa e quer publicar uma oportunidade com a{' '}
                  {COMPANY.name}? O anúncio passa por conferência antes de
                  entrar no portal.
                </p>
                <Link
                  className="jse-vp__button jse-vp__button--outline"
                  to="/empresas/divulgar-vaga"
                >
                  Divulgar vaga
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </section>

              {recentArticles.length > 0 && (
                <section className="jse-vp__panel">
                  <h2>
                    <BriefcaseBusiness aria-hidden="true" />
                    Conteúdos de carreira
                  </h2>
                  {recentArticles.map((article) => (
                    <Link
                      key={article.slug}
                      className="jse-vp__blog-link"
                      to={`/blog/${article.slug}`}
                    >
                      <small>{article.category}</small>
                      <strong>{article.title}</strong>
                    </Link>
                  ))}
                </section>
              )}

              <section className="jse-vp__panel">
                <h2>
                  <GraduationCap aria-hidden="true" />
                  Cursos e qualificação
                </h2>
                <p>
                  Formações publicadas pela {COMPANY.name} para quem quer
                  ampliar o currículo antes da próxima seleção.
                </p>
                <Link
                  className="jse-vp__button jse-vp__button--outline"
                  to="/cursos"
                >
                  Ver cursos
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </section>

              <section className="jse-vp__panel">
                <h2>
                  <Users aria-hidden="true" />
                  Acompanhe a J&S
                </h2>
                <div className="jse-vp__share">
                  <a
                    href={SOCIAL_LINKS.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Instagram aria-hidden="true" size={14} />
                    Instagram
                  </a>
                  <a
                    href={SOCIAL_LINKS.facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Facebook aria-hidden="true" size={14} />
                    Facebook
                  </a>
                  <a
                    href={SOCIAL_LINKS.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Linkedin aria-hidden="true" size={14} />
                    LinkedIn
                  </a>
                </div>
              </section>

              <section className="jse-vp__panel">
                <h2>
                  <MapPin aria-hidden="true" />
                  Atendimento
                </h2>
                <p>
                  Fale com a equipe da {COMPANY.name} para dúvidas sobre o
                  processo seletivo.
                </p>
                <Link
                  className="jse-vp__button jse-vp__button--outline"
                  to="/contato"
                >
                  Entrar em contato
                  <ArrowRight aria-hidden="true" size={14} />
                </Link>
              </section>
              <section className="jse-vp__panel">
                <h2>
                  <CheckCircle2 aria-hidden="true" />
                  Como funciona
                </h2>
                <ol className="jse-vp__steps">
                  {PROCESS_STEPS.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </section>

              {categoryCounts.size > 0 && (
                <section className="jse-vp__panel">
                  <h2>
                    <ClipboardList aria-hidden="true" />
                    Áreas de atuação
                  </h2>
                  <button
                    type="button"
                    className="jse-vp__category"
                    aria-pressed={filters.categoria === ''}
                    onClick={() => update('categoria', '')}
                  >
                    Todas as áreas
                    <span>{dbJobs.length}</span>
                  </button>
                  {[...categoryCounts.entries()]
                    .sort((a, b) => b[1] - a[1])
                    .map(([category, count]) => (
                      <button
                        key={category}
                        type="button"
                        className="jse-vp__category"
                        aria-pressed={filters.categoria === category}
                        onClick={() => update('categoria', category)}
                      >
                        {CATEGORY_LABELS[category]}
                        <span>{count}</span>
                      </button>
                    ))}
                </section>
              )}
            </aside>
          </div>
        </Container>
      </Section>
    </div>
  );
}
