import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  DollarSign,
  Hourglass,
  Linkedin,
  MapPin,
  MessageCircle,
  Share2,
  Sparkles,
} from 'lucide-react';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { Section } from '@/components/sections/Section';
import { JobApplicationForm } from '@/components/forms/JobApplicationForm';
import { JobApplicationWhatsAppFallback } from '@/components/forms/JobApplicationWhatsAppFallback';
import { JobCompanyReference } from '@/components/vagas/JobCompanyReference';
import { buildJobMeta } from '@/seo/job-seo.mjs';
import { NotFoundState } from '@/components/fallback/NotFoundState';
import { ErrorState } from '@/components/fallback/ErrorState';
import { PageLoader } from '@/components/ui/PageLoader';
import {
  usePublicJobBySlugAsVaga,
  usePublicJobsAsVagas,
} from '@/hooks/useJobs';
import { getSupabaseClient } from '@/lib/supabase';
import { APP_CONFIG, COMPANY } from '@/config';
import { useAuth } from '@/contexts/AuthContext';
import {
  FALLBACK_BY_PURPOSE,
  categoryLabel,
  inferVacancyCategory,
  resolveVacancyGallery,
  resolveVacancyVisual,
} from '@/components/vagas/vacancyVisual';
import { BLOG_ARTICLES } from '@/content/blog-posts';
import { buildJobWhatsAppShareUrl } from '@/utils/job-whatsapp';
import { canonicalizePublicJobSlug } from '@/utils/job-slug-alias';
import '@/components/editorial/jse-editorial-portal.css';
import '@/components/vagas/vacancy-portal.css';

const CONTRATO_LABELS: Record<string, string> = {
  CLT: 'CLT',
  ESTAGIO: 'Estágio',
  TEMPORARIO: 'Temporário',
  FREELA: 'Freelance',
  TERCEIRIZADO: 'Terceirizado',
  CD: 'C/D',
};

const MODALIDADE_LABELS: Record<string, string> = {
  PRESENCIAL: 'Presencial',
  HIBRIDO: 'Híbrido',
  REMOTO: 'Remoto',
};

const NIVEL_LABELS: Record<string, string> = {
  ESTAGIO: 'Estágio',
  JUNIOR: 'Júnior',
  PLENO: 'Pleno',
  SENIOR: 'Sênior',
  MASTER: 'Master',
  LIDERANCA: 'Liderança',
};

function formatDate(iso: string | undefined): string | null {
  if (!iso) return null;
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return null;
  }
}

