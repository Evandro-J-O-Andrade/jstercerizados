import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Phone,
  Shield,
  Zap,
  Users,
  Building2,
  Sparkles,
  CheckCircle2,
  Clock,
  MapPin,
} from 'lucide-react';
import { staggerReveal, revealUp } from '@/animations/scroll';
import { staggerItem } from '@/animations/fade';
import { Section } from '@/components/sections/Section';
import { ServiceCard } from '@/components/sections/ServiceCard';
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
  resolveServiceCover,
  resolveServiceCoverObjectPosition,
  resolveServiceBanner,
} from '@/lib/images/image-resolver';
import { COMPANY, WHATSAPP_MESSAGES, getWhatsAppUrl } from '@/config';

export default function Servicos() {
  const { services, isLoading, error, isEmpty, refetch } = usePublicServices();

  const rhServices = services.filter((s) => s.category === 'rh');
  const facilitiesServices = services.filter(
    (s) => s.category === 'facilities' || s.category === 'terceirizacao',
  );

  // Hero image - use a premium banner for services
  const heroImage = resolveServiceBanner(undefined, {
    slug: 'facilities',
    fallbackType: 'servicos',
  });
  const heroObjectPosition = resolveServiceCoverObjectPosition({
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

      {/* PREMIUM HERO SECTION */}
      <section className="jse-public-hero jse-public-hero--viewport relative flex min-h-[80dvh] items-center overflow-hidden pt-16 lg:pt-20">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_30%_50%,hsla(215,35%,25%,0.3),transparent_70%)]" />

        <motion.div
          initial={{ opacity: 0, scale: 1.1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.2, ease: [0.25, 0.4, 0.25, 1] }}
          className="absolute inset-0"
        >
          <SafeImage
            src={heroImage}
            alt="Soluções J&S Empregos - RH e Facilities"
            className="h-full w-full object-cover"
            loading="eager"
            decoding="async"
            style={{ objectPosition: heroObjectPosition }}
          />
          <img
            src="/images/hero/hero-overlay.svg"
            alt=""
            className="absolute inset-0 h-full w-full object-cover opacity-65"
            aria-hidden="true"
          />
        </motion.div>

        <div className="from-background/95 via-background/70 absolute inset-0 bg-gradient-to-r to-transparent" />
        <div className="from-background via-background/30 to-background/10 absolute inset-0 bg-gradient-to-t" />

        <img
          src="/images/backgrounds/hero-grid.svg"
          alt=""
          className="absolute inset-0 h-full w-full opacity-80"
          aria-hidden="true"
        />

        <img
          src="/images/brand/watermark-logo.svg"
          alt=""
          className="absolute right-0 bottom-0 h-[400px] w-[400px] opacity-[0.03] blur-[1px]"
          aria-hidden="true"
        />

        {/* Hero Content */}
        <div className="relative z-10 mx-auto flex min-h-[calc(80dvh-5rem)] w-full max-w-[1920px] flex-col px-4 py-24 sm:px-6 lg:px-8 xl:max-w-[2200px] xl:px-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          >
            <div className="bg-primary/10 text-primary border-primary/20 mb-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium backdrop-blur">
              <Shield className="h-4 w-4" />
              <span>Soluções Completas</span>
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3, ease: 'easeOut' }}
              className="text-foreground text-4xl leading-tight font-extrabold tracking-tight sm:text-5xl lg:text-6xl"
            >
              Serviços que <span className="text-primary">impulsionam</span> seu
              negócio
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.4 }}
              className="text-muted-foreground mt-6 max-w-2xl text-lg leading-relaxed"
            >
              Recursos Humanos, Facilities e Terceirização com excelência
              operacional, SLA garantido e profissionais certificados. Mais de{' '}
              {COMPANY.yearsOfExperience}+ anos atendendo empresas em{' '}
              {COMPANY.citiesCovered} cidades.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.5 }}
              className="mt-8 flex flex-wrap gap-4"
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
                <Button variant="secondary" size="lg">
                  <Phone className="mr-2 h-5 w-5" />
                  Solicitar Orçamento
                </Button>
              </motion.a>

              <Link to="/contato">
                <Button variant="outline" size="lg">
                  Fale Conosco
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </motion.div>
          </motion.div>

          {/* Trust indicators */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="mt-16 flex flex-wrap items-center gap-8 text-sm md:gap-12"
          >
            <div className="text-muted-foreground flex items-center gap-2">
              <Shield className="text-primary h-5 w-5" />
              <span>{COMPANY.professionals}+ Profissionais</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-2">
              <Clock className="text-primary h-5 w-5" />
              <span>{COMPANY.yearsOfExperience}+ Anos de Experiência</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-2">
              <Building2 className="text-primary h-5 w-5" />
              <span>{COMPANY.clientsServed}+ Clientes Atendidos</span>
            </div>
            <div className="text-muted-foreground flex items-center gap-2">
              <MapPin className="text-primary h-5 w-5" />
              <span>{COMPANY.citiesCovered} Cidades</span>
            </div>
          </motion.div>
        </div>

        <motion.div
          className="absolute bottom-8 left-1/2 flex -translate-x-1/2 flex-col items-center"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 0.8 }}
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

      {/* STATS BAR */}
      <Section className="bg-surface-alt">
        <Container>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={staggerReveal(0.15)}
            className="grid grid-cols-2 gap-6 md:grid-cols-4"
          >
            {[
              {
                label: 'Profissionais',
                value: COMPANY.professionals.toLocaleString('pt-BR') + '+',
                icon: Users,
              },
              {
                label: 'Anos de Experiência',
                value: COMPANY.yearsOfExperience + '+',
                icon: Clock,
              },
              {
                label: 'Clientes Atendidos',
                value: COMPANY.clientsServed.toLocaleString('pt-BR') + '+',
                icon: Building2,
              },
              {
                label: 'Cidades Cobertas',
                value: COMPANY.citiesCovered.toString(),
                icon: MapPin,
              },
            ].map((stat) => (
              <motion.div
                key={stat.label}
                variants={staggerItem('up')}
                className="text-center"
              >
                <div className="bg-primary/10 text-primary mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                  <stat.icon className="h-6 w-6" />
                </div>
                <p className="text-foreground text-3xl font-bold">
                  {stat.value}
                </p>
                <p className="text-muted-foreground text-sm">{stat.label}</p>
              </motion.div>
            ))}
          </motion.div>
        </Container>
      </Section>

      {/* SOLUÇÕES EM RH */}
      {rhServices.length > 0 && (
        <Section>
          <Container>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              variants={staggerReveal(0.15)}
              className="mb-12 text-center"
            >
              <motion.div
                variants={revealUp}
                className="bg-primary/10 text-primary border-primary/20 mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
              >
                <Users className="h-4 w-4" />
                <span>Soluções em RH</span>
              </motion.div>
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Recrutamento, Seleção e Gestão de Pessoas
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Encontramos o profissional certo para sua equipe com agilidade,
                assertividade e conformidade total.
              </motion.p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerReveal(0.1)}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {rhServices.map((service, index) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  index={index}
                  variant="premium"
                />
              ))}
            </motion.div>
          </Container>
        </Section>
      )}

      {/* SOLUÇÕES OPERACIONAIS (FACILITIES) */}
      {facilitiesServices.length > 0 && (
        <Section className="bg-surface-alt">
          <Container>
            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-100px' }}
              variants={staggerReveal(0.15)}
              className="mb-12 text-center"
            >
              <motion.div
                variants={revealUp}
                className="bg-amber/10 border-amber/20 mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium text-amber-700"
              >
                <Sparkles className="h-4 w-4" />
                <span>Soluções Operacionais</span>
              </motion.div>
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Facilities e Terceirização
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Limpeza, portaria, controle de acesso, zeladoria, jardinagem e
                manutenção. Equipes treinadas, gestão integrada e SLA garantido.
              </motion.p>
            </motion.div>

            <motion.div
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              variants={staggerReveal(0.1)}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
            >
              {facilitiesServices.map((service, index) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  index={index}
                  variant="premium"
                />
              ))}
            </motion.div>
          </Container>
        </Section>
      )}

      {/* VITRINE FOTOGRÁFICA DE SERVIÇOS */}
      <Section>
        <Container>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={staggerReveal(0.15)}
            className="mb-12 text-center"
          >
            <motion.div
              variants={revealUp}
              className="bg-primary/10 text-primary border-primary/20 mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Vitrine de Serviços</span>
            </motion.div>
            <motion.h2
              variants={revealUp}
              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Conheça nossos serviços em ação
            </motion.h2>
            <motion.p
              variants={revealUp}
              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Imagens reais das nossas operações, equipes e resultados.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerReveal(0.1)}
            className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            {/* Featured service showcases with larger images */}
            {[
              {
                title: 'Limpeza Profissional',
                slug: 'limpeza',
                description:
                  'Limpeza corporativa, pós-obra, vidros e fachadas com produtos ecológicos.',
                href: '/servicos/facilities',
                benefits: ['Ecológico', 'Certificado', 'SLA'],
              },
              {
                title: 'Portaria e Controle de Acesso',
                slug: 'controle-de-acesso',
                description:
                  'Portaria 24h, recepção, controle de fluxo e monitoramento para empresas e condomínios.',
                href: '/servicos/controle-acesso',
                benefits: ['24/7', 'Tecnologia', 'Treinado'],
              },
              {
                title: 'Jardinagem e Paisagismo',
                slug: 'jardinagem',
                description:
                  'Manutenção de áreas verdes, paisagismo corporativo e conservação ambiental.',
                href: '/servicos/jardinagem',
                benefits: ['Sustentável', 'Design', 'Manutenção'],
              },
            ].map((showcase, _index) => {
              const coverSrc = resolveServiceCover(undefined, {
                slug: showcase.slug,
                fallbackType: 'servicos',
              });
              const objectPos = resolveServiceCoverObjectPosition({
                slug: showcase.slug,
              });

              return (
                <motion.div
                  key={showcase.title}
                  variants={staggerItem('up')}
                  whileHover={{ y: -6, scale: 1.01 }}
                  className="group border-border bg-card shadow-premium hover:shadow-glow relative overflow-hidden rounded-2xl border transition-all duration-300"
                >
                  <Link to={showcase.href} className="block h-full">
                    <div className="relative h-56 overflow-hidden">
                      <SafeImage
                        src={coverSrc}
                        alt={showcase.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        style={{
                          objectFit: 'cover',
                          objectPosition: objectPos,
                        }}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                      <div className="absolute right-4 bottom-4 left-4 text-white">
                        <h3 className="text-xl font-bold">{showcase.title}</h3>
                        <p className="mt-1 line-clamp-2 text-sm opacity-90">
                          {showcase.description}
                        </p>
                      </div>
                    </div>
                    <div className="p-5">
                      <div className="mb-3 flex flex-wrap gap-1">
                        {showcase.benefits.map((benefit) => (
                          <span
                            key={benefit}
                            className="bg-primary/10 text-primary border-primary/20 rounded-full border px-2.5 py-0.5 text-xs font-medium"
                          >
                            {benefit}
                          </span>
                        ))}
                      </div>
                      <div className="text-primary flex items-center font-medium transition-transform group-hover:translate-x-1">
                        Explorar solução
                        <ArrowRight className="ml-1 h-4 w-4" />
                      </div>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </Container>
      </Section>

      {/* COMO FUNCIONA A CONTRATAÇÃO */}
      <Section className="bg-surface-alt">
        <Container>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            variants={staggerReveal(0.15)}
            className="mb-12 text-center"
          >
            <motion.div
              variants={revealUp}
              className="bg-primary/10 text-primary border-primary/20 mb-4 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium"
            >
              <Zap className="h-4 w-4" />
              <span>Processo Simples</span>
            </motion.div>
            <motion.h2
              variants={revealUp}
              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Como funciona a contratação
            </motion.h2>
            <motion.p
              variants={revealUp}
              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Um processo estruturado para garantir agilidade e qualidade na
              prestação dos serviços.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            variants={staggerReveal(0.1)}
            className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4"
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
                title: 'Análise',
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
                title: 'Execução',
                description:
                  'Iniciamos a operação com profissionais treinados e equipados.',
                icon: Zap,
              },
            ].map((step, index) => (
              <motion.div
                key={step.step}
                variants={staggerItem('up')}
                className="relative text-center"
              >
                {index < 3 && (
                  <div className="bg-border absolute top-10 right-[-2rem] left-[calc(50%+2rem)] hidden h-0.5 md:block" />
                )}
                <div className="bg-primary/10 text-primary mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full text-2xl font-bold">
                  <motion.span
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  >
                    {step.step}
                  </motion.span>
                </div>
                <div className="bg-primary/10 text-primary mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full">
                  <step.icon className="h-6 w-6" />
                </div>
                <motion.h3
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.15 + 0.1 }}
                  className="text-foreground mb-2 text-lg font-semibold"
                >
                  {step.title}
                </motion.h3>
                <motion.p
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: index * 0.15 + 0.15 }}
                  className="text-muted-foreground text-sm leading-relaxed"
                >
                  {step.description}
                </motion.p>
              </motion.div>
            ))}
          </motion.div>
        </Container>
      </Section>

      {/* CTA COMERCIAL FINAL */}
      <Section className="bg-muted">
        <Container>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: [0.25, 0.4, 0.25, 1] }}
            className="relative overflow-hidden rounded-3xl p-8 text-center sm:p-12"
          >
            <div className="animate-pulse-glow absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,hsla(var(--primary),0.15),transparent_60%)]" />
            <div className="bg-primary/5 animate-float-slow absolute -top-20 -right-20 h-60 w-60 rounded-full blur-3xl" />
            <div className="bg-primary/5 animate-float-medium absolute -bottom-20 -left-20 h-60 w-60 rounded-full blur-3xl" />

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
              className="relative"
            >
              <h2 className="text-foreground text-3xl font-bold sm:text-4xl">
                Precisa de profissionais ou serviços terceirizados?
              </h2>
              <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-lg">
                Solicite uma proposta gratuita e descubra como podemos elevar o
                padrão dos seus serviços com excelência operacional.
              </p>

              <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:justify-center">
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
                  <Button
                    variant="secondary"
                    size="lg"
                    className="w-full sm:w-auto"
                  >
                    <Phone className="mr-2 h-5 w-5" />
                    Solicitar Orçamento pelo WhatsApp
                  </Button>
                </motion.a>

                <Link to="/contato">
                  <Button
                    variant="outline"
                    size="lg"
                    className="border-border/30 text-foreground hover:bg-muted w-full sm:w-auto"
                  >
                    Fale Conosco pelo Site
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </motion.div>
          </motion.div>
        </Container>
      </Section>
    </>
  );
}
