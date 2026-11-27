import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Phone,
  Shield,
  Zap,
  Users,
  CheckCircle2,
  Handshake,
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
import { SafeImage } from '@/components/ui/SafeImage';
import {
  resolveServiceBanner,
  resolveServiceBannerObjectPosition,
} from '@/lib/images/image-resolver';
import { COMPANY, WHATSAPP_MESSAGES, getWhatsAppUrl } from '@/config';
import { ServicesLandingCard } from '@/components/servicos-premium/ServicesLandingCard';

import './servicos-landing.css';

export default function Servicos() {
  const { services, isLoading, error, isEmpty, refetch } = usePublicServices();

  const rhServices = services.filter((s) => s.category === 'rh');
  const facilitiesServices = services.filter(
    (s) => s.category === 'facilities' || s.category === 'terceirizacao',
  );

  // Hero banner - use facilities as default for hero background
  const heroBanner = resolveServiceBanner(undefined, {
    slug: 'facilities',
    fallbackType: 'servicos',
  });
  const heroBannerPosition = resolveServiceBannerObjectPosition({
    slug: 'facilities',
  });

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
    <div className="jse-services-premium">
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
         HERO COMERCIAL FOTOGRÁFICO
         ======================================================================== */}
      <section className="hero-commercial" aria-labelledby="hero-title">
        <div className="hero-commercial__bg" aria-hidden="true" />
        <motion.div
          initial={{ opacity: 0, scale: 1.05 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.25, 0.4, 0.25, 1] }}
          className="hero-commercial__image-wrapper"
        >
          <SafeImage
            src={heroBanner}
            alt="Equipe J&S Empregos em operação"
            className="hero-commercial__image"
            loading="eager"
            decoding="async"
            style={{ objectPosition: heroBannerPosition }}
          />
        </motion.div>
        <div className="hero-commercial__overlay" aria-hidden="true" />

        <div className="hero-commercial__content">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.1, ease: 'easeOut' }}
          >
            <span className="hero-commercial__badge">
              <Users className="h-4 w-4" aria-hidden="true" />
              NOSSOS SERVIÇOS
            </span>

            <motion.h1
              id="hero-title"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
              className="hero-commercial__title"
            >
              Soluções completas em RH e{' '}
              <span className="hero-commercial__title--gold">Facilities</span>{' '}
              para sua empresa
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="hero-commercial__description"
            >
              Equipes qualificadas, processos ágeis, qualidade e segurança —
              terceirização com excelência operacional.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="hero-commercial__ctas"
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
                <Button className="hero-commercial__cta-primary" size="lg">
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  Solicitar uma Proposta
                </Button>
              </motion.a>

              <Link to="/contato">
                <Button className="hero-commercial__cta-secondary" size="lg">
                  Falar com um Especialista
                  <ArrowRight className="h-5 w-5" aria-hidden="true" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
          aria-hidden="true"
        >
          <span className="text-muted-foreground mb-2 text-xs font-medium">
            Role para explorar nossos serviços
          </span>
          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ArrowRight className="text-primary h-6 w-6 rotate-90" />
          </motion.div>
        </motion.div>
      </section>

      {/* ========================================================================
         PAINÉIS LADO A LADO: RH (marrom/cobre) + FACILITIES (azul-marinho)
         ======================================================================== */}
      <Section className="panels-section" aria-labelledby="panels-title">
        <Container>
          <div id="panels-title" className="sr-only" aria-hidden="true">
            Nossas soluções em RH e Facilities
          </div>

          <div className="panels-grid">
            {/* PAINEL RH — marrom/cobre */}
            <aside className="panel panel--rh" aria-labelledby="rh-panel-title">
              <header className="panel__header">
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: '-100px' }}
                  variants={revealUp}
                >
                  <span className="panel__badge">
                    <Users className="h-4 w-4" aria-hidden="true" />
                    Soluções em RH
                  </span>
                  <h2 id="rh-panel-title" className="panel__title">
                    Recrutamento, Seleção e Gestão de Pessoas
                  </h2>
                  <p className="panel__subtitle">
                    Encontramos o profissional certo para sua equipe com
                    agilidade, assertividade e conformidade total.
                  </p>
                </motion.div>
              </header>

              <div className="panel__cards" role="list">
                {rhServices.map((service, idx) => (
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
              className="panel panel--facilities"
              aria-labelledby="facilities-panel-title"
            >
              <header className="panel__header">
                <motion.div
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, margin: '-100px' }}
                  variants={revealUp}
                >
                  <span className="panel__badge">
                    <Handshake className="h-4 w-4" aria-hidden="true" />
                    Soluções Operacionais
                  </span>
                  <h2 id="facilities-panel-title" className="panel__title">
                    Facilities e Terceirização
                  </h2>
                  <p className="panel__subtitle">
                    Limpeza, portaria, controle de acesso, zeladoria, jardinagem
                    e manutenção. Equipes treinadas, gestão integrada.
                  </p>
                </motion.div>
              </header>

              <div className="panel__cards" role="list">
                {facilitiesServices.map((service, idx) => (
                  <ServicesLandingCard
                    key={service.id}
                    service={service}
                    index={idx}
                  />
                ))}
              </div>
            </aside>
          </div>
        </Container>
      </Section>

      {/* ========================================================================
         PROCESSO DE CONTRATAÇÃO — 4 ETAPAS
         ======================================================================== */}
      <Section className="process-section" aria-labelledby="process-title">
        <Container>
          <motion.header
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={staggerReveal(0.15)}
            className="process-header"
          >
            <span className="process-badge">
              <Zap className="h-4 w-4" aria-hidden="true" />
              Processo Simples
            </span>
            <h2 id="process-title" className="process-title">
              Como funciona a contratação
            </h2>
            <p className="process-subtitle">
              Um processo estruturado para garantir agilidade e qualidade na
              prestação dos serviços.
            </p>
          </motion.header>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerReveal(0.1)}
            className="process-steps"
          >
            {[
              {
                step: '01',
                title: 'Solicitação',
                description:
                  'Entre em contato pelo site ou WhatsApp com suas necessidades.',
                icon: Phone,
              },
              {
                step: '02',
                title: 'Avaliação',
                description:
                  'Nossa equipe avalia o perfil e prepara uma proposta personalizada.',
                icon: CheckCircle2,
              },
              {
                step: '03',
                title: 'Proposta',
                description:
                  'Apresentamos a solução ideal com custos e prazos detalhados.',
                icon: Shield,
              },
              {
                step: '04',
                title: 'Implantação',
                description:
                  'Iniciamos a operação com profissionais treinados e equipados.',
                icon: Zap,
              },
            ].map((step, index) => (
              <motion.article
                key={step.step}
                variants={staggerItem('up')}
                className="process-step"
              >
                <div className="process-step__number">{step.step}</div>
                <div className="process-step__icon">
                  <step.icon className="h-6 w-6" aria-hidden="true" />
                </div>
                <motion.h3
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 + 0.1 }}
                  className="process-step__title"
                >
                  {step.title}
                </motion.h3>
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.1 + 0.15 }}
                  className="process-step__description"
                >
                  {step.description}
                </motion.p>
              </motion.article>
            ))}
          </motion.div>
        </Container>
      </Section>

      {/* ========================================================================
         CTA FINAL COMERCIAL — faixa fotográfica cobre/marrom
         ======================================================================== */}
      <Section className="cta-final" aria-labelledby="cta-title">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
            className="cta-final__card"
          >
            <div className="cta-final__bg-image" aria-hidden="true">
              <SafeImage
                src="/images/servicos/facilities/facilities-real.webp"
                alt=""
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="cta-final__overlay" aria-hidden="true" />

            <div className="cta-final__content">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: 0.1 }}
              >
                <h2 id="cta-title" className="cta-final__title">
                  Precisa de profissionais ou serviços terceirizados?
                </h2>
                <p className="cta-final__description">
                  Solicite uma proposta gratuita e descubra como podemos elevar
                  o padrão dos seus serviços com excelência operacional.
                </p>

                <div className="cta-final__ctas">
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
                    <Button className="cta-final__cta" size="lg">
                      <Phone className="h-5 w-5" aria-hidden="true" />
                      Solicitar Proposta pelo WhatsApp
                    </Button>
                  </motion.a>

                  <Link to="/contato">
                    <Button
                      variant="outline"
                      size="lg"
                      className="border-border/30 text-foreground hover:bg-muted"
                    >
                      Fale Conosco pelo Site
                      <ArrowRight className="h-5 w-5" aria-hidden="true" />
                    </Button>
                  </Link>
                </div>
              </motion.div>
            </div>
          </motion.div>
        </Container>
      </Section>
    </div>
  );
}