function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export default function VagaDetalhe() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    job: vaga,
    isLoading,
    isNotFound,
    error,
    refetch,
  } = usePublicJobBySlugAsVaga(slug);
  const { jobs: publicJobs } = usePublicJobsAsVagas({ limit: 12 });
  const [copied, setCopied] = useState(false);
  const { isAuthenticated } = useAuth();

  useEffect(() => {
    if (!slug) return;
    const canonicalSlug = canonicalizePublicJobSlug(slug);
    if (canonicalSlug !== slug) {
      navigate(`/vagas/${canonicalSlug}`, { replace: true });
    }
  }, [navigate, slug]);

  // Redireciona slugs antigos para o novo endereço da vaga
  useEffect(() => {
    if (!slug || !isNotFound || isLoading) return;

    let cancelled = false;
    (async () => {
      try {
        const supabase = getSupabaseClient();
        if (!supabase) return;

        const { data, error } = await supabase
          .from('job_slug_redirects')
          .select('new_slug')
          .eq('old_slug', slug)
          .maybeSingle();

        if (cancelled) return;

        if (!error && data?.new_slug) {
          navigate(`/vagas/${data.new_slug}`, { replace: true });
        }
      } catch {
        // Não bloqueia o fluxo se a consulta falhar
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, isNotFound, isLoading, navigate]);

  const relatedJobs = useMemo(() => {
    if (!vaga) return [];
    const category = inferVacancyCategory(vaga.titulo, vaga.area);
    const candidates = publicJobs.filter((job) => job.id !== vaga.id);
    const sameCategory = candidates.filter(
      (job) => inferVacancyCategory(job.titulo, job.area) === category,
    );
    const sameCity = candidates.filter(
      (job) =>
        job.cidade &&
        vaga.cidade &&
        job.cidade.toLowerCase() === vaga.cidade.toLowerCase() &&
        !sameCategory.includes(job),
    );
    return [...sameCategory, ...sameCity].slice(0, 3);
  }, [publicJobs, vaga]);

  const recentArticles = useMemo(
    () =>
      BLOG_ARTICLES.filter((article) => article.status !== 'rascunho').slice(
        0,
        2,
      ),
    [],
  );

  if (isLoading) {
    return (
      <div className="jse-vp">
        <Section className="pt-24 pb-0 md:pt-32">
          <Container>
            <PageLoader />
          </Container>
        </Section>
      </div>
    );
  }

  if (!vaga || isNotFound) {
    // `error` != null significa falha de consulta (rede, RLS, PostgREST), não
    // ausência da vaga. Nesse caso não afirmamos "vaga não encontrada":
    // oferecemos nova tentativa e preservamos a URL canônica para o visitante.
    if (error) {
      return (
        <div className="jse-vp">
          <SEO
            title={`Vaga indisponível — ${COMPANY.name}`}
            description="Não foi possível carregar esta vaga agora."
            noindex
          />
          <Section className="pt-24 pb-0 md:pt-32">
            <Container>
              <ErrorState
                title="Não foi possível carregar a vaga"
                message={
                  'Houve uma falha ao consultar os dados desta oportunidade. Ela pode continuar existindo — tente novamente em instantes.'
                }
                onRetry={refetch}
                onBack={() => navigate('/vagas')}
                backLabel="Ver todas as vagas"
                supportText="Se o problema persistir, entre em contato com o suporte."
              />
            </Container>
          </Section>
        </div>
      );
    }

    return (
      <div className="jse-vp">
        <Section className="pt-24 pb-0 md:pt-32">
          <Container>
            <NotFoundState
              title="Vaga não encontrada"
              message="A vaga que você está procurando não existe, foi preenchida ou encerrou o prazo de candidatura."
              backLabel="Ver todas as vagas"
              onBack={() => navigate('/vagas')}
            />
          </Container>
        </Section>
      </div>
    );
  }

  const publishedAtLabel = formatDate(vaga.dataPublicacao);
  const expiresAtLabel = formatDate(vaga.expiresAt);
  const qtyVagas =
    typeof vaga.vagas === 'number' && vaga.vagas > 1
      ? `${vaga.vagas} vagas`
      : null;
  const nivelLabel = vaga.nivel ? NIVEL_LABELS[vaga.nivel] : null;
  const contractLabel = vaga.tipoContrato
    ? CONTRATO_LABELS[vaga.tipoContrato] || vaga.tipoContrato
    : null;
  const modalityLabel = vaga.modalidade
    ? MODALIDADE_LABELS[vaga.modalidade] || vaga.modalidade
    : null;
  const salaryDisplay =
    vaga.salarioMin != null
      ? `${formatCurrency(vaga.salarioMin)}${
          vaga.salarioTipo === 'hora' ? ' / hora' : ' / mês'
        }${
          vaga.salarioTipo !== 'hora' &&
          vaga.salarioMax != null &&
          vaga.salarioMax !== vaga.salarioMin
            ? ' – ' + formatCurrency(vaga.salarioMax)
            : ''
        }`
      : (vaga.salarioTexto ?? null);

  const visual = resolveVacancyVisual({
    title: vaga.titulo,
    slug: vaga.slug,
    area: vaga.area,
    jobImageUrl: vaga.imagemUrl,
    companyLogoUrl: vaga.empresaLogo,
    companyName: vaga.empresa,
    confidential: !vaga.empresa,
    companyLogoAuthorized: vaga.empresaLogoAutorizado,
  });

  /*
   * Galeria "Conheça o ambiente de trabalho": acervo ilustrativo aprovado da
   * profissão. Categoria sem acervo devolve lista vazia e a seção não existe.
   */
  const gallery = resolveVacancyGallery({
    slug: vaga.slug,
    category: visual.category,
  });

  const employmentTypeMap: Record<string, string> = {
    CLT: 'FULL_TIME',
    ESTAGIO: 'INTERN',
    TEMPORARIO: 'TEMPORARY',
    FREELA: 'CONTRACTOR',
    TERCEIRIZADO: 'CONTRACTOR',
    CD: 'CONTRACTOR',
  };

  const jobMeta = buildJobMeta({
    title: vaga.titulo,
    city: vaga.cidade,
    state: vaga.estado,
    brand: COMPANY.name,
  });

  const shareUrl =
    typeof window !== 'undefined'
      ? window.location.href
      : `https://jsempregos.com.br/vagas/${vaga.slug}`;
  const companyWhatsAppUrl = buildJobWhatsAppShareUrl({
    phone: vaga.empresaWhatsapp,
    title: vaga.titulo,
    company: vaga.empresa,
    city: vaga.cidade,
    state: vaga.estado,
    canonicalUrl: `${APP_CONFIG.url}/vagas/${encodeURIComponent(vaga.slug)}`,
  });

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const heroImageUrl = visual.imageUrl ?? FALLBACK_BY_PURPOSE.hero.src;
  const heroAltText = visual.imageUrl
    ? visual.altText
    : FALLBACK_BY_PURPOSE.hero.alt;
  const heroIsFallback = !visual.imageUrl;
  const hasHeroPhoto = visual.kind !== 'company-logo';

  return (
    <div className="jse-vp">
      <SEO
        title={jobMeta.title}
        description={jobMeta.description}
        keywords={[
          vaga.titulo,
          vaga.area || '',
          'vaga',
          'emprego',
          'trabalho',
          COMPANY.name,
          'RH',
          'recrutamento',
          'seleção',
        ].filter(Boolean)}
        type="Article"
        image={heroImageUrl}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Vagas', href: '/vagas' },
          { label: vaga.titulo, href: `/vagas/${vaga.slug}` },
        ]}
        jobPosting={{
          title: vaga.titulo,
          description: vaga.descricao || '',
          datePosted: vaga.data_publicacao || vaga.dataPublicacao,
          validThrough: vaga.expiresAt ?? undefined,
          hiringOrgName: vaga.empresa || undefined,
          hiringOrgLogo:
            visual.kind === 'company-logo'
              ? (visual.imageUrl ?? undefined)
              : undefined,
          city: vaga.cidade,
          state: vaga.estado,
          employmentType: vaga.tipoContrato
            ? employmentTypeMap[vaga.tipoContrato]
            : undefined,
          workLocationType:
            vaga.modalidade === 'REMOTO' ? 'TELECOMMUTE' : undefined,
          salaryMin: vaga.salarioMin,
          salaryMax: vaga.salarioMax,
          salaryUnit: vaga.salarioTipo === 'hora' ? 'HOUR' : 'MONTH',
          benefits:
            vaga.beneficios && vaga.beneficios.length > 0
              ? vaga.beneficios
              : undefined,
          requirements: vaga.requisitos,
          responsibilities: vaga.responsibilities,
          image: heroImageUrl,
          slug: vaga.slug,
        }}
      />

      <Section className="pt-3 pb-0 sm:pt-4 sm:pb-0 lg:pt-4 lg:pb-0">
        <Container>
          <Link
            to="/vagas"
            className="text-muted-foreground hover:text-primary mb-4 inline-flex items-center gap-2 text-sm font-semibold transition-colors"
          >
            <ArrowLeft aria-hidden="true" size={16} />
            Voltar para vagas
          </Link>

          <header
            className={`jse-public-hero jse-vp__detail-hero${
              hasHeroPhoto ? 'jse-vp__detail-hero--split' : ''
            }`}
          >
            {hasHeroPhoto && (
              <div className="jse-vp__detail-hero-media">
                {/*
                  Banner horizontal: a imagem cobre toda a faixa do hero e o
                  texto fica sobreposto à esquerda sobre o gradiente. O recorte
                  focal é definido por `objectPosition` no manifesto de mídia.
                */}
                <img
                  className="jse-vp__detail-hero-photo"
                  src={heroImageUrl}
                  alt={heroAltText}
                  decoding="async"
                  style={{
                    objectPosition: visual.objectPosition ?? 'center',
                  }}
                />
              </div>
            )}
            <div className="jse-vp__detail-hero-content">
              <nav className="jse-vp__crumbs" aria-label="Você está aqui">
                <Link to="/">Home</Link>
                <span aria-hidden="true">/</span>
                <Link to="/vagas">Vagas</Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page">{vaga.titulo}</span>
              </nav>

              <span className="jse-vp__eyebrow">
                <Sparkles aria-hidden="true" size={14} />
                {visual.companyLabel}
              </span>
              <h1>{vaga.titulo}</h1>

              <div className="jse-vp__chips">
                {(vaga.cidade || vaga.estado) && (
                  <span className="jse-vp__chip">
                    <MapPin aria-hidden="true" size={14} />
                    {[vaga.cidade, vaga.estado].filter(Boolean).join(', ')}
                  </span>
                )}
                {contractLabel && (
                  <span className="jse-vp__chip jse-vp__chip--solid">
                    {contractLabel}
                  </span>
                )}
                {modalityLabel && (
                  <span className="jse-vp__chip">{modalityLabel}</span>
                )}
                {nivelLabel && (
                  <span className="jse-vp__chip">{nivelLabel}</span>
                )}
                {qtyVagas && <span className="jse-vp__chip">{qtyVagas}</span>}
                {(visual.illustrative || heroIsFallback) && (
                  <span className="jse-vp__chip">Imagem ilustrativa</span>
                )}
              </div>
            </div>
          </header>

          <div className="jse-vp__detail-layout">
            <div className="jse-vp__prose">
              {vaga.descricao && (
                <section aria-labelledby="vaga-sobre">
                  <h2 id="vaga-sobre">Sobre a vaga</h2>
                  <p>{vaga.descricao}</p>
                </section>
              )}

              {vaga.responsibilities && (
                <section aria-labelledby="vaga-atribuicoes">
                  <h2 id="vaga-atribuicoes">Responsabilidades e atribuições</h2>
                  <p>{vaga.responsibilities}</p>
                </section>
              )}

              {vaga.requisitos && (
                <section aria-labelledby="vaga-requisitos">
                  <h2 id="vaga-requisitos">Requisitos e qualificações</h2>
                  <p>{vaga.requisitos}</p>
                </section>
              )}

              {vaga.beneficios && vaga.beneficios.length > 0 && (
                <section aria-labelledby="vaga-beneficios">
                  <h2 id="vaga-beneficios">Benefícios</h2>
                  <ul className="jse-vp__tags">
                    {vaga.beneficios.map((beneficio) => (
                      <li key={beneficio}>{beneficio}</li>
                    ))}
                  </ul>
                </section>
              )}

              <section aria-labelledby="vaga-faq">
                <h2 id="vaga-faq">Perguntas frequentes</h2>
                <details>
                  <summary>Como faço para me candidatar?</summary>
                  <p>
                    Preencha o formulário desta página. A conversa é concluída
                    no WhatsApp da {COMPANY.name}, onde você também pode anexar
                    seu currículo.
                  </p>
                </details>
                <details>
                  <summary>Preciso pagar algo para participar?</summary>
                  <p>
                    Não. A {COMPANY.name} não cobra nenhum valor de candidatos
                    em processos seletivos.
                  </p>
                </details>
                {expiresAtLabel && (
                  <details>
                    <summary>Até quando posso me candidatar?</summary>
                    <p>
                      As candidaturas desta vaga estão previstas até{' '}
                      {expiresAtLabel}. Se a vaga for encerrada antes, ela deixa
                      de aparecer no portal.
                    </p>
                  </details>
                )}
                {!vaga.empresa && (
                  <details>
                    <summary>Quem é a empresa contratante?</summary>
                    <p>
                      Esta oportunidade é divulgada de forma confidencial. Os
                      detalhes do contratante são apresentados pela equipe da{' '}
                      {COMPANY.name} durante o processo seletivo.
                    </p>
                  </details>
                )}
              </section>
            </div>

            <aside className="jse-vp__apply" aria-label="Resumo e candidatura">
              <a
                className="jse-vp__button jse-vp__button--primary w-full"
                href="#candidatura"
              >
                Candidatar-se à vaga
                <ArrowRight aria-hidden="true" size={15} />
              </a>
              {vaga.empresa && (
                <JobCompanyReference
                  companyName={vaga.empresa}
                  companyLogo={
                    vaga.empresaLogoAutorizado ? vaga.empresaLogo : undefined
                  }
                  companyWebsite={vaga.empresaSite}
                  whatsappUrl={companyWhatsAppUrl}
                />
              )}
              <div className="jse-vp__apply-card">
                <h2>Resumo da oportunidade</h2>
                <p>Confira as condições publicadas antes de se candidatar.</p>
                <ul className="jse-vp__facts">
                  {salaryDisplay && (
                    <li>
                      <DollarSign aria-hidden="true" />
                      <span>{salaryDisplay}</span>
                    </li>
                  )}
                  {vaga.workSchedule && (
                    <li>
                      <Clock aria-hidden="true" />
                      <span>{vaga.workSchedule}</span>
                    </li>
                  )}
                  {vaga.workload && vaga.workload !== vaga.workSchedule && (
                    <li>
                      <Clock aria-hidden="true" />
                      <span>{vaga.workload}</span>
                    </li>
                  )}
                  {vaga.area && (
                    <li>
                      <Briefcase aria-hidden="true" />
                      <span>{vaga.area}</span>
                    </li>
                  )}
                  {publishedAtLabel && (
                    <li>
                      <CalendarDays aria-hidden="true" />
                      <span>Publicada em {publishedAtLabel}</span>
                    </li>
                  )}
                  {expiresAtLabel && (
                    <li>
                      <Hourglass aria-hidden="true" />
                      <span>Candidaturas até {expiresAtLabel}</span>
                    </li>
                  )}
                  {vaga.empresa && (
                    <li>
                      <Building2 aria-hidden="true" />
                      <span>{vaga.empresa}</span>
                    </li>
                  )}
                </ul>
                <a
                  className="jse-vp__button jse-vp__button--primary mt-4 w-full"
                  href="#candidatura"
                >
                  Ir para a candidatura
                  <ArrowRight aria-hidden="true" size={15} />
                </a>
              </div>

              <div className="jse-vp__apply-card">
                <h2>
                  <Share2 aria-hidden="true" size={18} />
                  Compartilhar
                </h2>
                <div className="jse-vp__share">
                  {companyWhatsAppUrl ? (
                    <a
                      href={companyWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <MessageCircle aria-hidden="true" size={14} />
                      WhatsApp da empresa
                    </a>
                  ) : (
                    <span aria-disabled="true">
                      <MessageCircle aria-hidden="true" size={14} />
                      WhatsApp indisponível
                    </span>
                  )}
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
                      shareUrl,
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Linkedin aria-hidden="true" size={14} />
                    LinkedIn
                  </a>
                  <button type="button" onClick={copyLink}>
                    {copied ? (
                      <Check aria-hidden="true" size={14} />
                    ) : (
                      <Copy aria-hidden="true" size={14} />
                    )}
                    {copied ? 'Link copiado' : 'Copiar link'}
                  </button>
                </div>
                <p className="mt-3 mb-0 text-xs">
                  O compartilhamento usa a imagem pública da vaga quando
                  existir.
                </p>
              </div>

              <div className="jse-vp__apply-card">
                <h2>
                  <CheckCircle2 aria-hidden="true" size={18} />
                  Antes de enviar
                </h2>
                <p className="mb-0">
                  Tenha em mãos seu currículo atualizado. Não solicitamos
                  documentos sensíveis nesta etapa.
                </p>
              </div>
            </aside>
          </div>

          {gallery.length > 0 ? (
            <section className="jse-vp__gallery" aria-labelledby="vaga-galeria">
              <div className="jse-vp__section-heading">
                <h2 id="vaga-galeria">
                  <Sparkles aria-hidden="true" />
                  Conheça o ambiente de trabalho
                </h2>
              </div>
              <p className="jse-vp__gallery-lead">
                Cenas do dia a dia de {categoryLabel(visual.category)}:
                equipamentos, processo e ambiente em que a função acontece.
              </p>
              <ul className="jse-vp__gallery-grid">
                {gallery.map((image) => (
                  <li key={image.src}>
                    <img
                      src={image.src}
                      alt={image.alt}
                      width={image.width}
                      height={image.height}
                      loading="lazy"
                      decoding="async"
                    />
                  </li>
                ))}
              </ul>
              <p className="jse-vp__gallery-note">
                Imagens ilustrativas da profissão — não são fotografias das
                instalações ou dos colaboradores da empresa contratante.
              </p>
            </section>
          ) : (
            <section
              className="jse-vp__gallery jse-vp__gallery--empty"
              aria-labelledby="vaga-galeria-empty"
            >
              <div className="jse-vp__section-heading">
                <h2 id="vaga-galeria-empty">
                  <Sparkles aria-hidden="true" />
                  Conheça o ambiente de trabalho
                </h2>
              </div>
              <div className="jse-vp__gallery-empty">
                <img
                  src="/images/vagas/fallback/fallback-galeria-sem-fotos.webp"
                  alt="Galeria de imagens em preparação — J&S Empregos"
                  width={1000}
                  height={750}
                  loading="lazy"
                  decoding="async"
                  className="jse-vp__gallery-empty-image"
                />
                <p className="jse-vp__gallery-empty-note">
                  A galeria de imagens desta oportunidade está em preparação. Em
                  breve teremos fotos do ambiente de trabalho e do processo
                  produtivo desta função.
                </p>
                <p className="jse-vp__gallery-empty-note">
                  Imagens ilustrativas — não são fotografias das instalações ou
                  dos colaboradores da empresa contratante.
                </p>
              </div>
            </section>
          )}
          <section
            id="candidatura"
            className="jse-vp__application"
            aria-labelledby="vaga-candidatura"
          >
            <div className="jse-vp__section-heading">
              <h2 id="vaga-candidatura">
                <Briefcase aria-hidden="true" />
                Candidatura
              </h2>
            </div>
            <p className="jse-vp__notice">
              Entre com sua conta de candidato para registrar a candidatura no
              sistema e acompanhar o processo seletivo. O currículo utilizado é
              o que estiver salvo no seu perfil.
            </p>
            <JobApplicationForm
              job={{
                id: vaga.id,
                tenantId: vaga.tenantId,
                title: vaga.titulo,
                city: vaga.cidade ?? '',
                state: vaga.estado ?? '',
                slug: vaga.slug,
              }}
              showWhatsAppFallback={false}
            />

            {!isAuthenticated && (
              <div className="mt-8">
                <JobApplicationWhatsAppFallback
                  jobTitle={vaga.titulo}
                  city={vaga.cidade ?? ''}
                  state={vaga.estado ?? ''}
                  slug={vaga.slug}
                />
              </div>
            )}
          </section>

          {relatedJobs.length > 0 && (
            <section
              className="jse-vp__section"
              aria-labelledby="vagas-relacionadas"
              style={{ marginTop: 'clamp(28px, 3vw, 48px)' }}
            >
              <div className="jse-vp__section-heading">
                <h2 id="vagas-relacionadas">
                  <Briefcase aria-hidden="true" />
                  Outras oportunidades
                </h2>
                <Link to="/vagas">Ver todas</Link>
              </div>
              <div className="jse-vp__grid">
                {relatedJobs.map((job) => (
                  <article key={job.id} className="jse-vp__card">
                    <div className="jse-vp__card-body">
                      <h3>{job.titulo}</h3>
                      <p className="jse-vp__card-company">
                        {job.empresa || 'Divulgação pela J&S Empregos LTDA'}
                      </p>
                      <div className="jse-vp__card-meta">
                        {(job.cidade || job.estado) && (
                          <span>
                            <MapPin aria-hidden="true" size={14} />
                            {[job.cidade, job.estado]
                              .filter(Boolean)
                              .join(', ')}
                          </span>
                        )}
                      </div>
                      <div className="jse-vp__card-actions">
                        <Link
                          className="jse-vp__button jse-vp__button--outline"
                          to={`/vagas/${job.slug}`}
                        >
                          Ver oportunidade
                          <ArrowRight aria-hidden="true" size={14} />
                        </Link>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {recentArticles.length > 0 && (
            <section
              className="jse-vp__section"
              aria-labelledby="conteudos-carreira"
              style={{ marginTop: 'clamp(28px, 3vw, 48px)' }}
            >
              <div className="jse-vp__section-heading">
                <h2 id="conteudos-carreira">
                  <Sparkles aria-hidden="true" />
                  Conteúdos para se preparar
                </h2>
                <Link to="/blog">Ver o blog</Link>
              </div>
              <div className="jse-vp__grid">
                {recentArticles.map((article) => (
                  <Link
                    key={article.slug}
                    className="jse-vp__card"
                    to={`/blog/${article.slug}`}
                  >
                    <div className="jse-vp__card-body">
                      <p className="jse-vp__card-company">{article.category}</p>
                      <h3>{article.title}</h3>
                      <p className="jse-vp__card-excerpt">{article.excerpt}</p>
                      <span className="jse-vp__card-salary">
                        Ler matéria
                        <ArrowRight
                          aria-hidden="true"
                          size={14}
                          style={{ display: 'inline', marginLeft: 4 }}
                        />
                      </span>
                    </div>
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
