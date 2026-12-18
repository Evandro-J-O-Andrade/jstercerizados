import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  MapPin,
  Phone,
} from 'lucide-react';
import { PageLoader } from '@/components/ui/PageLoader';
import { SafeImage } from '@/components/ui/SafeImage';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { Section } from '@/components/sections/Section';
import { ErrorState } from '@/components/fallback/ErrorState';
import { NotFoundState } from '@/components/fallback/NotFoundState';
import { ServiceRequestForm } from '@/components/forms/ServiceRequestForm';
import { usePublicServiceBySlug, usePublicServices } from '@/hooks/useServices';
import { isPubliclyExpired, usePublicJobs } from '@/hooks/useJobs';
import { useEffect, useMemo, useState } from 'react';
import {
  RegionalViewUnavailableError,
  serviceAreasRepository,
} from '@/repositories/service-areas.repository';
import type { PublicRegionalCoverage } from '@/repositories/service-areas.repository';
import {
  generateMunicipioSlug,
  generateServiceRegionalSlug,
} from '@/utils/geo-slug';
import { normalizeHtmlPath } from '@/utils/canonical-url';
import { isRegionalEditorialIndexable } from '@/utils/regional-editorial';
import { editorialJobImagePurpose } from '@/utils/job-media';
import { canonicalizePublicJobSlug } from '@/utils/job-slug-alias';
import {
  resolveServiceBanner,
  resolveServiceCover,
} from '@/lib/images/image-resolver';
import { resolveVacancyMedia } from '@/components/vagas/vacancyVisual';
import { COMPANY, getWhatsAppUrl } from '@/config';
import GoogleReputation from '@/components/sections/GoogleReputation';

