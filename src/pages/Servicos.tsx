import { motion } from 'framer-motion';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Phone,
  Users,
  Building2,
  FileText,
  Search,
  Handshake,
  Rocket,
} from 'lucide-react';
import { staggerReveal, revealUp } from '@/animations/scroll';
import { staggerItem } from '@/animations/fade';
import { Section } from '@/components/sections/Section';
import { SEO } from '@/components/ui/SEO';
import { SEO_PAGES } from '@/config/seoPages';
import { Container } from '@/components/common/Container';
import { EmptyState } from '@/components/fallback/EmptyState';
import { ErrorState } from '@/components/fallback/ErrorState';
import { PageLoader } from '@/components/ui/PageLoader';
import { usePublicServices } from '@/hooks/useServices';
import { Button } from '@/components/ui/Button';
import {
  resolveServiceBanner,
  resolveServiceBannerObjectPosition,
} from '@/lib/images/image-resolver';
import { COMPANY, WHATSAPP_MESSAGES, getWhatsAppUrl } from '@/config';
import { ServicesLandingCard } from '@/components/servicos-premium/ServicesLandingCard';
import type { Service } from '@/types/common';

import './servicos-landing.css';

const FEATURED_RH_SLUGS = [
  'recrutamento-selecao',
  'mao-de-obra-temporaria',
  'assessoria-rh',
] as const;

const FEATURED_FACILITIES_SLUGS = [
  'limpeza-profissional',
  'controle-acesso',
  'zeladoria-manutencao',
] as const;

type ServicesCatalogFilter = 'all' | 'rh' | 'facilities' | 'terceirizacao';

const SERVICES_CATALOG_FILTERS: Array<{
  value: ServicesCatalogFilter;
  label: string;
  icon: typeof Users;
}> = [
  { value: 'all', label: 'Todos', icon: Building2 },
  { value: 'rh', label: 'Recursos Humanos', icon: Users },
  { value: 'facilities', label: 'Facilities', icon: Building2 },
  { value: 'terceirizacao', label: 'Terceirização', icon: Handshake },
];

const APPROVED_CTA_BANNER = '/images/jse-s4/cta-comercial-aperto-de-maos.webp';

function selectFeaturedServices<T extends { slug: string }>(
  services: T[],
  preferredSlugs: readonly string[],
) {
  const preferred = preferredSlugs
    .map((slug) => services.find((service) => service.slug === slug))
    .filter((service): service is T => service !== undefined);
  const fallback = services.filter(
    (service) => !preferred.some((featured) => featured.slug === service.slug),
  );

  return [...preferred, ...fallback].slice(0, 3);
}

function getSecondaryServices(
  services: Service[],
  featuredRhServices: Service[],
  featuredFacilitiesServices: Service[],
) {
  const featuredServiceIds = new Set([
    ...featuredRhServices.map((s) => s.id),
    ...featuredFacilitiesServices.map((s) => s.id),
  ]);
  return services.filter((service) => !featuredServiceIds.has(service.id));
}

const PROCESS_STEPS = [
  {
    step: '01',
    title: 'Solicitação',
    description:
      'Entre em contato pelo site ou WhatsApp com suas necessidades.',
    icon: FileText,
  },
  {
    step: '02',
    title: 'Avaliação',
    description:
      'Nossa equipe avalia o perfil e prepara uma proposta personalizada.',
    icon: Search,
  },
  {
    step: '03',
    title: 'Proposta',
    description: 'Apresentamos a solução ideal com custos e prazos detalhados.',
    icon: Handshake,
  },
  {
    step: '04',
    title: 'Implantação',
    description:
      'Iniciamos a operação com profissionais treinados e equipados.',
    icon: Rocket,
  },
] as const;

