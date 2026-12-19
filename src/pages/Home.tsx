import { motion } from 'framer-motion';

import { useMemo } from 'react';

import { Link } from 'react-router-dom';

import {
  Users,
  Building2,
  Briefcase,
  Zap,
  CheckCircle2,
  Heart,
  ArrowRight,
  Phone,
  Handshake,
} from 'lucide-react';

import { Button } from '@/components/ui/Button';

import { Section } from '@/components/sections/Section';

import { HeroSplit } from '@/components/sections/HeroSplit';

import { SEO } from '@/components/ui/SEO';
import { SEO_PAGES } from '@/config/seoPages';
import { Container } from '@/components/common/Container';

import { staggerReveal, revealUp } from '@/animations/scroll';

import { staggerItem } from '@/animations/fade';

import { usePublicJobsAsVagas } from '@/hooks/useJobs';
import { usePublicServices } from '@/hooks/useServices';
import { VacancyCard } from '@/components/vagas/VacancyCard';
import { HERO_SLIDES } from '@/content/homeHero';

import { SafeImage } from '@/components/ui/SafeImage';
import { ResponsiveMedia } from '@/components/media/ResponsiveMedia';

import { ServiceCard } from '@/components/sections/ServiceCard';

import { useCompaniesByType } from '@/hooks/useCompanies';

import { mapPublicCompanyByTypeToClientVisual } from '@/types/domain/client-visual';

import type { ClientVisual } from '@/types/domain/client-visual';

const heroSlides = HERO_SLIDES.map((slide) => ({
  id: slide.id,

  image: slide.image,

  alt: slide.imageAlt,

  eyebrow: (
    <span className="flex items-center gap-2">
      <slide.eyebrowIcon className="h-4 w-4" />

      {slide.eyebrow}
    </span>
  ),

  title: slide.title,

  description: slide.description,

  cta: (
    <>
      <Link to={slide.primaryCta.href}>
        <Button
          variant="secondary"

          size="xl"

          className="shadow-glow-lg h-14 rounded-[18px] px-8 py-4 text-base motion-safe:duration-300"
        >
          {slide.primaryCta.label}

          <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </Link>

      <Link to={slide.secondaryCta.href}>
        <Button
          variant="outline"

          size="xl"

          className="border-border/30 text-foreground hover:bg-muted h-14 rounded-[18px] px-8 py-4 text-base backdrop-blur motion-safe:duration-300"
        >
          {slide.secondaryCta.label}

          <ArrowRight className="ml-2 h-5 w-5" />
        </Button>
      </Link>

      <div className="text-muted-foreground mt-6 flex flex-col gap-3 text-sm">
        <span>Está procurando uma oportunidade?</span>

        <Link to={slide.candidateCta.href}>
          <Button variant="ghost" size="sm">
            {slide.candidateCta.label}

            <ArrowRight className="ml-1 h-4 w-4" />
          </Button>
        </Link>
      </div>
    </>
  ),
}));

const differentials = [
  {
    title: 'Atendimento rápido',

    description: 'Respostas ágeis para candidatos e empresas, sem burocracia.',

    icon: Zap,
  },

  {
    title: 'Empresas parceiras',

    description: 'Rede de empresas confiantes que contratam pela J&S.',

    icon: Building2,
  },

  {
    title: 'Equipe especializada em RH',

    description: 'Profissionais com experiência em recrutamento e seleção.',

    icon: Users,
  },

  {
    title: 'Processos seletivos eficientes',

    description:
      'Metodologia rápida e humanizada para reduzir o tempo de contratação.',

    icon: CheckCircle2,
  },

  {
    title: 'Atendimento humanizado',

    description: 'Acompanhamento próximo para candidatos e empresas.',

    icon: Heart,
  },

  {
    title: 'Experiência em terceirização e facilities',

    description: 'Soluções operacionais integradas com conformidade total.',

    icon: Briefcase,
  },
];

const candidateSolution = {
  title: 'Banco de Talentos',
  description:
    'Cadastre seu currículo e seja encontrado por empresas parceiras.',
  href: '/trabalhe-conosco',
  icon: Users,
};