export default function ServicoRegional() {
  const { slug, municipio } = useParams<{ slug: string; municipio: string }>();
  const {
    service,
    isLoading: serviceLoading,
    isNotFound,
    error,
    refetch,
  } = usePublicServiceBySlug(slug);
  const { services: publishedServices } = usePublicServices();
  const {
    jobs: publishedJobs,
    isLoading: jobsLoading,
    error: jobsError,
  } = usePublicJobs();
  const [area, setArea] = useState<PublicRegionalCoverage | null>(null);
  const [regionalAreas, setRegionalAreas] = useState<PublicRegionalCoverage[]>(
    [],
  );
  const [areaLoading, setAreaLoading] = useState(true);
  const [areaError, setAreaError] = useState<string | null>(null);
  const serviceId = service?.id;

  useEffect(() => {
    if (serviceLoading) {
      setAreaLoading(true);
      return;
    }
    if (!serviceId || !municipio) {
      setArea(null);
      setRegionalAreas([]);
      setAreaError(null);
      setAreaLoading(false);
      return;
    }

    let active = true;
    setArea(null);
    setAreaLoading(true);
    setAreaError(null);
    void serviceAreasRepository
      .findPublicCoverage()
      .then((coverage) => {
        if (!active) return;
        setRegionalAreas(coverage);
        const selectedArea = coverage.find(
          (candidate) =>
            candidate.serviceId === serviceId &&
            generateMunicipioSlug(
              candidate.city,
              candidate.uf,
            ).toLowerCase() === municipio.toLowerCase(),
        );
        setArea(selectedArea ?? null);
      })
      .catch((cause: unknown) => {
        if (!active) return;
        setAreaError(
          cause instanceof RegionalViewUnavailableError
            ? 'A view pública de cobertura regional ainda não está instalada neste ambiente.'
            : 'Não foi possível carregar a área de atendimento publicada.',
        );
        setRegionalAreas([]);
        setArea(null);
      })
      .finally(() => {
        if (active) setAreaLoading(false);
      });
    return () => {
      active = false;
    };
  }, [serviceId, municipio, serviceLoading]);

  const municipalitySlug = area
    ? generateMunicipioSlug(area.city, area.uf)
    : '';
  const areasForMunicipality = useMemo(() => {
    if (!municipalitySlug) return [];
    const byServiceId = new Map<string, PublicRegionalCoverage>();
    for (const regionalArea of regionalAreas) {
      if (
        generateMunicipioSlug(regionalArea.city, regionalArea.uf) !==
        municipalitySlug
      )
        continue;
      if (!byServiceId.has(regionalArea.serviceId))
        byServiceId.set(regionalArea.serviceId, regionalArea);
    }
    return [...byServiceId.values()];
  }, [regionalAreas, municipalitySlug]);
  const relatedAreas = useMemo(
    () =>
      areasForMunicipality.filter(
        (regionalArea) => regionalArea.serviceId !== service?.id,
      ),
    [areasForMunicipality, service?.id],
  );
  const servicesBySlug = useMemo(
    () =>
      new Map(
        publishedServices.map((publishedService) => [
          publishedService.slug,
          publishedService,
        ]),
      ),
    [publishedServices],
  );
  const localJobs = useMemo(() => {
    if (!municipalitySlug) return [];
    return publishedJobs.filter(
      (job) =>
        String(job.status).toLowerCase() === 'published' &&
        generateMunicipioSlug(job.city || '', job.state || '') ===
          municipalitySlug &&
        !isPubliclyExpired(job),
    );
  }, [publishedJobs, municipalitySlug]);
  const regionalEditorialIndexable = Boolean(
    service &&
    area &&
    isRegionalEditorialIndexable(area, service, {
      relatedServiceIds: areasForMunicipality.map(
        (regionalArea) => regionalArea.serviceId,
      ),
      publishedJobIds: localJobs.map((job) => job.id),
    }),
  );

  if (serviceLoading || areaLoading) return <PageLoader />;
  if (error) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <ErrorState
          onRetry={() => void refetch()}
          onBack={() => window.history.back()}
          backLabel="Voltar"
        />
      </div>
    );
  }
  if (isNotFound || !service) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <NotFoundState
          title="Serviço não encontrado"
          message="O serviço que você está procurando não está disponível."
          backLabel="Voltar aos Serviços"
          onBack={() => window.history.back()}
        />
      </div>
    );
  }
  if (areaError) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <ErrorState
          message={areaError}
          onRetry={() => void refetch()}
          onBack={() => window.history.back()}
          backLabel="Voltar"
        />
      </div>
    );
  }
  if (!area) {
    return (
      <div className="flex min-h-[60dvh] items-center justify-center">
        <NotFoundState
          title="Área de atendimento não encontrada"
          message="Este serviço não possui cobertura regional publicada para este município."
          backLabel="Voltar aos Serviços"
          onBack={() => window.history.back()}
        />
      </div>
    );
  }

  const municipalityName = area.city;
  const uf = area.uf;
  const metaTitle =
    area.seoTitle ||
    service.title + ' em ' + municipalityName + ' — ' + COMPANY.name;
  const metaDescription =
    area.seoDescription ||
    area.description ||
    service.shortDescription ||
    service.title +
      ' — cobertura comercial publicada em ' +
      municipalityName +
      '/' +
      uf +
      '.';
  const canonicalUrl = generateServiceRegionalSlug(
    service.slug,
    municipalityName,
    uf,
  );
  const serviceUrl = normalizeHtmlPath('/servicos/' + service.slug);
  const heroImage = resolveServiceBanner(service.heroImage || service.image, {
    slug: service.slug,
    fallbackType: 'servicos',
  });
  const whatsappMessage =
    'Olá! Gostaria de solicitar um orçamento para ' +
    service.title +
    ' em ' +
    municipalityName +
    '/' +
    uf +
    '.';
  const relatedServiceNames = relatedAreas.map(
    (regionalArea) =>
      servicesBySlug.get(regionalArea.serviceSlug)?.title ||
      regionalArea.serviceName,
  );
  const vacanciesAnswer = jobsLoading
    ? 'A consulta pública de vagas está carregando para esta localidade.'
    : jobsError
      ? 'Não foi possível consultar as vagas neste momento; o quadro geral de oportunidades mostra a disponibilidade atual.'
      : localJobs.length > 0
        ? 'A consulta pública encontrou ' +
          localJobs.length +
          ' vaga(s) publicada(s) em ' +
          municipalityName +
          ', incluindo ' +
          localJobs
            .slice(0, 3)
            .map((job) => job.title)
            .join(', ') +
          '.'
        : 'A consulta pública não encontrou vagas publicadas em ' +
          municipalityName +
          ' neste momento.';
  const faqItems = [
    {
      question:
        'Quais outros serviços têm cobertura publicada em ' +
        municipalityName +
        '?',
      answer:
        relatedServiceNames.length > 0
          ? 'Além de ' +
            service.title +
            ', a cobertura publicada no município inclui ' +
            relatedServiceNames.join(', ') +
            '.'
          : 'A associação publicada confirma a cobertura de ' +
            service.title +
            ' em ' +
            municipalityName +
            '/' +
            uf +
            '.',
    },
    {
      question: 'Há vagas publicadas em ' + municipalityName + '?',
      answer: vacanciesAnswer,
    },
    {
      question:
        'Como solicitar orçamento de ' +
        service.title +
        ' em ' +
        municipalityName +
        '?',
      answer:
        'Use o formulário desta página: município e serviço aparecem preenchidos para você revisar antes de continuar pelo WhatsApp.',
    },
  ];

  return (
    <div>
      <SEO
        noindex={!regionalEditorialIndexable}
        title={metaTitle}
        description={metaDescription}
        image={heroImage}
        type="Service"
        service={{
          name: service.title + ' em ' + municipalityName,
          description: metaDescription,
          slug: canonicalUrl,
          image: heroImage,
          providerName: COMPANY.name,
          areaServed: { '@type': 'City', name: municipalityName },
        }}
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Serviços', href: normalizeHtmlPath('/servicos') },
          { label: service.title, href: serviceUrl },
          {
            label: service.title + ' em ' + municipalityName,
            href: canonicalUrl,
          },
        ]}
      />

      <section className="relative isolate overflow-hidden pt-28 pb-14 sm:pt-32 sm:pb-20">
        <div
          className="from-primary/10 via-background to-background absolute inset-0 bg-gradient-to-b"
          aria-hidden="true"
        />
        <Container className="relative z-10">
          <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <Link
                to={serviceUrl}
                className="text-primary hover:text-primary/80 mb-5 inline-flex items-center gap-2 text-sm font-semibold transition-colors"
              >
                <ArrowLeft className="h-4 w-4" />
                Página completa de {service.title}
              </Link>
              <div className="mb-5 flex flex-wrap items-center gap-2">
                <span className="bg-primary/10 text-primary inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium">
                  <MapPin className="h-4 w-4" />
                  {municipalityName} — {uf}
                </span>
                {area.isHeadquarters && (
                  <span className="border-border bg-card text-foreground inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium">
                    <Building2 className="h-4 w-4" />
                    Sede da J&amp;S Empregos
                  </span>
                )}
              </div>
              <h1 className="text-foreground text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
                {area.headline || service.title + ' em ' + municipalityName}
              </h1>
              <p className="text-muted-foreground mt-5 max-w-2xl text-lg leading-relaxed">
                {metaDescription}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href={getWhatsAppUrl(COMPANY.whatsapp, whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-primary text-primary-foreground inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 py-3 font-semibold shadow-sm transition-transform hover:-translate-y-0.5"
                >
                  <Phone className="h-4 w-4" />
                  Solicitar orçamento
                </a>
                <a
                  href="#solicitar-atendimento"
                  className="border-border bg-card text-foreground hover:bg-muted inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-5 py-3 font-semibold transition-colors"
                >
                  Consultar atendimento
                  <ArrowRight className="h-4 w-4" />
                </a>
              </div>
            </motion.div>
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.7, delay: 0.1 }}
              className="border-border/50 shadow-glass relative mx-auto aspect-[4/3] w-full max-w-2xl overflow-hidden rounded-[2rem] border"
            >
              <SafeImage
                src={heroImage}
                alt={
                  'Imagem ilustrativa do serviço ' +
                  service.title +
                  ' da J&S Empregos'
                }
                className="h-full w-full object-cover"
                loading="eager"
                decoding="async"
              />
              <div
                className="from-background/60 absolute inset-0 bg-gradient-to-t via-transparent to-transparent"
                aria-hidden="true"
              />
            </motion.div>
          </div>
        </Container>
      </section>

      <Section className="bg-surface-alt">
        <Container>
          <div className="mx-auto mb-9 max-w-3xl text-center">
            <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
              Como podemos ajudar
            </p>
            <h2 className="text-foreground mt-2 text-3xl font-bold sm:text-4xl">
              {service.title} para empresas em {municipalityName}
            </h2>
            <p className="text-muted-foreground mt-3 leading-relaxed">
              {area.description}
            </p>
          </div>
          {(service.benefits || []).length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {(service.benefits || []).map((benefit: string) => (
                <article
                  key={benefit}
                  className="border-border bg-card flex items-start gap-3 rounded-2xl border p-5 sm:p-6"
                >
                  <CheckCircle2
                    className="text-primary mt-0.5 h-5 w-5 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="text-foreground text-sm leading-relaxed">
                    {benefit}
                  </span>
                </article>
              ))}
            </div>
          )}
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="mb-7 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
                Cobertura comercial publicada
              </p>
              <h2 className="text-foreground mt-2 text-3xl font-bold sm:text-4xl">
                Atendimento em {municipalityName} — {uf}
              </h2>
              <p className="text-muted-foreground mt-2">
                Esta página corresponde à cobertura publicada de {service.title}{' '}
                para {municipalityName}/{uf}.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div
                role="group"
                aria-label="Serviços disponíveis no município"
                className="border-border bg-card rounded-2xl border px-4 py-3"
              >
                <p className="text-foreground text-2xl font-bold">
                  {areasForMunicipality.length}
                </p>
                <p className="text-muted-foreground text-xs">
                  Serviços disponíveis
                </p>
              </div>
              <div
                role="group"
                aria-label="Vagas disponíveis no município"
                className="border-border bg-card rounded-2xl border px-4 py-3"
              >
                <p className="text-foreground text-2xl font-bold">
                  {jobsLoading || jobsError ? '—' : localJobs.length}
                </p>
                <p className="text-muted-foreground text-xs">
                  Vagas publicadas
                </p>
              </div>
            </div>
          </div>
          {area.isHeadquarters && (
            <a
              href={
                'https://www.google.com/maps/search/?api=1&query=' +
                encodeURIComponent(
                  COMPANY.address.street +
                    ', ' +
                    COMPANY.address.number +
                    ' - ' +
                    COMPANY.address.neighborhood +
                    ', ' +
                    COMPANY.address.city +
                    ' - ' +
                    COMPANY.address.state +
                    ', ' +
                    COMPANY.address.zip +
                    ', ' +
                    COMPANY.address.country,
                )
              }
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary mb-8 inline-flex items-center gap-2 text-sm font-semibold hover:underline"
            >
              <MapPin className="h-4 w-4" />
              Ver endereço oficial da sede
            </a>
          )}
          <div className="mt-4">
            <h3 className="text-foreground mb-4 text-xl font-bold">
              Serviços relacionados na região
            </h3>
            {relatedAreas.length > 0 ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {relatedAreas.map((regionalArea) => {
                  const relatedService = servicesBySlug.get(
                    regionalArea.serviceSlug,
                  );
                  const title =
                    relatedService?.title || regionalArea.serviceName;
                  const cover = resolveServiceCover(relatedService?.image, {
                    slug: regionalArea.serviceSlug,
                    fallbackType: 'servicos',
                  });
                  const regionalHref = normalizeHtmlPath(
                    generateServiceRegionalSlug(
                      regionalArea.serviceSlug,
                      municipalityName,
                      uf,
                    ),
                  );
                  return (
                    <article
                      key={regionalArea.serviceId}
                      className="border-border bg-card flex h-full flex-col overflow-hidden rounded-2xl border shadow-sm"
                    >
                      <div className="bg-surface-alt aspect-[16/10] overflow-hidden">
                        <SafeImage
                          src={cover}
                          alt={
                            'Imagem do serviço ' + title + ' da J&S Empregos'
                          }
                          className="h-full w-full object-cover"
                          loading="lazy"
                          decoding="async"
                        />
                      </div>
                      <div className="flex flex-1 flex-col p-5">
                        <h4 className="text-foreground text-lg font-semibold">
                          {title}
                        </h4>
                        {relatedService?.shortDescription && (
                          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                            {relatedService.shortDescription}
                          </p>
                        )}
                        <Link
                          to={regionalHref}
                          aria-label={
                            'Conhecer atendimento de ' +
                            title +
                            ' em ' +
                            municipalityName
                          }
                          className="text-primary mt-auto inline-flex items-center gap-2 pt-5 text-sm font-semibold hover:underline"
                        >
                          Conhecer atendimento{' '}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p
                role="status"
                className="text-muted-foreground rounded-2xl border border-dashed p-5 text-sm"
              >
                Não há outro serviço relacionado publicado para este município
                no momento.
              </p>
            )}
          </div>
        </Container>
      </Section>

      <Section className="bg-surface-alt">
        <Container>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
                Oportunidades locais
              </p>
              <h2 className="text-foreground mt-2 text-3xl font-bold sm:text-4xl">
                Vagas em {municipalityName}
              </h2>
            </div>
            <Link
              to={normalizeHtmlPath('/vagas')}
              className="text-primary inline-flex items-center gap-2 text-sm font-semibold hover:underline"
            >
              Ver todas as vagas <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          {jobsLoading && (
            <p
              role="status"
              className="text-muted-foreground rounded-xl border p-4 text-sm"
            >
              Carregando vagas publicadas…
            </p>
          )}
          {jobsError && (
            <p
              role="alert"
              className="text-muted-foreground rounded-xl border p-4 text-sm"
            >
              Não foi possível consultar as vagas desta localidade agora.
            </p>
          )}
          {!jobsLoading && !jobsError && localJobs.length === 0 && (
            <p
              role="status"
              className="text-muted-foreground rounded-xl border p-4 text-sm"
            >
              Nenhuma vaga publicada em {municipalityName} neste momento.
            </p>
          )}
          {!jobsLoading && !jobsError && localJobs.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {localJobs.slice(0, 6).map((job) => {
                const media = resolveVacancyMedia(
                  {
                    title: job.title,
                    slug: job.slug,
                    jobImageUrl: job.imagem_url,
                    jobImagePurpose: editorialJobImagePurpose(job.metadata),
                    jobImageApprovedForPublication:
                      job.metadata?.approved_for_publication !== false,
                    confidential: job.metadata?.confidential === true,
                  },
                  'card',
                );
                const jobUrl = normalizeHtmlPath(
                  '/vagas/' + canonicalizePublicJobSlug(job.slug),
                );
                return (
                  <article
                    key={job.id}
                    className="border-border bg-card flex min-h-40 flex-col overflow-hidden rounded-2xl border shadow-sm sm:flex-row"
                  >
                    {media && (
                      <div className="relative aspect-video w-full shrink-0 overflow-hidden sm:aspect-auto sm:w-28">
                        <SafeImage
                          src={media.imageUrl}
                          alt={media.altText}
                          className="h-full w-full object-cover"
                          style={{ objectPosition: media.objectPosition }}
                          loading="lazy"
                          decoding="async"
                        />
                        {media.illustrative && (
                          <span className="bg-background/90 text-foreground absolute right-2 bottom-2 rounded-full px-2 py-1 text-[10px] font-medium">
                            Imagem ilustrativa
                          </span>
                        )}
                      </div>
                    )}
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="text-foreground font-semibold">
                        {job.title}
                      </h3>
                      <p className="text-muted-foreground mt-1 text-sm">
                        {job.city} — {job.state}
                      </p>
                      <Link
                        to={jobUrl}
                        aria-label={'Ver oportunidade: ' + job.title}
                        className="text-primary mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold hover:underline"
                      >
                        Ver oportunidade <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </Container>
      </Section>

      <Section>
        <Container>
          <div className="mx-auto max-w-4xl">
            <div className="mb-6">
              <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
                Dúvidas frequentes
              </p>
              <h2 className="text-foreground mt-2 text-3xl font-bold sm:text-4xl">
                Perguntas sobre {service.title} em {municipalityName}
              </h2>
            </div>
            <div className="space-y-3">
              {faqItems.map((item) => (
                <details
                  key={item.question}
                  className="border-border bg-card group rounded-2xl border p-5"
                >
                  <summary className="text-foreground marker:text-primary cursor-pointer font-semibold">
                    {item.question}
                  </summary>
                  <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                    {item.answer}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </Container>
      </Section>

      <GoogleReputation mode="LINK_ONLY" />

      <Section className="bg-primary/5">
        <Container>
          <div className="mx-auto max-w-5xl" id="solicitar-atendimento">
            <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
                  Próximo passo
                </p>
                <h2 className="text-foreground mt-2 text-3xl font-bold sm:text-4xl">
                  Solicite atendimento em {municipalityName}
                </h2>
                <p className="text-muted-foreground mt-2">
                  O formulário identifica {service.title} e {municipalityName};
                  confira os dados antes de continuar pelo WhatsApp.
                </p>
              </div>
              <Link
                to={serviceUrl}
                className="text-primary inline-flex shrink-0 items-center gap-2 text-sm font-semibold hover:underline"
              >
                Conhecer o serviço completo <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <ServiceRequestForm
              serviceSlug={service.slug}
              serviceLabel={service.title}
              initialCity={municipalityName}
            />
          </div>
        </Container>
      </Section>
    </div>
  );
}