export default function Servicos() {
  const { services, isLoading, error, isEmpty, refetch } = usePublicServices();
  const [activeCatalogFilter, setActiveCatalogFilter] =
    useState<ServicesCatalogFilter>('all');

  const rhServices = services.filter((s) => s.category === 'rh');
  const facilitiesServices = services.filter(
    (s) => s.category === 'facilities' || s.category === 'terceirizacao',
  );
  const featuredRhServices = selectFeaturedServices(
    rhServices,
    FEATURED_RH_SLUGS,
  );
  const featuredFacilitiesServices = selectFeaturedServices(
    facilitiesServices,
    FEATURED_FACILITIES_SLUGS,
  );
  const secondaryServices = getSecondaryServices(
    services,
    featuredRhServices,
    featuredFacilitiesServices,
  );
  const catalogRhServices = secondaryServices.filter(
    (service) => service.category === 'rh',
  );
  const catalogOperationsServices = secondaryServices.filter(
    (service) => service.category !== 'rh',
  );
  const matchesCatalogFilter = (service: Service) =>
    activeCatalogFilter === 'all' || service.category === activeCatalogFilter;
  const visibleCatalogRhServices =
    catalogRhServices.filter(matchesCatalogFilter);
  const visibleCatalogOperationsServices =
    catalogOperationsServices.filter(matchesCatalogFilter);

  // Hero banner - use facilities as default for hero background
  const heroBanner = resolveServiceBanner(undefined, {
    slug: 'facilities',
    fallbackType: 'servicos',
  });
  const heroBannerPosition = resolveServiceBannerObjectPosition({
    slug: 'facilities',
  });

  // CTA final image
  const ctaBanner = APPROVED_CTA_BANNER;

  if (isLoading) {
    return (
      <>
        <SEO
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Serviços', href: '/servicos' },
          ]}
          title={SEO_PAGES['/servicos'].title}
          description={SEO_PAGES['/servicos'].description}
          keywords={SEO_PAGES['/servicos'].keywords}
          type="WebPage"
        />
        <Section className="pt-16">
          <Container>
            <PageLoader />
          </Container>
        </Section>
      </>
    );
  }

  if (error) {
    return (
      <>
        <SEO
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Serviços', href: '/servicos' },
          ]}
          title={SEO_PAGES['/servicos'].title}
          description={SEO_PAGES['/servicos'].description}
          keywords={SEO_PAGES['/servicos'].keywords}
          type="WebPage"
        />
        <Section className="pt-16">
          <Container>
            <ErrorState onRetry={() => void refetch()} />
          </Container>
        </Section>
      </>
    );
  }

  if (isEmpty) {
    return (
      <>
        <SEO
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Serviços', href: '/servicos' },
          ]}
          title={SEO_PAGES['/servicos'].title}
          description={SEO_PAGES['/servicos'].description}
          keywords={SEO_PAGES['/servicos'].keywords}
          type="WebPage"
        />
        <Section className="pt-16">
          <Container>
            <EmptyState
              title="Nenhum serviço publicado"
              description="No momento não há serviços disponíveis para exibição."
            />
          </Container>
        </Section>
      </>
    );
  }

  return (
    <div
      className="jse-services-premium"
      style={
        {
          '--s4-hero-image': `url(${heroBanner})`,
          '--s4-cta-image': `url(${ctaBanner})`,
        } as React.CSSProperties
      }
    >
      <SEO
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Serviços', href: '/servicos' },
        ]}
        title={SEO_PAGES['/servicos'].title}
        description={SEO_PAGES['/servicos'].description}
        keywords={SEO_PAGES['/servicos'].keywords}
        type="WebPage"
      />

      {/* ========================================================================
         HERO COMERCIAL FOTOGRÁFICO — 255px, foto à direita 62%, gradiente esquerda
         ======================================================================== */}
      <section
        className="s4-hero"
        aria-labelledby="hero-title"
        style={{ objectPosition: heroBannerPosition }}
      >
        <div className="s4-hero__content">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
          >
            <span className="s4-eyebrow">NOSSOS SERVIÇOS</span>

            <motion.h1
              id="hero-title"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
            >
              Soluções completas em{' '}
              <span>
                <strong>RH e Facilities</strong>
              </span>{' '}
              para sua empresa
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="s4-hero__lead"
            >
              Equipes qualificadas, processos ágeis e serviços terceirizados com
              qualidade, segurança e resultado.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="s4-hero__actions"
            >
              <motion.a
                href={getWhatsAppUrl(
                  COMPANY.whatsapp,
                  WHATSAPP_MESSAGES.services,
                )}
                target="_blank"
                rel="noopener noreferrer"
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
              >
                <Button className="s4-action s4-action--gold" size="lg">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  <span>Solicitar uma Proposta</span>
                </Button>
              </motion.a>

              <Link to="/contato">
                <Button className="s4-action s4-action--outline" size="lg">
                  Falar com um Especialista
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ========================================================================
         PAINÉIS LADO A LADO: RH (cobre) + FACILITIES (azul-marinho)
         ======================================================================== */}
      <div
        className="s4-panels"
        role="region"
        aria-label="Nossas soluções em RH e Facilities"
      >
        {/* PAINEL RH — cobre/marrom */}
        <aside
          className="s4-panel s4-panel--rh"
          aria-labelledby="rh-panel-title"
        >
          <header className="s4-panel__header">
            <motion.div
              className="s4-panel__header-content"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              variants={revealUp}
            >
              <span className="s4-panel__icon" aria-hidden="true">
                <Users className="h-7 w-7" aria-hidden="true" />
              </span>
              <div className="s4-panel__heading">
                <h2 id="rh-panel-title">Soluções em RH</h2>
                <p>
                  Gestão de pessoas, recrutamento e mão de obra qualificada.
                </p>
              </div>
            </motion.div>
          </header>

          <div className="s4-card-grid" role="list">
            {featuredRhServices.map((service, idx) => (
              <ServicesLandingCard
                key={service.id}
                service={service}
                index={idx}
              />
            ))}
          </div>
        </aside>

        {/* PAINEL FACILITIES — azul-marinho */}
        <aside
          className="s4-panel s4-panel--facilities"
          aria-labelledby="facilities-panel-title"
        >
          <header className="s4-panel__header">
            <motion.div
              className="s4-panel__header-content"
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              variants={revealUp}
            >
              <span className="s4-panel__icon" aria-hidden="true">
                <Building2 className="h-7 w-7" aria-hidden="true" />
              </span>
              <div className="s4-panel__heading">
                <h2 id="facilities-panel-title">Soluções em Facilities</h2>
                <p>
                  Serviços operacionais integrados para seu negócio, com
                  qualidade e segurança.
                </p>
              </div>
            </motion.div>
          </header>

          <div className="s4-card-grid" role="list">
            {featuredFacilitiesServices.map((service, idx) => (
              <ServicesLandingCard
                key={service.id}
                service={service}
                index={idx}
              />
            ))}
          </div>
        </aside>
      </div>

      {/* ========================================================================
         PROCESSO DE CONTRATAÇÃO — 4 etapas horizontais com setas douradas
         ======================================================================== */}
      <section className="s4-process" aria-labelledby="process-title">
        <div className="s4-process__intro">
          <motion.h2
            id="process-title"
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={revealUp}
          >
            Como funciona a contratação
          </motion.h2>
          <motion.p
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={revealUp}
          >
            Um processo estruturado para garantir agilidade e qualidade na
            prestação dos serviços.
          </motion.p>
        </div>

        <motion.ul
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={staggerReveal(0.1)}
          className="s4-process__steps"
          role="list"
        >
          {PROCESS_STEPS.map((step, index) => (
            <motion.li
              key={step.step}
              variants={staggerItem('up')}
              className="s4-step"
            >
              <div className="s4-step__icon" aria-hidden="true">
                <step.icon className="h-6 w-6" aria-hidden="true" />
              </div>
              <div className="s4-step__text">
                <motion.h3
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 + 0.1 }}
                >
                  {step.title}
                </motion.h3>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 + 0.15 }}
                >
                  {step.description}
                </motion.p>
              </div>
              {index < PROCESS_STEPS.length - 1 && (
                <motion.span
                  className="s4-step__connector"
                  aria-hidden="true"
                  animate={{ x: [0, 3, 0] }}
                  transition={{
                    duration: 2.4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-6 w-6"
                  >
                    <path d="M5 12h14M12 5l7 7-7 7" />
                  </svg>
                </motion.span>
              )}
            </motion.li>
          ))}
        </motion.ul>
      </section>

      {/* ========================================================================
         CTA FINAL COMERCIAL — faixa cobre/gradiente com foto à direita (apertão de mão)
         ======================================================================== */}
      <section className="s4-cta" aria-labelledby="cta-title">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
          className="s4-cta__copy"
        >
          <h2 id="cta-title">
            Precisa de profissionais ou serviços terceirizados?
          </h2>
          <p>
            Solicite uma proposta gratuita e descubra como podemos elevar o
            padrão dos seus serviços com excelência operacional.
          </p>
        </motion.div>
        <div className="s4-cta__action">
          <motion.a
            href={getWhatsAppUrl(
              COMPANY.whatsapp,
              WHATSAPP_MESSAGES.services,
            )}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            <Button className="s4-action s4-action--gold" size="lg">
              <Phone className="h-5 w-5" aria-hidden="true" />
              <span>Solicitar uma Proposta</span>
            </Button>
          </motion.a>
        </div>
      </section>

      {/* ========================================================================
         CONTINUAÇÃO — catálogo completo derivado do CMS público
         ======================================================================== */}
      <section
        className="s4-catalog"
        data-testid="services-catalog"
        aria-labelledby="all-services-title"
      >
        <Container>
          <header className="s4-catalog__header">
            <span className="s4-catalog__eyebrow">NOSSAS SOLUÇÕES</span>
            <h2 id="all-services-title">Explore todas as nossas soluções</h2>
            <p>Conheça as demais soluções publicadas pela J&S Empregos LTDA.</p>
          </header>

          <div
            className="s4-catalog__filters"
            role="group"
            aria-label="Filtrar soluções"
          >
            {SERVICES_CATALOG_FILTERS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                className="s4-catalog__filter"
                aria-pressed={activeCatalogFilter === value}
                onClick={() => setActiveCatalogFilter(value)}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            ))}
          </div>

          <div className="s4-catalog__panels">
            <section
              className="s4-catalog-panel s4-catalog-panel--rh"
              data-panel-category="rh"
            >
              <header className="s4-catalog-panel__header">
                <div className="s4-catalog-panel__icon" aria-hidden="true">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <h3>Outras soluções em RH</h3>
                  <p>
                    Serviços para apoiar a gestão de pessoas e o desenvolvimento
                    da sua empresa.
                  </p>
                </div>
              </header>
              {visibleCatalogRhServices.length > 0 ? (
                <div className="s4-catalog-panel__grid" role="list">
                  {visibleCatalogRhServices.map((service, index) => (
                    <ServicesLandingCard
                      key={service.id}
                      service={service}
                      index={index}
                      variant="catalog"
                    />
                  ))}
                </div>
              ) : (
                <p className="s4-catalog__empty">
                  Nenhuma solução publicada nesta categoria.
                </p>
              )}
            </section>

            <section
              className="s4-catalog-panel s4-catalog-panel--operations"
              data-panel-category="operations"
            >
              <header className="s4-catalog-panel__header">
                <div className="s4-catalog-panel__icon" aria-hidden="true">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <h3>Facilities e Terceirização</h3>
                  <p>
                    Serviços operacionais para garantir segurança, conservação e
                    continuidade.
                  </p>
                </div>
              </header>
              {visibleCatalogOperationsServices.length > 0 ? (
                <div className="s4-catalog-panel__grid" role="list">
                  {visibleCatalogOperationsServices.map((service, index) => (
                    <ServicesLandingCard
                      key={service.id}
                      service={service}
                      index={index}
                      variant="catalog"
                    />
                  ))}
                </div>
              ) : (
                <p className="s4-catalog__empty">
                  Nenhuma solução publicada nesta categoria.
                </p>
              )}
            </section>
          </div>
        </Container>
      </section>
    </div>
  );
}