export default function Home() {
  const { jobs: dbJobs } = usePublicJobsAsVagas({ limit: 4 });
  const {
    services: publicServices,
    isLoading: servicesLoading,
    error: servicesError,
  } = usePublicServices();

  const { companies } = useCompaniesByType('client');

  const destaques = useMemo(
    () => dbJobs.slice(0, 4),

    [dbJobs],
  );

  const facilitiesServices = useMemo(
    () =>
      publicServices
        .filter(
          (service) =>
            service.category === 'facilities' ||
            service.category === 'terceirizacao',
        )
        .slice(0, 4),
    [publicServices],
  );

  const rhServices = useMemo(
    () =>
      publicServices.filter((service) => service.category === 'rh').slice(0, 5),
    [publicServices],
  );

  const confirmedClients: ClientVisual[] = useMemo(() => {
    return companies
      .filter((row) => row.company_name)
      .map(mapPublicCompanyByTypeToClientVisual)
      .filter((client) => client.name && client.logo);
  }, [companies]);

  return (
    <div>
      <SEO
        title={SEO_PAGES['/'].title}
        description={SEO_PAGES['/'].description}
        keywords={SEO_PAGES['/'].keywords}
        type="WebSite"
      />

      {/* 1. CINEMATIC HERO */}

      <HeroSplit slides={heroSlides} interval={6000} />

      {/* 2. CONSULTORIA EM RH / SOLUÇÕES PARA EMPRESAS */}

      <Section className="bg-surface-alt">
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.2)}

            className="mb-12 text-center"
          >
            <motion.h2
              variants={revealUp}

              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Consultoria em Recursos Humanos e soluções para empresas
            </motion.h2>

            <motion.p
              variants={revealUp}

              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Assessoria em Recursos Humanos, recrutamento, mão de obra
              temporária, terceirização e facilities para sua empresa.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true }}

            variants={staggerReveal(0.1)}

            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {servicesLoading &&
              Array.from({ length: 5 }, (_, index) => (
                <div
                  key={`rh-service-skeleton-${index}`}
                  className="bg-card border-border h-[300px] animate-pulse rounded-2xl border"
                  aria-hidden="true"
                />
              ))}

            {!servicesLoading &&
              rhServices.map((service, index) => (
                <motion.div key={service.id} variants={staggerItem('up')}>
                  <ServiceCard
                    service={service}
                    index={index}
                    variant="premium"
                  />
                </motion.div>
              ))}

            {!servicesLoading && rhServices.length === 0 && (
              <p className="text-muted-foreground col-span-full text-center">
                {servicesError
                  ? 'Não foi possível carregar os serviços de Recursos Humanos publicados.'
                  : 'Nenhum serviço de Recursos Humanos publicado no momento.'}
              </p>
            )}

            <motion.div variants={staggerItem('up')} className="min-h-[320px]">
              <Link
                to={candidateSolution.href}
                className="group bg-card border-border hover:border-primary/30 focus-visible:ring-primary shadow-premium hover:shadow-glow relative flex h-full flex-col overflow-hidden rounded-2xl border transition-all duration-300 focus-visible:ring-2 focus-visible:outline-none"
              >
                <div className="bg-primary/10 absolute inset-x-0 top-0 h-1 opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                <div className="relative overflow-hidden">
                  <ResponsiveMedia
                    src="/images/servicos/banco-de-talentos/banco-de-talentos -real.jpg"
                    alt="Profissionais reunidos em ambiente corporativo para o Banco de Talentos"
                    ratio="card"
                    focalX="center"
                    focalY="35%"
                    fit="cover"
                    className="aspect-[4/3] w-full transition-transform duration-700 group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
                  <div className="absolute right-3 bottom-3 left-3">
                    <span className="inline-block rounded-full border border-violet-200 bg-violet-100 px-2.5 py-0.5 text-xs font-medium text-violet-700">
                      Para Candidatos
                    </span>
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="mb-2 flex items-center gap-2">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-100 text-violet-700">
                      <candidateSolution.icon className="h-4 w-4" />
                    </div>
                    <h3 className="text-foreground text-base font-semibold">
                      {candidateSolution.title}
                    </h3>
                  </div>
                  <p className="text-muted-foreground mb-3 line-clamp-2 flex-1 text-sm">
                    {candidateSolution.description}
                  </p>
                  <div className="text-primary mt-auto flex items-center text-sm font-medium transition-transform duration-300 group-hover:translate-x-1">
                    Saiba mais
                    <ArrowRight className="ml-1 h-4 w-4" />
                  </div>
                </div>
              </Link>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}

            whileInView={{ opacity: 1, y: 0 }}

            viewport={{ once: true }}

            className="mt-10 text-center"
          >
            <Link to="/empresas">
              <Button variant="secondary" size="lg">
                Solicitar Orçamento
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
        </Container>
      </Section>

      {/* 3. FACILITIES */}

      <Section>
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.2)}

            className="mb-12 text-center"
          >
            <motion.h2
              variants={revealUp}

              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Soluções em Facilities
            </motion.h2>

            <motion.p
              variants={revealUp}

              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Limpeza, controle de acesso, jardinagem e recepção. Serviços
              operacionais integrados para sua empresa.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true }}

            variants={staggerReveal(0.1)}

            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
          >
            {servicesLoading &&
              Array.from({ length: 4 }, (_, index) => (
                <div
                  key={`service-skeleton-${index}`}
                  className="bg-card border-border h-[260px] animate-pulse rounded-2xl border"
                  aria-hidden="true"
                />
              ))}

            {!servicesLoading &&
              facilitiesServices.map((service, index) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  index={index}
                  variant="compact"
                />
              ))}

            {!servicesLoading && facilitiesServices.length === 0 && (
              <p className="text-muted-foreground col-span-full text-center">
                {servicesError
                  ? 'Não foi possível carregar os serviços publicados.'
                  : 'Nenhum serviço operacional publicado no momento.'}
              </p>
            )}
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}

            whileInView={{ opacity: 1, y: 0 }}

            viewport={{ once: true }}

            className="mt-10 text-center"
          >
            <Link to="/servicos">
              <Button variant="secondary" size="lg">
                Conheça nossas soluções
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
          </motion.div>
        </Container>
      </Section>

      {/* 4. PARA CANDIDATOS */}

      <Section className="bg-surface-alt">
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.2)}

            className="mb-12 text-center"
          >
            <motion.h2
              variants={revealUp}

              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Para Candidatos
            </motion.h2>

            <motion.p
              variants={revealUp}

              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Encontre oportunidades, acompanhe suas candidaturas e mantenha seu
              currículo atualizado.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true }}

            variants={staggerReveal(0.1)}

            className="grid grid-cols-1 gap-6 md:grid-cols-2"
          >
            <motion.div
              variants={staggerItem('up')}

              className="bg-card border-border hover:border-primary/30 rounded-2xl border p-8 transition-all duration-300"
            >
              <h3 className="text-foreground mb-2 text-xl font-semibold">
                Já é candidato?
              </h3>

              <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
                Faça seu login e acompanhe suas oportunidades. Receba novas
                vagas, acompanhe candidaturas e mantenha seu currículo sempre
                atualizado.
              </p>

              <Link to="/login">
                <Button variant="primary" size="lg" className="w-full">
                  Fazer login
                </Button>
              </Link>
            </motion.div>

            <motion.div
              variants={staggerItem('up')}

              className="bg-card border-border hover:border-primary/30 rounded-2xl border p-8 transition-all duration-300"
            >
              <h3 className="text-foreground mb-2 text-xl font-semibold">
                Ainda não tem cadastro?
              </h3>

              <p className="text-muted-foreground mb-6 text-sm leading-relaxed">
                Cadastre seu currículo gratuitamente e seja visto pelas melhores
                empresas. É rápido, gratuito e você só precisa preencher uma
                vez.
              </p>

              <Link to="/trabalhe-conosco">
                <Button variant="secondary" size="lg" className="w-full">
                  Cadastrar currículo
                </Button>
              </Link>
            </motion.div>
          </motion.div>
        </Container>
      </Section>

      {/* 5. VAGAS EM DESTAQUE */}

      <Section>
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.15)}

            className="mb-12 flex items-end justify-between"
          >
            <motion.div variants={revealUp}>
              <motion.h2
                variants={revealUp}

                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Vagas em Destaque
              </motion.h2>

              <motion.p
                variants={revealUp}

                className="text-muted-foreground mt-4 max-w-2xl text-lg"
              >
                Confira as oportunidades disponíveis no momento.
              </motion.p>
            </motion.div>

            <Link to="/vagas/">
              <Button variant="outline" size="sm">
                Ver todas as vagas
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </motion.div>

          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true }}

            variants={staggerReveal(0.1)}

            className="3xl:grid-cols-5 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4"
          >
            {destaques.map((vaga) => (
              <motion.div key={vaga.id} variants={staggerItem('up')}>
                <VacancyCard vaga={vaga} />
              </motion.div>
            ))}
          </motion.div>
        </Container>
      </Section>

      {/* 6. DIFERENCIAIS J&S */}

      <Section className="bg-surface-alt">
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.15)}

            className="mb-12 text-center"
          >
            <motion.h2
              variants={revealUp}

              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Por que escolher a J&S
            </motion.h2>

            <motion.p
              variants={revealUp}

              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Atendimento especializado em RH com foco em resultados para
              empresas e candidatos.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true }}

            variants={staggerReveal(0.1)}

            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
          >
            {differentials.map((item) => (
              <motion.div
                key={item.title}

                variants={staggerItem('up')}

                className="bg-card border-border hover:border-primary/30 rounded-2xl border p-6 transition-all duration-300"
              >
                <div className="bg-primary/10 text-primary mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                  <item.icon className="h-6 w-6" />
                </div>

                <h3 className="text-foreground mb-2 text-lg font-semibold">
                  {item.title}
                </h3>

                <p className="text-muted-foreground text-sm leading-relaxed">
                  {item.description}
                </p>
              </motion.div>
            ))}
          </motion.div>
        </Container>
      </Section>

      {/* 7. RELACIONAMENTOS */}

      <Section>
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.2)}

            className="mb-12 text-center"
          >
            <motion.h2
              variants={revealUp}

              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Relacionamentos que fazem parte da nossa história
            </motion.h2>

            <motion.p
              variants={revealUp}

              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Clientes, parceiros e fornecedores que caminham ao nosso lado.
            </motion.p>
          </motion.div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <motion.div
              initial="hidden"

              whileInView="visible"

              viewport={{ once: true }}

              variants={staggerReveal(0.1)}

              className="bg-card border-border hover:border-primary/30 rounded-2xl border p-6 text-center transition-all duration-300"
            >
              <Building2 className="text-primary mx-auto mb-4 h-10 w-10" />

              <h3 className="text-foreground text-lg font-semibold">
                Clientes
              </h3>

              <p className="text-muted-foreground mt-2 text-sm">
                Abarca Móveis, Vector, Mistral Vidros e outros que confiam na
                J&S.
              </p>

              <Link
                to="/clientes"

                className="text-primary hover:text-primary/80 mt-4 inline-flex items-center gap-1 text-sm font-medium transition-colors"
              >
                Conheça nossos clientes
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              initial="hidden"

              whileInView="visible"

              viewport={{ once: true }}

              variants={staggerReveal(0.1)}

              className="bg-card border-border hover:border-primary/30 rounded-2xl border p-6 text-center transition-all duration-300"
            >
              <Handshake className="text-primary mx-auto mb-4 h-10 w-10" />

              <h3 className="text-foreground text-lg font-semibold">
                Parceiros
              </h3>

              <p className="text-muted-foreground mt-2 text-sm">
                Rede estratégica que amplia nossas soluções e eficiência.
              </p>

              <Link
                to="/parceiros"

                className="text-primary hover:text-primary/80 mt-4 inline-flex items-center gap-1 text-sm font-medium transition-colors"
              >
                Seja nosso parceiro
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              initial="hidden"

              whileInView="visible"

              viewport={{ once: true }}

              variants={staggerReveal(0.1)}

              className="bg-card border-border hover:border-primary/30 rounded-2xl border p-6 text-center transition-all duration-300"
            >
              <Briefcase className="text-primary mx-auto mb-4 h-10 w-10" />

              <h3 className="text-foreground text-lg font-semibold">
                Fornecedores
              </h3>

              <p className="text-muted-foreground mt-2 text-sm">
                Uma operação forte depende de bons fornecedores.
              </p>

              <Link
                to="/fornecedores"

                className="text-primary hover:text-primary/80 mt-4 inline-flex items-center gap-1 text-sm font-medium transition-colors"
              >
                Seja nosso fornecedor
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>

            <motion.div
              initial="hidden"

              whileInView="visible"

              viewport={{ once: true }}

              variants={staggerReveal(0.1)}

              className="bg-card border-border hover:border-primary/30 rounded-2xl border p-6 text-center transition-all duration-300"
            >
              <Phone className="text-primary mx-auto mb-4 h-10 w-10" />

              <h3 className="text-foreground text-lg font-semibold">
                Empresas
              </h3>

              <p className="text-muted-foreground mt-2 text-sm">
                Sua empresa quer fazer parte dessa rede?
              </p>

              <Link
                to="/empresas"

                className="text-primary hover:text-primary/80 mt-4 inline-flex items-center gap-1 text-sm font-medium transition-colors"
              >
                Falar com a J&S
                <ArrowRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </div>
        </Container>
      </Section>

      {/* 8. CLIENTES REAIS */}

      <Section className="bg-surface-alt">
        <Container>
          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true, margin: '-100px' }}

            variants={staggerReveal(0.2)}

            className="mb-12 text-center"
          >
            <motion.h2
              variants={revealUp}

              className="text-foreground text-3xl font-bold sm:text-4xl"
            >
              Empresas que já fazem parte dessa história
            </motion.h2>

            <motion.p
              variants={revealUp}

              className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
            >
              Conheça alguns dos clientes que confiam na J&S.
            </motion.p>
          </motion.div>

          <motion.div
            initial="hidden"

            whileInView="visible"

            viewport={{ once: true }}

            variants={staggerReveal(0.1)}

            className="mx-auto grid w-full max-w-[1400px] grid-cols-2 justify-items-center gap-6 sm:grid-cols-3 lg:grid-cols-4"
          >
            {confirmedClients.map((client) => (
              <motion.div
                key={client.id}

                variants={staggerItem('up')}

                className="bg-card border-border hover:border-primary/30 flex w-full max-w-[280px] flex-col items-center justify-center rounded-2xl border p-6 transition-all duration-300"
              >
                <div className="h-16 w-auto">
                  <SafeImage
                    src={client.logo!}

                    alt={client.name!}

                    className="h-full w-auto object-contain"
                  />
                </div>

                <span className="text-foreground mt-3 text-center text-sm font-medium">
                  {client.name!}
                </span>
              </motion.div>
            ))}
          </motion.div>
        </Container>
      </Section>

      {/* 9. CTA COMERCIAL FINAL */}

      <Section>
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

            <div className="relative">
              <h2 className="text-foreground text-3xl font-bold sm:text-4xl">
                Pronto para dar o próximo passo?
              </h2>

              <p className="text-muted-foreground mx-auto mt-4 max-w-xl text-lg">
                Encontre sua próxima oportunidade ou encontre os profissionais
                certos para sua empresa.
              </p>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Link to="/vagas/">
                  <Button variant="secondary" size="lg" className="w-full">
                    Está procurando uma nova oportunidade?
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>

                <Link to="/empresas">
                  <Button
                    variant="outline"

                    size="lg"

                    className="border-border/30 text-foreground hover:bg-muted w-full"
                  >
                    Precisa de profissionais para sua empresa?
                    <ArrowRight className="ml-2 h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </motion.div>
        </Container>
      </Section>
    </div>
  );
}
