import { motion, useInView } from 'framer-motion';
import {
  Shield,
  Award,
  Users,
  Target,
  Briefcase,
  CheckCircle,
  Globe,
  Phone,
  MapPin,
} from 'lucide-react';
import { Section } from '@/components/sections/Section';
import GoogleReputation from '@/components/sections/GoogleReputation';
import { SEO } from '@/components/ui/SEO';
import { Container } from '@/components/common/Container';
import { PageTemplateBanner } from '@/components/common/PageTemplateBanner';
import { SafeImage } from '@/components/ui/SafeImage';
import { PremiumCard, SectionReveal } from '@/components/ui';
import { COMPANY } from '@/config';
import { IMAGES } from '@/config';
import { HERO_ASSETS, SERVICE_IMAGES } from '@/content/assets';
import { resolveServiceCover } from '@/lib/images/image-resolver';
import { revealUp, revealLeft, revealRight } from '@/animations/scroll';
import { usePublicServiceAreas, usePublicServices } from '@/hooks/useServices';
import { isPubliclyExpired, usePublicJobs } from '@/hooks/useJobs';
import { normalizeHtmlPath } from '@/utils/canonical-url';
import { canonicalizePublicJobSlug } from '@/utils/job-slug-alias';
import { editorialJobImagePurpose } from '@/utils/job-media';
import { generateServiceRegionalSlug } from '@/utils/geo-slug';
import { resolveVacancyMedia } from '@/components/vagas/vacancyVisual';

import { useRef, useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';

const MotionLink = motion.create(Link);
const aboutContextualLinkClass =
  'text-primary font-medium underline decoration-primary/40 underline-offset-4 hover:decoration-primary';

const normalizeRegionalLabel = (value: string | null | undefined) =>
  (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const normalizeRegionalUf = (value: string | null | undefined) => {
  const normalized = normalizeRegionalLabel(value);
  return normalized === 'sao paulo' ? 'sp' : normalized;
};

const valores = [
  {
    title: 'Integridade e Honestidade',
    description:
      'Agimos com transparência e ética em todas as nossas interações, mantendo a confiança dos nossos clientes, profissionais e parceiros.',
    icon: Shield,
  },
  {
    title: 'Excelência',
    description:
      'Buscamos a excelência em todas as nossas operações e nos esforçamos para superar as expectativas dos nossos clientes em termos de qualidade e desempenho.',
    icon: Award,
  },
  {
    title: 'Equilíbrio',
    description:
      'A base para o sucesso de uma organização em equilíbrio saudável.',
    icon: Users,
  },
  {
    title: 'Cliente',
    description:
      'Colocamos os interesses e necessidades dos nossos clientes em primeiro lugar, oferecendo soluções personalizadas e um serviço excepcional em todos os momentos.',
    icon: Target,
  },
  {
    title: 'Sabedoria',
    description:
      'Sensatez para enfrentar as adversidades com clareza e direção estratégica.',
    icon: Briefcase,
  },
  {
    title: 'Preservação do Meio Ambiente',
    description:
      'Comprometidos com práticas sustentáveis e responsáveis para a conservação do nosso planeta.',
    icon: Globe,
  },
];

const servicos = [
  {
    title: 'Recrutamento e Seleção',
    description:
      'Os principais benefícios que oferecemos na terceirização do recrutamento e seleção de novos funcionários são nosso conhecimento aprofundado no mercado de trabalho e acesso a uma ampla rede de candidatos qualificados. Além disso, essa prática permite que a empresa contratante foque em suas atividades principais, economizando tempo e recursos internos.',
    image: SERVICE_IMAGES.recrutamento,
    icon: Users,
  },
  {
    title: 'Mão de Obra Temporária e Efetiva',
    description:
      'A Mão de Obra Temporária apresenta-se como uma estratégia eficaz para empresas que buscam flexibilidade, assertividade e rapidez nas contratações. Possibilita ajustar o quadro de funcionários conforme a demanda, sem perder qualidade e eficiência.',
    image: SERVICE_IMAGES.maoDeObraTemporaria,
    icon: Briefcase,
  },
  {
    title: 'Treinamento',
    description:
      'Capacitação do seu time alinhada aos processos, cultura e desenvolvimento de habilidades, formando uma equipe estratégica, competitiva e de alta performance.',
    image: SERVICE_IMAGES.processoRh,
    icon: Award,
  },
  {
    title: 'Departamento Pessoal',
    description:
      'Administração da folha de pagamento, contratação, demissão e outras tarefas relacionadas à gestão de pessoas.',
    image: SERVICE_IMAGES.timeRh,
    icon: Target,
  },
  {
    title: 'Outros Serviços de RH',
    description:
      'Pesquisa de clima, mapeamento de cargos e salários, treinamentos e consultoria para potencializar sua equipe.',
    image: SERVICE_IMAGES.assessoriaRh,
    icon: Shield,
  },
  {
    title: 'Tecnologia e Metodologia',
    description:
      'Software de gestão, inovação tecnológica e metodologias avançadas para otimizar processos e garantir eficiência operacional.',
    image: SERVICE_IMAGES.bancoTalentoReal,
    icon: Award,
  },
];

const comoTrabalhamos = [
  {
    title: 'Entendimento das necessidades',
    description:
      'Conhecemos a operação e o perfil necessário para cada contratação ou posto de serviço.',
  },
  {
    title: 'Divulgação das oportunidades',
    description:
      'Divulgamos as vagas e demandas pelos canais da J&S Empregos para alcançar profissionais qualificados.',
  },
  {
    title: 'Triagem de currículos',
    description:
      'Selecionamos currículos alinhados aos requisitos definidos pela empresa contratante.',
  },
  {
    title: 'Entrevistas e avaliações',
    description:
      'Conduzimos entrevistas e avaliações para confirmar perfil, experiência e disponibilidade.',
  },
  {
    title: 'Apresentação dos profissionais',
    description:
      'Apresentamos os profissionais aprovados para decisão da empresa contratante.',
  },
  {
    title: 'Acompanhamento do processo',
    description:
      'Acompanhamos o início e a continuidade do serviço, com atendimento próximo ao cliente.',
  },
];

const qualityPolicies = [
  {
    label: '01',
    title: 'Satisfação do Cliente',
    description:
      'Atender as demandas para satisfazer as expectativas de seus clientes, entregando sempre valor e qualidade.',
  },
  {
    label: '02',
    title: 'Melhoria Contínua',
    description:
      'Promover a melhoria contínua da qualidade, meio ambiente e saúde em todas as nossas operações.',
  },
  {
    label: '03',
    title: 'Desenvolvimento de Pessoas',
    description:
      'Capacitar os colaboradores e investir em recursos profissionais e tecnológicos para o crescimento sustentável.',
  },
  {
    label: '04',
    title: 'Excelência Operacional',
    description:
      'Excelência operacional em todos os processos, garantindo eficiência, padrões elevados e resultados consistentes.',
  },
];

type Chapter = {
  id: string;
  label: string;
  year: string;
  title: string;
  description: string;
  image: string;
  layout:
    | 'split-left'
    | 'split-right'
    | 'manga-left'
    | 'manga-right'
    | 'full-bleed'
    | 'hero';
  quote?: string;
};

const chapters: Chapter[] = [
  {
    id: 'recrutamento',
    label: '01 — RECRUTAMENTO E SELEÇÃO',
    year: 'PESSOAS',
    title: 'Pessoas certas para cada vaga.',
    description:
      'Recrutamento e seleção de mão de obra temporária e efetiva, conectando empresas e profissionais com o perfil adequado para cada oportunidade.',
    image: HERO_ASSETS.bannerjs,
    layout: 'hero',
  },
  {
    id: 'facilities',
    label: '02 — TERCEIRIZAÇÃO E FACILITIES',
    year: 'OPERAÇÃO',
    title: 'Suporte operacional completo.',
    description:
      'Terceirização de serviços e facilities — limpeza, portaria, jardinagem, zeladoria e suporte operacional — com gestão próxima e contínua.',
    image: SERVICE_IMAGES.facilities,
    layout: 'split-left',
  },
  {
    id: 'cobertura',
    label: '03 — COBERTURA REGIONAL',
    year: 'REGIÃO',
    title: 'Atendimento regional aprovado.',
    description:
      'Atendemos Poá e os municípios da região conforme as áreas de atendimento aprovadas e publicadas pela J&S Empregos.',
    image: HERO_ASSETS.trabalheConosco,
    layout: 'split-right',
  },
];

function useReducedMotion() {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (event: MediaQueryListEvent) =>
      setPrefersReducedMotion(event.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  return prefersReducedMotion;
}

function TimelineWebConnector() {
  return (
    <div
      className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-px -translate-x-1/2 lg:block"
      aria-hidden="true"
    >
      <div className="from-primary/40 via-primary/20 to-primary/40 h-full w-full bg-gradient-to-b" />
      <div className="bg-primary absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_12px_hsl(var(--primary)/0.6)]" />
    </div>
  );
}

function CinematicChapter({
  chapter,
  index,
}: {
  chapter: Chapter;
  index: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const isInView = useInView(ref, { once: true, margin: '-120px' });
  const shouldReduceMotion = useReducedMotion();
  const isEven = index % 2 === 0;

  const imageHidden = shouldReduceMotion
    ? { opacity: 1, x: 0, scale: 1 }
    : { opacity: 0, x: isEven ? -110 : 110, scale: 1.05 };

  const textHidden = shouldReduceMotion
    ? { opacity: 1, x: 0, y: 0 }
    : { opacity: 0, x: isEven ? 80 : -80, y: 40 };

  const yearHidden = shouldReduceMotion
    ? { opacity: 1, scale: 1 }
    : { opacity: 0, scale: 1.6 };

  const panelHidden = shouldReduceMotion
    ? { opacity: 1, y: 0 }
    : { opacity: 0, y: 120 };

  return (
    <motion.section
      ref={ref}
      className={`relative w-full ${index > 0 ? 'mt-12' : ''}`}
    >
      <div className="relative flex flex-col gap-8 lg:flex-row lg:items-center lg:gap-10">
        <motion.div
          initial={imageHidden}
          animate={isInView ? { opacity: 1, x: 0, scale: 1 } : imageHidden}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 1.1, ease: [0.25, 0.4, 0.25, 1], delay: 0.1 }
          }
          className={`relative mx-auto aspect-[16/10] w-full max-w-[720px] overflow-hidden rounded-3xl lg:w-1/2 ${
            chapter.layout.includes('right') ? 'lg:order-2' : 'lg:order-1'
          }`}
        >
          <SafeImage
            src={chapter.image}
            alt={chapter.title}
            className="h-full w-full object-cover"
          />
          <div className="from-background/70 via-background/20 absolute inset-0 bg-gradient-to-t to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />
        </motion.div>

        <motion.div
          initial={textHidden}
          animate={isInView ? { opacity: 1, x: 0, y: 0 } : textHidden}
          transition={
            shouldReduceMotion
              ? { duration: 0 }
              : { duration: 1, ease: [0.25, 0.4, 0.25, 1], delay: 0.25 }
          }
          className={`w-full lg:w-1/2 ${
            chapter.layout.includes('right') ? 'lg:order-1' : 'lg:order-2'
          }`}
        >
          <div className="max-w-xl">
            <motion.span
              initial={yearHidden}
              animate={isInView ? { opacity: 1, scale: 1 } : yearHidden}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.9, ease: [0.25, 0.4, 0.25, 1], delay: 0.35 }
              }
              className="text-primary text-sm font-semibold tracking-widest"
            >
              {chapter.year}
            </motion.span>
            <motion.h3
              initial={panelHidden}
              animate={isInView ? { opacity: 1, y: 0 } : panelHidden}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.9, ease: [0.25, 0.4, 0.25, 1], delay: 0.45 }
              }
              className="text-foreground mt-2 text-3xl font-bold sm:text-4xl"
            >
              {chapter.title}
            </motion.h3>
            <motion.p
              initial={panelHidden}
              animate={isInView ? { opacity: 1, y: 0 } : panelHidden}
              transition={
                shouldReduceMotion
                  ? { duration: 0 }
                  : { duration: 0.9, ease: [0.25, 0.4, 0.25, 1], delay: 0.55 }
              }
              className="text-muted-foreground mt-4 text-lg leading-relaxed"
            >
              {chapter.description}
            </motion.p>
          </div>
        </motion.div>
      </div>

      <div className="pointer-events-none relative hidden h-24 w-full lg:block">
        <div className="bg-primary/50 absolute inset-x-0 top-0 h-full w-px" />
        <div className="bg-primary absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_10px_hsl(var(--primary)/0.7)]" />
      </div>
    </motion.section>
  );
}

function useShouldReduceMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduce(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduce(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduce;
}

interface ParticleSpec {
  id: string;
  size: number;
  startPct: { x: number; y: number };
  blur: string;
  glowIntensity: [number, number, number];
  duration: number;
  delay: number;
  moveX: number;
  moveY: number;
  colorClass: string;
  depth: 'background' | 'mid' | 'foreground';
  isHighlight?: boolean;
}

function generateParticles(count = 90): ParticleSpec[] {
  const particles: ParticleSpec[] = [];

  const warmColors = [
    'from-amber-300/24 to-yellow-400/12',
    'from-yellow-400/28 to-amber-500/16',
    'from-amber-400/26 to-yellow-300/14',
    'from-yellow-300/32 to-amber-400/18',
    'from-amber-300/36 to-yellow-400/20',
    'from-yellow-400/34 to-amber-500/22',
  ];

  for (let i = 0; i < count; i++) {
    const seed = (i * 9773437) % 1000;
    const seed2 = (i * 3133777) % 1000;
    const seed3 = (i * 7919) % 1000;

    const y = 5 + seed * 0.088;
    const x = 5 + seed2 * 0.086;

    let size: number;
    let blur: string;
    let depth: 'background' | 'mid' | 'foreground';
    let glowBase: number;
    let isHighlight = false;

    if (seed < 620) {
      size = 1.5 + (seed % 5) * 0.4;
      blur = 'blur-[0.5px]';
      depth = 'background';
      glowBase = 0.05 + (seed % 10) * 0.015;
    } else if (seed < 880) {
      size = 3.5 + (seed % 6) * 0.5;
      blur = 'blur-[1.5px]';
      depth = 'mid';
      glowBase = 0.14 + (seed % 8) * 0.03;
    } else if (seed < 970) {
      size = 7 + (seed % 5) * 0.6;
      blur = 'blur-[2.5px]';
      depth = 'foreground';
      glowBase = 0.24 + (seed % 6) * 0.05;
    } else {
      size = 14 + (seed % 6) * 0.8;
      blur = 'blur-[5px]';
      depth = 'foreground';
      isHighlight = true;
      glowBase = 0.5 + (seed % 4) * 0.08;
    }

    const duration = 16 + (seed % 26);
    const delay = (seed2 % 22) * 0.4;
    const moveX = -18 + (seed % 32);
    const moveY = -16 + (seed2 % 28);
    const colorClass = warmColors[seed3 % warmColors.length];

    particles.push({
      id: `firefly-${i}`,
      size,
      startPct: { x, y },
      blur,
      glowIntensity: [glowBase * 0.3, glowBase, glowBase * 0.15],
      duration,
      delay,
      moveX,
      moveY,
      colorClass,
      depth,
      isHighlight,
    });
  }

  return particles;
}

interface AmbientLightProps {
  particle: ParticleSpec;
}

const AmbientLight: React.FC<AmbientLightProps> = ({ particle }) => {
  const shouldReduce = useShouldReduceMotion();
  if (shouldReduce) return null;

  const depthBlur = {
    background: 'blur-[1px]',
    mid: 'blur-[2px]',
    foreground: 'blur-[3px]',
  }[particle.depth];

  const depthScale = {
    background: 0.8,
    mid: 1,
    foreground: 1.15,
  }[particle.depth];

  const zIndexValue = {
    background: 0,
    mid: 1,
    foreground: 2,
  }[particle.depth];

  return (
    <motion.div
      className={`pointer-events-none absolute rounded-full bg-gradient-to-br ${particle.colorClass} ${depthBlur}`}
      style={{
        width: `${particle.size}px`,
        height: `${particle.size}px`,
        left: `${particle.startPct.x}%`,
        top: `${particle.startPct.y}%`,
        zIndex: zIndexValue,
      }}
      aria-hidden="true"
      animate={{
        x: [0, particle.moveX, 0],
        y: [0, particle.moveY, 0],
        opacity: particle.glowIntensity,
        scale: [depthScale * 0.8, depthScale, depthScale * 0.8],
      }}
      transition={{
        x: {
          duration: particle.duration,
          delay: particle.delay,
          ease: 'easeInOut',
          repeat: Infinity,
          repeatType: 'mirror',
        },
        y: {
          duration: particle.duration,
          delay: particle.delay,
          ease: 'easeInOut',
          repeat: Infinity,
          repeatType: 'mirror',
        },
        opacity: {
          duration: particle.duration * 0.6,
          delay: particle.delay * 0.5,
          ease: [0.35, 0, 0.25, 1],
          repeat: Infinity,
          repeatType: 'mirror',
        },
        scale: {
          duration: particle.duration * 0.8,
          delay: particle.delay * 0.3,
          ease: 'easeInOut',
          repeat: Infinity,
          repeatType: 'mirror',
        },
      }}
    />
  );
};

const NightSky = ({
  children,
  withLights = true,
  particleCount = 70,
}: {
  children: React.ReactNode;
  withLights?: boolean;
  particleCount?: number;
}) => {
  const shouldReduce = useShouldReduceMotion();
  const particles = useMemo(() => {
    if (shouldReduce || !withLights) return [];
    const all = generateParticles(particleCount);

    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(max-width: 768px)').matches
    ) {
      return all.filter(
        (p) => !p.isHighlight && p.size <= 8 && p.depth !== 'foreground',
      );
    }

    return all;
  }, [shouldReduce, withLights, particleCount]);

  return (
    <div className="relative isolate">
      {particles.map((particle) => (
        <AmbientLight key={particle.id} particle={particle} />
      ))}
      <div className="relative z-10">{children}</div>
    </div>
  );
};

export default function Sobre() {
  const {
    municipalities,
    areas,
    catalogStatus,
    coverageStatus,
    catalogError,
    coverageError,
    refetch: refetchRegionalData,
  } = usePublicServiceAreas();
  const {
    services: publicServices,
    isLoading: isLoadingServices,
    error: servicesError,
  } = usePublicServices();
  const [selectedCity, setSelectedCity] = useState('');
  const [municipalityQuery, setMunicipalityQuery] = useState('');

  const municipalityBySlug = useMemo(
    () =>
      new Map(
        municipalities.map((municipality) => [municipality.slug, municipality]),
      ),
    [municipalities],
  );
  const defaultMunicipality = useMemo(
    () =>
      municipalities.find((municipality) => municipality.isHeadquarters) ??
      municipalities[0] ??
      null,
    [municipalities],
  );
  const selectedMunicipality = selectedCity
    ? (municipalityBySlug.get(selectedCity) ?? null)
    : null;
  const filteredMunicipalities = useMemo(() => {
    const query = municipalityQuery.trim().toLocaleLowerCase('pt-BR');
    if (!query) return municipalities;
    return municipalities.filter((municipality) =>
      `${municipality.city} ${municipality.uf}`
        .toLocaleLowerCase('pt-BR')
        .includes(query),
    );
  }, [municipalities, municipalityQuery]);

  useEffect(() => {
    if (!selectedCity && defaultMunicipality)
      setSelectedCity(defaultMunicipality.slug);
  }, [defaultMunicipality, selectedCity]);

  const areasForSelectedCity = useMemo(() => {
    if (!selectedCity) return areas;
    const municipality = municipalityBySlug.get(selectedCity);
    if (!municipality) return [];
    const municipalityCity = normalizeRegionalLabel(municipality.city);
    const municipalityUf = normalizeRegionalUf(municipality.uf);
    const uniqueByService = new Map<string, (typeof areas)[number]>();
    for (const area of areas) {
      if (
        normalizeRegionalLabel(area.city) === municipalityCity &&
        normalizeRegionalUf(area.uf) === municipalityUf &&
        !uniqueByService.has(area.serviceId)
      ) {
        uniqueByService.set(area.serviceId, area);
      }
    }
    return [...uniqueByService.values()].sort((a, b) =>
      a.serviceName.localeCompare(b.serviceName, 'pt-BR'),
    );
  }, [areas, municipalityBySlug, selectedCity]);
  const {
    jobs: publicJobs,
    isLoading: isLoadingJobs,
    error: jobsError,
  } = usePublicJobs();
  const activePublishedJobs = useMemo(
    () => publicJobs.filter((job) => !isPubliclyExpired(job)),
    [publicJobs],
  );
  const servicesBySlug = useMemo(
    () => new Map(publicServices.map((service) => [service.slug, service])),
    [publicServices],
  );
  const municipalitiesWithCoverage = useMemo(() => {
    const keys = new Set<string>();
    for (const area of areas) {
      keys.add(
        `${normalizeRegionalLabel(area.city)}|${normalizeRegionalUf(area.uf)}`,
      );
    }
    return keys.size;
  }, [areas]);
  const jobsForSelectedCity = useMemo(() => {
    if (!selectedMunicipality) return [];
    const city = normalizeRegionalLabel(selectedMunicipality.city);
    const uf = normalizeRegionalUf(selectedMunicipality.uf);
    return activePublishedJobs
      .filter(
        (job) =>
          normalizeRegionalLabel(job.city) === city &&
          normalizeRegionalUf(job.state) === uf,
      )
      .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  }, [activePublishedJobs, selectedMunicipality]);

  const headquartersMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${COMPANY.address.street}, ${COMPANY.address.number} - ${COMPANY.address.neighborhood}, ${COMPANY.address.city} - ${COMPANY.address.state}, ${COMPANY.address.zip}, ${COMPANY.address.country}`)}`;

  return (
    <NightSky>
      <div className="pt-20">
        <SEO
          breadcrumbs={[
            { label: 'Home', href: '/' },
            { label: 'Sobre', href: '/sobre' },
          ]}
          title={`Sobre a J&S Empregos | Assessoria em RH, Terceirização e Facilities`}
          description={
            'Conheça a J&S Empregos LTDA: conectando talentos e empresas. ' +
            'Assessoria em RH, recrutamento e seleção, mão de obra temporária e efetiva, ' +
            'terceirização de serviços e facilities (limpeza, portaria, jardinagem, zeladoria). ' +
            'Atendemos empresas conforme os serviços e as áreas regionais aprovados no CMS.'
          }
          keywords={[
            'J&S Empregos',
            'assessoria em RH',
            'recrutamento e seleção',
            'mão de obra temporária',
            'mão de obra efetiva',
            'terceirização de mão de obra',
            'terceirização de serviços',
            'facilities',
            'limpeza profissional',
            'portaria e recepção',
            'jardinagem e paisagismo',
            'zeladoria',
            'segurança patrimonial',
            'empresa de RH',
            'agência de empregos',
            'vagas de emprego',
            'contratação de profissionais',
          ]}
          type="Organization"
          image="/images/brand/og-image.svg"
        />

        <Section className="pb-0">
          <Container>
            <SectionReveal
              staggerDelay={0.2}
              className="jse-public-hero jse-public-hero-band mb-16 text-center"
            >
              <motion.h1
                variants={revealUp}
                className="text-foreground text-4xl font-bold sm:text-5xl"
              >
                Sobre a {COMPANY.tradingName}
              </motion.h1>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-3xl text-lg"
              >
                A J&amp;S Empregos LTDA atua na otimização da gestão de pessoas,
                oferecendo soluções em{' '}
                <Link
                  to={normalizeHtmlPath('/servicos/terceirizacao')}
                  className={aboutContextualLinkClass}
                >
                  terceirização de serviços
                </Link>
                ,{' '}
                <Link
                  to={normalizeHtmlPath('/servicos/mao-de-obra-temporaria')}
                  className={aboutContextualLinkClass}
                >
                  mão de obra temporária
                </Link>
                ,{' '}
                <Link
                  to={normalizeHtmlPath('/servicos/mao-de-obra-efetiva')}
                  className={aboutContextualLinkClass}
                >
                  mão de obra efetiva
                </Link>{' '}
                e{' '}
                <Link
                  to={normalizeHtmlPath('/servicos/facilities')}
                  className={aboutContextualLinkClass}
                >
                  facilities
                </Link>
                . Por meio da nossa{' '}
                <Link
                  to={normalizeHtmlPath('/servicos/assessoria-rh')}
                  className={aboutContextualLinkClass}
                >
                  assessoria em RH
                </Link>{' '}
                e dos processos de{' '}
                <Link
                  to={normalizeHtmlPath('/servicos/recrutamento-selecao')}
                  className={aboutContextualLinkClass}
                >
                  recrutamento e seleção
                </Link>
                , conectamos empresas a profissionais e divulgamos{' '}
                <Link
                  to={normalizeHtmlPath('/vagas')}
                  className={aboutContextualLinkClass}
                >
                  oportunidades de emprego
                </Link>
                .
              </motion.p>
              <div className="mx-auto mt-6 max-w-3xl">
                <PageTemplateBanner
                  templateKey="sobre_greeting"
                  fallback="Bem-vindo a J&amp;S Empregos LTDA."
                  scope="public"
                />
              </div>
            </SectionReveal>

            <SectionReveal
              staggerDelay={0.2}
              className="relative mb-8 overflow-hidden rounded-3xl"
            >
              <SafeImage
                src="/images/sobre/bannersobre.png"
                fallbackSrc={IMAGES.hero.sobre.fallback}
                alt={`Equipe ${COMPANY.tradingName}`}
                objectFit="contain"
                className="w-full opacity-80"
              />
              <div className="from-background/70 via-background/20 absolute inset-0 bg-gradient-to-t to-transparent" />
              <div className="absolute inset-0 bg-gradient-to-r from-black/30 to-transparent" />
              <div className="absolute right-0 bottom-0 left-0 p-8 sm:p-12 lg:p-16">
                <SectionReveal staggerDelay={0.2}>
                  <motion.span
                    variants={revealUp}
                    className="text-primary text-xs font-semibold tracking-widest uppercase"
                  >
                    Institucional
                  </motion.span>
                  <motion.h2
                    variants={revealUp}
                    className="text-foreground mt-2 text-3xl font-bold sm:text-4xl lg:text-5xl"
                  >
                    Conectando pessoas e oportunidades
                  </motion.h2>
                </SectionReveal>
              </div>
            </SectionReveal>
          </Container>
        </Section>

        <Section>
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-12 text-center">
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Quem Somos
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Uma trajetória construída com dedicação, inovação e parcerias.
              </motion.p>
            </SectionReveal>

            <SectionReveal
              staggerDelay={0.2}
              className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-20"
            >
              <motion.div variants={revealLeft}>
                <div className="space-y-6">
                  <motion.p
                    variants={revealUp}
                    className="text-muted-foreground text-lg leading-relaxed"
                  >
                    A J&amp;S Empregos é uma empresa com o foco em otimizar a
                    gestão de soluções eficientes na terceirização de mão de
                    obras temporárias, efetiva e facilities, dedicada a oferecer
                    serviços de alta qualidade.
                  </motion.p>
                  <motion.p
                    variants={revealUp}
                    className="text-muted-foreground text-lg leading-relaxed"
                  >
                    O nosso objetivo é promover melhorias para a qualidade de
                    vida das pessoas e de sua produtividade no local de
                    trabalho, através da terceirização e gestão de facilities de
                    diversos serviços e atividades necessárias para o bom
                    funcionamento de uma empresa, condomínios e galpões,
                    planejando e administrando de forma adequada os serviços de
                    limpeza, materiais de condomínios, indústrias, recepção,
                    jardinagem, entrega de correspondências, entre outros.
                  </motion.p>
                  <motion.p
                    variants={revealUp}
                    className="text-muted-foreground text-lg leading-relaxed"
                  >
                    Aprimoramos os principais processos de suporte à corporação,
                    para que nossos clientes tenham mais tempo para as
                    atividades finais de suas empresas.
                  </motion.p>
                </div>
                {/* Legacy coverage controls are kept out of the render; the canonical block is below.
                {false && <div className="mt-6 space-y-4">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="text-foreground text-sm font-medium">
                      Município
                      <select
                        value={selectedCity}
                        onChange={(event) => setSelectedCity(event.target.value)}
                        className="border-border bg-background text-foreground mt-2 w-full rounded-xl border px-3 py-2"
                      >
                        <option value="all">Todos os municípios do catálogo</option>
                        {municipalities.map((municipality) => (
                          <option key={municipality.id} value={municipality.slug}>
                            {municipality.city} — {municipality.uf}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="text-foreground text-sm font-medium">
                      Serviço
                      <select
                        value={selectedService}
                        onChange={(event) => setSelectedService(event.target.value)}
                        className="border-border bg-background text-foreground mt-2 w-full rounded-xl border px-3 py-2"
                      >
                        <option value="all">Todos os serviços publicados</option>
                        {services.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                      </select>
                    </label>
                  </div>
                  {coverageStatus === 'loading' && <p className="text-muted-foreground text-sm">Carregando associações publicadas…</p>}
                  {catalogStatus === 'unavailable' && <p role="status" className="text-muted-foreground text-sm">O catálogo regional ainda não está instalado neste ambiente.</p>}
                  {catalogStatus === 'error' && <p role="alert" className="text-muted-foreground text-sm">{catalogError ?? 'Não foi possível carregar o catálogo regional.'} <button type="button" onClick={() => void refetchRegionalData()} className="text-primary underline">Tentar novamente</button></p>}
                  {catalogStatus === 'ready' && municipalities.length === 0 && <p role="status" className="text-muted-foreground text-sm">Nenhum município foi publicado no catálogo regional.</p>}
                  {coverageStatus === 'unavailable' && <p role="status" className="text-muted-foreground text-sm">A view pública de cobertura ainda não está instalada neste ambiente.</p>}
                  {coverageStatus === 'error' && <p role="alert" className="text-muted-foreground text-sm">{coverageError ?? 'Não foi possível carregar as associações publicadas.'} <button type="button" onClick={() => void refetchRegionalData()} className="text-primary underline">Tentar novamente</button></p>}
                  {coverageStatus === 'ready' && areas.length === 0 && <p role="status" className="text-muted-foreground text-sm">Não há associações de serviço publicadas. A presença de um município no catálogo não confirma disponibilidade de atendimento.</p>}
                  {coverageStatus === 'ready' && areas.length > 0 && filteredAreas.length === 0 && <p role="status" className="text-muted-foreground text-sm">Nenhum serviço publicado e aprovado corresponde aos filtros.</p>}
                  {coverageStatus === 'ready' && filteredAreas.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {filteredAreas.map((area) => (
                        <Link
                          key={area.id}
                          to={`/servicos/${area.serviceSlug}/${area.city.toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').replace(/[^a-z0-9]+/g, '-')}-${area.uf.toLowerCase()}`}
                          className="border-border hover:border-primary/60 rounded-2xl border p-4 transition-colors"
                        >
                          <span className="text-foreground block font-semibold">{area.city} — {area.uf}</span>
                          <span className="text-primary mt-1 block text-sm">{area.serviceName}</span>
                          {area.description && <span className="text-muted-foreground mt-2 block text-sm leading-relaxed">{area.description}</span>}
                          <span className="text-primary mt-3 block text-sm font-medium">Ver atendimento regional</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>} */}
              </motion.div>

              <motion.div variants={revealRight}>
                <div className="relative mx-auto aspect-[11/6] w-full max-w-[1600px] overflow-hidden rounded-2xl">
                  <SafeImage
                    src={HERO_ASSETS.bannerjs}
                    fallbackSrc={IMAGES.hero.sobre.fallback}
                    alt={`Instalações ${COMPANY.tradingName}`}
                    className="h-full w-full object-cover"
                  />
                </div>
              </motion.div>
            </SectionReveal>
          </Container>
        </Section>

        <Section className="bg-surface-alt/30">
          <Container>
            <SectionReveal
              staggerDelay={0.2}
              className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-20"
            >
              <motion.div
                variants={revealLeft}
                className="relative aspect-[4/5] w-full max-w-md overflow-hidden rounded-2xl"
              >
                <SafeImage
                  src="/images/sobre/ceo.png"
                  fallbackSrc={IMAGES.hero.sobre.fallback}
                  alt="José — CEO"
                  className="h-full w-full object-cover"
                />
              </motion.div>

              <motion.div variants={revealRight} className="space-y-6">
                <motion.div variants={revealUp}>
                  <motion.span
                    variants={revealUp}
                    className="text-primary text-xs font-semibold tracking-widest uppercase"
                  >
                    Palavra do CEO
                  </motion.span>
                  <motion.h2
                    variants={revealUp}
                    className="text-foreground mt-2 text-3xl font-bold sm:text-4xl"
                  >
                    José
                  </motion.h2>
                  <motion.p
                    variants={revealUp}
                    className="text-muted-foreground mt-1 text-sm"
                  >
                    CEO — J&amp;S Empregos LTDA
                  </motion.p>
                </motion.div>

                <motion.blockquote
                  variants={revealUp}
                  className="border-primary/20 border-l-4 pl-6"
                >
                  <motion.p
                    variants={revealUp}
                    className="text-foreground text-xl leading-relaxed italic"
                  >
                    Com a implementação de uma metodologia de trabalho, inovação
                    tecnológica, software em gestão, treinamento e
                    desenvolvimento dos colaboradores, recrutamento e seleção
                    assertivos, a J&amp;S Empregos LTDA é capaz de proporcionar
                    um serviço de Facilities que oferece boas práticas aos
                    nossos clientes.
                  </motion.p>
                </motion.blockquote>
              </motion.div>
            </SectionReveal>
          </Container>
        </Section>

        <Section>
          <Container>
            <SectionReveal
              staggerDelay={0.15}
              className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2"
            >
              <motion.div variants={revealLeft}>
                <motion.div className="border-border/40 shadow-glass relative overflow-hidden rounded-3xl border">
                  <SafeImage
                    src={SERVICE_IMAGES.controleAcesso}
                    fallbackSrc={IMAGES.hero.sobre.fallback}
                    alt={`Missão ${COMPANY.tradingName}`}
                    className="h-full w-full object-cover opacity-80"
                  />
                  <div className="from-background/80 absolute inset-0 bg-gradient-to-t via-transparent to-transparent" />
                </motion.div>
              </motion.div>

              <motion.div variants={revealRight} className="space-y-12">
                <motion.div variants={revealUp}>
                  <h2 className="text-foreground mb-4 text-2xl font-bold">
                    Nossa Missão
                  </h2>
                  <p className="text-muted-foreground leading-relaxed">
                    Otimizar a gestão de soluções eficientes na{' '}
                    <Link
                      to={normalizeHtmlPath('/servicos/terceirizacao')}
                      className={aboutContextualLinkClass}
                    >
                      terceirização
                    </Link>{' '}
                    de{' '}
                    <Link
                      to={normalizeHtmlPath('/servicos/recrutamento-selecao')}
                      className={aboutContextualLinkClass}
                    >
                      recrutamento e seleção
                    </Link>{' '}
                    e serviços de{' '}
                    <Link
                      to={normalizeHtmlPath('/servicos/facilities')}
                      className={aboutContextualLinkClass}
                    >
                      facilities
                    </Link>
                    , proporcionando serviços de alta qualidade e confiança,
                    encontrando e conectando profissionais aptos com{' '}
                    <Link
                      to={normalizeHtmlPath('/vagas')}
                      className={aboutContextualLinkClass}
                    >
                      oportunidades de trabalho
                    </Link>{' '}
                    adequadas, alavancando o sucesso de nossos clientes e
                    candidatos ao oferecer mais transparência e resultados.
                  </p>
                </motion.div>

                <motion.div variants={revealUp}>
                  <h3 className="text-foreground mb-4 text-2xl font-bold">
                    Nossa Visão
                  </h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Ser reconhecida como parceira estratégica no fornecimento de
                    serviços de{' '}
                    <Link
                      to={normalizeHtmlPath('/servicos/facilities')}
                      className={aboutContextualLinkClass}
                    >
                      facilities
                    </Link>{' '}
                    e terceirização de{' '}
                    <Link
                      to={normalizeHtmlPath('/servicos/mao-de-obra-temporaria')}
                      className={aboutContextualLinkClass}
                    >
                      mão de obra temporária
                    </Link>
                    , destacando-nos pela qualidade, confiabilidade e
                    comprometendo-nos com a excelência em tudo o que fazemos.
                  </p>
                </motion.div>
              </motion.div>
            </SectionReveal>
          </Container>
        </Section>

        <Section className="before:from-surface/50 before:via-background before:to-surface/50 relative before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-b">
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-12 text-center">
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Nossos Valores
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Princípios que guiam cada decisão e cada entrega.
              </motion.p>
            </SectionReveal>

            <SectionReveal
              staggerDelay={0.1}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {valores.map((valor) => (
                <motion.div
                  key={valor.title}
                  variants={revealUp}
                  className="group/card h-full"
                >
                  <PremiumCard
                    rounded="2xl"
                    hover
                    interactable
                    goldGlow
                    className="relative flex h-full min-h-[280px] flex-col p-8"
                  >
                    <div className="bg-primary/10 group-hover/card:bg-primary/20 text-primary mb-6 flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 group-hover/card:scale-110">
                      <valor.icon className="h-7 w-7" strokeWidth={1.5} />
                    </div>
                    <h3 className="text-foreground group-hover/card:text-primary mb-3 text-lg font-semibold transition-colors">
                      {valor.title}
                    </h3>
                    <p className="text-muted-foreground mt-auto text-sm leading-relaxed">
                      {valor.description}
                    </p>
                  </PremiumCard>
                </motion.div>
              ))}
            </SectionReveal>
          </Container>
        </Section>

        <Section className="bg-surface-alt/30">
          <Container>
            <SectionReveal
              staggerDelay={0.2}
              className="grid grid-cols-1 items-center gap-16 lg:grid-cols-2"
            >
              <motion.div variants={revealLeft} className="space-y-6">
                <motion.span
                  variants={revealUp}
                  className="text-primary text-xs font-semibold tracking-widest uppercase"
                >
                  Nossa Equipe
                </motion.span>
                <motion.h2
                  variants={revealUp}
                  className="text-foreground text-3xl font-bold sm:text-4xl"
                >
                  Equipe que Cuida de Pessoas
                </motion.h2>
                <motion.p
                  variants={revealUp}
                  className="text-muted-foreground text-lg leading-relaxed"
                >
                  Nossa equipe é formada por profissionais que pegam nos
                  detalhes, porque sabemos que é neles que mora a excelência.
                  Somos movidos por qualidade, confiança e comprometimento.
                </motion.p>
                <motion.p
                  variants={revealUp}
                  className="text-muted-foreground text-lg leading-relaxed"
                >
                  Mais do que selecionar candidatos, nós cuidamos de pessoas, e
                  esse cuidado se reflete em cada serviço prestado, em cada
                  parceria construída e em cada cliente satisfeito.
                </motion.p>
              </motion.div>

              <motion.div variants={revealRight}>
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl">
                  <SafeImage
                    src={SERVICE_IMAGES.timeRh}
                    alt="Equipe em ação"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
                </div>
              </motion.div>
            </SectionReveal>
          </Container>
        </Section>

        <Section className="before:from-surface-alt/20 before:to-surface-alt/20 relative before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-b before:via-transparent">
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-16 text-center">
              <motion.span
                variants={revealUp}
                className="text-primary text-xs font-semibold tracking-widest uppercase"
              >
                Soluções
              </motion.span>
              <motion.h2
                variants={revealUp}
                className="text-foreground mt-2 text-3xl font-bold sm:text-4xl"
              >
                Nossos Serviços
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Soluções completas para sua gestão de pessoas e operações.
              </motion.p>
            </SectionReveal>

            <SectionReveal staggerDelay={0.1} className="space-y-8">
              {servicos.map((servico, index) => (
                <motion.div
                  key={servico.title}
                  variants={revealUp}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2, ease: [0.25, 0.4, 0.25, 1] }}
                >
                  <PremiumCard
                    rounded="xl"
                    hover
                    interactable
                    className="group relative grid h-full grid-cols-1 items-center gap-8 p-8 md:grid-cols-2"
                  >
                    <div className={`${index % 2 !== 0 ? 'md:order-2' : ''}`}>
                      <div className="bg-primary/10 mb-4 flex h-12 w-12 items-center justify-center rounded-full">
                        <servico.icon
                          className="text-primary h-6 w-6"
                          strokeWidth={1.5}
                        />
                      </div>
                      <h3 className="text-foreground mb-3 text-xl font-semibold">
                        {servico.title}
                      </h3>
                      <p className="text-muted-foreground leading-relaxed">
                        {servico.description}
                      </p>
                    </div>
                    <div className="relative aspect-[16/9] w-full overflow-hidden rounded-lg">
                      <SafeImage
                        src={servico.image}
                        alt={servico.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                    </div>
                  </PremiumCard>
                </motion.div>
              ))}
            </SectionReveal>
          </Container>
        </Section>

        <Section className="before:from-surface/50 before:via-surface-alt/30 before:to-surface/50 relative before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-b">
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-12 text-center">
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Como Atuamos
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Recrutamento, seleção, terceirização e facilities em um só
                parceiro.
              </motion.p>
            </SectionReveal>

            <div className="relative">
              {chapters.map((chapter, index) => {
                return (
                  <div key={chapter.id} className="relative">
                    {index > 0 && <TimelineWebConnector />}
                    <CinematicChapter chapter={chapter} index={index} />
                  </div>
                );
              })}
            </div>
          </Container>
        </Section>

        <Section>
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-12 text-center">
              <motion.span
                variants={revealUp}
                className="text-primary text-xs font-semibold tracking-widest uppercase"
              >
                Metodologia
              </motion.span>
              <motion.h2
                variants={revealUp}
                className="text-foreground mt-2 text-3xl font-bold sm:text-4xl"
              >
                Como Trabalhamos
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Seis etapas do entendimento da necessidade ao acompanhamento do
                processo.
              </motion.p>
            </SectionReveal>

            <SectionReveal
              staggerDelay={0.1}
              className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            >
              {comoTrabalhamos.map((etapa, index) => (
                <motion.div
                  key={etapa.title}
                  variants={revealUp}
                  className="group/card h-full"
                >
                  <PremiumCard
                    rounded="2xl"
                    hover
                    interactable
                    className="flex h-full flex-col p-8"
                  >
                    <span className="text-primary mb-4 text-sm font-bold tracking-widest">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <h3 className="text-foreground mb-3 text-lg font-semibold">
                      {etapa.title}
                    </h3>
                    <p className="text-muted-foreground mt-auto text-sm leading-relaxed">
                      {etapa.description}
                    </p>
                  </PremiumCard>
                </motion.div>
              ))}
            </SectionReveal>

            <p className="text-muted-foreground mt-8 text-center text-sm">
              Conheça os{' '}
              <Link to="/servicos" className="text-primary font-semibold">
                serviços para empresas
              </Link>{' '}
              e as{' '}
              <Link to="/vagas/" className="text-primary font-semibold">
                vagas abertas
              </Link>{' '}
              ou fale com a nossa equipe pelo{' '}
              <Link to="/contato" className="text-primary font-semibold">
                contato
              </Link>
              .
            </p>
          </Container>
        </Section>

        <Section className="bg-surface-alt/30">
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-16 text-center">
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Duas Frentes, Uma Essência
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Juntos, acertamos cada detalhe para conectar pessoas e negócios.
              </motion.p>
            </SectionReveal>

            <SectionReveal
              staggerDelay={0.2}
              className="grid grid-cols-1 gap-8 lg:grid-cols-2"
            >
              <motion.div variants={revealLeft}>
                <PremiumCard
                  rounded="2xl"
                  hover
                  interactable
                  className="group relative flex h-full flex-col items-center p-10 text-center"
                >
                  <div className="mb-6">
                    <SafeImage
                      src={IMAGES.logo.principal}
                      alt={COMPANY.name}
                      className="h-16 w-auto"
                    />
                  </div>
                  <h3 className="text-foreground mb-4 text-2xl font-bold">
                    J&amp;S Empregos LTDA
                  </h3>
                  <p className="text-muted-foreground mb-6 leading-relaxed">
                    Foco principal em empregos, vagas, candidatos, recrutamento,
                    seleção e RH — conectando empresas aos profissionais certos.
                  </p>
                  <div className="mt-auto space-y-2">
                    <div className="flex items-center justify-center gap-2">
                      <MapPin
                        className="text-primary h-4 w-4"
                        strokeWidth={1.5}
                      />
                      <span className="text-sm">Poá, SP</span>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <Phone
                        className="text-primary h-4 w-4"
                        strokeWidth={1.5}
                      />
                      <span className="text-sm">{COMPANY.phone}</span>
                    </div>
                  </div>
                </PremiumCard>
              </motion.div>

              <motion.div variants={revealRight}>
                <PremiumCard
                  rounded="2xl"
                  hover
                  interactable
                  className="group relative flex h-full flex-col items-center p-10 text-center"
                >
                  <div className="mb-6">
                    <SafeImage
                      src="/images/sobre/bannerjrtercerizado.png"
                      alt="J&amp;S Empregos LTDA"
                      className="h-16 w-auto"
                    />
                  </div>
                  <h3 className="text-foreground mb-4 text-2xl font-bold">
                    Facilities e Terceirização
                  </h3>
                  <p className="text-muted-foreground mb-6 leading-relaxed">
                    Frente complementar especializada em facilities,
                    terceirização de mão de obra temporária e efetiva, limpeza,
                    jardinagem, portaria, segurança e zeladoria.
                  </p>
                  <div className="mt-auto space-y-2">
                    <div className="flex items-center justify-center gap-2">
                      <Globe
                        className="text-primary h-4 w-4"
                        strokeWidth={1.5}
                      />
                      <span className="text-sm">
                        Atuação conforme cobertura aprovada
                      </span>
                    </div>
                    <div className="flex items-center justify-center gap-2">
                      <MapPin
                        className="text-primary h-4 w-4"
                        strokeWidth={1.5}
                      />
                      <span className="text-sm">Sede em Poá, SP</span>
                    </div>
                  </div>
                </PremiumCard>
              </motion.div>
            </SectionReveal>
          </Container>
        </Section>

        <Section className="before:from-background before:via-surface/30 before:to-background relative before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-b">
          <Container>
            <SectionReveal staggerDelay={0.2} className="mb-16 text-center">
              <motion.h2
                variants={revealUp}
                className="text-foreground text-3xl font-bold sm:text-4xl"
              >
                Política da Qualidade
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-muted-foreground mx-auto mt-4 max-w-2xl text-lg"
              >
                Compromisso contínuo com a excelência e melhoria.
              </motion.p>
            </SectionReveal>

            <div className="relative mx-auto max-w-[1920px] xl:max-w-[2200px]">
              <SectionReveal
                staggerDelay={0.1}
                className="relative grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
              >
                {qualityPolicies.map((policy) => (
                  <motion.div
                    key={policy.label}
                    variants={revealUp}
                    className="group/card h-full"
                  >
                    <PremiumCard
                      rounded="2xl"
                      hover
                      interactable
                      className="flex h-full flex-col p-6 text-center"
                    >
                      <div className="bg-primary/10 text-primary group-hover/card:bg-primary/20 mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300 group-hover/card:scale-110">
                        <CheckCircle className="h-7 w-7" strokeWidth={1.5} />
                      </div>
                      <span className="text-primary text-xs font-semibold tracking-widest uppercase">
                        {policy.label}
                      </span>
                      <h3 className="text-foreground group-hover/card:text-primary my-3 text-lg font-semibold transition-colors">
                        {policy.title}
                      </h3>
                      <p className="text-muted-foreground mt-auto text-sm leading-relaxed">
                        {policy.description}
                      </p>
                    </PremiumCard>
                  </motion.div>
                ))}
              </SectionReveal>
            </div>
          </Container>
        </Section>

        <Section className="before:from-surface-alt/30 relative overflow-hidden before:absolute before:inset-0 before:-z-10 before:bg-gradient-to-b before:to-transparent">
          <Container>
            <SectionReveal
              staggerDelay={0.06}
              className="mx-auto w-full max-w-screen-2xl"
            >
              <motion.div
                variants={revealUp}
                className="border-border/40 shadow-glass relative isolate mb-8 min-h-[260px] overflow-hidden rounded-[2rem] border sm:min-h-[320px] lg:min-h-[360px]"
              >
                <SafeImage
                  src={SERVICE_IMAGES.facilities}
                  alt="Equipe e operação de Facilities da J&S Empregos"
                  className="absolute inset-0 h-full w-full object-cover"
                  loading="lazy"
                  decoding="async"
                />
                <div
                  className="from-background/95 via-background/70 to-background/15 absolute inset-0 bg-gradient-to-r"
                  aria-hidden="true"
                />
                <div className="relative z-10 flex min-h-[260px] flex-col justify-center p-6 sm:min-h-[320px] sm:p-10 lg:min-h-[360px] lg:max-w-3xl lg:p-14">
                  <p className="text-primary mb-3 text-sm font-semibold tracking-[0.18em] uppercase">
                    Onde atuamos
                  </p>
                  <h2 className="text-foreground text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
                    Nossa presença regional
                  </h2>
                  <p className="text-foreground/85 mt-4 max-w-2xl text-base leading-relaxed sm:text-lg">
                    Conectando empresas, profissionais e oportunidades de
                    trabalho nos municípios atendidos pela J&amp;S Empregos.
                  </p>
                </div>
              </motion.div>

              <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div
                  role="group"
                  aria-label="Municípios no catálogo"
                  className="border-border/70 bg-card/90 rounded-2xl border p-5 shadow-sm sm:p-6"
                >
                  <p className="text-primary text-3xl font-bold sm:text-4xl">
                    {catalogStatus === 'ready' ? municipalities.length : '—'}
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Municípios no catálogo
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Municípios com cobertura"
                  className="border-border/70 bg-card/90 rounded-2xl border p-5 shadow-sm sm:p-6"
                >
                  <p className="text-primary text-3xl font-bold sm:text-4xl">
                    {coverageStatus === 'ready'
                      ? municipalitiesWithCoverage
                      : '—'}
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Cidades com cobertura publicada
                  </p>
                </div>
                <div
                  role="group"
                  aria-label="Vagas publicadas no total"
                  className="border-border/70 bg-card/90 rounded-2xl border p-5 shadow-sm sm:p-6"
                >
                  <p className="text-primary text-3xl font-bold sm:text-4xl">
                    {isLoadingJobs || jobsError
                      ? '—'
                      : activePublishedJobs.length}
                  </p>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Vagas publicadas
                  </p>
                </div>
              </div>

              {catalogStatus === 'loading' && (
                <p
                  role="status"
                  className="text-muted-foreground rounded-xl border p-4 text-sm"
                >
                  Carregando catálogo de municípios…
                </p>
              )}
              {catalogStatus === 'unavailable' && (
                <p
                  role="status"
                  className="text-muted-foreground rounded-xl border p-4 text-sm"
                >
                  O catálogo regional ainda não está instalado neste ambiente.
                </p>
              )}
              {catalogStatus === 'error' && (
                <p
                  role="alert"
                  className="text-muted-foreground rounded-xl border p-4 text-sm"
                >
                  {catalogError ??
                    'Não foi possível carregar o catálogo regional.'}{' '}
                  <button
                    type="button"
                    onClick={() => void refetchRegionalData()}
                    className="text-primary font-semibold underline"
                  >
                    Tentar novamente
                  </button>
                </p>
              )}
              {catalogStatus === 'ready' && municipalities.length === 0 && (
                <p
                  role="status"
                  className="text-muted-foreground rounded-xl border p-4 text-sm"
                >
                  Nenhum município foi publicado no catálogo regional.
                </p>
              )}
              {catalogStatus === 'ready' &&
                municipalities.length === 0 &&
                coverageStatus === 'ready' &&
                areas.length === 0 && (
                  <p
                    role="status"
                    className="text-muted-foreground rounded-xl border p-4 text-sm"
                  >
                    Não há associações de serviço publicadas. A presença no
                    catálogo regional, por si só, não confirma cobertura
                    comercial.
                  </p>
                )}

              {catalogStatus === 'ready' && municipalities.length > 0 && (
                <>
                  <div className="border-border bg-background mb-6 grid gap-4 rounded-2xl border p-4 sm:grid-cols-2 sm:p-5">
                    <label className="text-foreground text-sm font-medium">
                      Pesquisar município
                      <input
                        type="search"
                        value={municipalityQuery}
                        onChange={(event) =>
                          setMunicipalityQuery(event.target.value)
                        }
                        placeholder="Digite uma cidade ou UF"
                        aria-label="Pesquisar município no catálogo regional"
                        className="border-border bg-background text-foreground mt-2 w-full rounded-xl border px-3 py-2.5"
                      />
                    </label>
                    <label className="text-foreground text-sm font-medium">
                      Município selecionado
                      <select
                        value={selectedCity}
                        onChange={(event) =>
                          setSelectedCity(event.target.value)
                        }
                        aria-label="Selecione seu município"
                        className="border-border bg-background text-foreground mt-2 w-full rounded-xl border px-3 py-2.5"
                      >
                        {filteredMunicipalities.length === 0 && (
                          <option value="">Nenhum município encontrado</option>
                        )}
                        {filteredMunicipalities.map((municipality) => (
                          <option
                            key={municipality.id}
                            value={municipality.slug}
                          >
                            {municipality.city} — {municipality.uf}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {selectedMunicipality && (
                    <section
                      aria-label={`Cobertura em ${selectedMunicipality.city} — ${selectedMunicipality.uf}`}
                      className="border-border/70 bg-card rounded-3xl border p-5 shadow-sm sm:p-7 lg:p-9"
                    >
                      <header className="border-border/70 mb-6 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <p className="text-muted-foreground text-sm font-medium">
                            Município selecionado
                          </p>
                          <h3 className="text-foreground mt-1 text-2xl font-bold sm:text-3xl">
                            {selectedMunicipality.city} —{' '}
                            {selectedMunicipality.uf}
                          </h3>
                          {selectedMunicipality.isHeadquarters && (
                            <p className="text-primary mt-1 text-sm font-medium">
                              Sede da J&amp;S Empregos
                            </p>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          {selectedMunicipality.isHeadquarters && (
                            <a
                              href={headquartersMapsUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="border-border text-foreground hover:bg-muted inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium transition-colors"
                            >
                              <MapPin
                                className="text-primary h-4 w-4"
                                strokeWidth={1.5}
                              />
                              Ver endereço da sede
                            </a>
                          )}
                          <Link
                            to={normalizeHtmlPath('/contato')}
                            className="bg-primary text-primary-foreground inline-flex items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-transform hover:-translate-y-0.5"
                          >
                            Consultar atendimento
                            <span aria-hidden="true">→</span>
                          </Link>
                        </div>
                      </header>

                      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div
                          role="group"
                          aria-label="Serviços disponíveis"
                          className="border-border bg-background rounded-2xl border p-5 sm:p-6"
                        >
                          <p className="text-foreground text-3xl font-bold sm:text-4xl">
                            {coverageStatus === 'ready'
                              ? areasForSelectedCity.length
                              : '—'}
                          </p>
                          <p className="text-muted-foreground mt-1 text-sm">
                            Serviços disponíveis
                          </p>
                        </div>
                        <div
                          role="group"
                          aria-label="Vagas publicadas"
                          className="border-border bg-background rounded-2xl border p-5 sm:p-6"
                        >
                          <p className="text-foreground text-3xl font-bold sm:text-4xl">
                            {isLoadingJobs || jobsError
                              ? '—'
                              : jobsForSelectedCity.length}
                          </p>
                          <p className="text-muted-foreground mt-1 text-sm">
                            Vagas publicadas
                          </p>
                        </div>
                      </div>

                      <section
                        aria-labelledby="regional-services-title"
                        className="mb-9"
                      >
                        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                          <div>
                            <h4
                              id="regional-services-title"
                              className="text-foreground text-xl font-bold sm:text-2xl"
                            >
                              Conheça nossos serviços na região
                            </h4>
                            <p className="text-muted-foreground mt-1 text-sm">
                              Atendimento comercial conforme as associações
                              publicadas para este município.
                            </p>
                          </div>
                          {coverageStatus === 'error' && (
                            <button
                              type="button"
                              onClick={() => void refetchRegionalData()}
                              className="text-primary self-start text-sm font-semibold underline sm:self-auto"
                            >
                              Tentar novamente
                            </button>
                          )}
                        </div>
                        {coverageStatus === 'loading' && (
                          <p
                            role="status"
                            className="text-muted-foreground rounded-xl border p-4 text-sm"
                          >
                            Carregando serviços publicados…
                          </p>
                        )}
                        {coverageStatus === 'unavailable' && (
                          <p
                            role="status"
                            className="text-muted-foreground rounded-xl border p-4 text-sm"
                          >
                            A view pública de cobertura ainda não está instalada
                            neste ambiente.
                          </p>
                        )}
                        {coverageStatus === 'error' && (
                          <p
                            role="alert"
                            className="text-muted-foreground rounded-xl border p-4 text-sm"
                          >
                            {coverageError ??
                              'Não foi possível carregar os serviços publicados.'}
                          </p>
                        )}
                        {coverageStatus === 'ready' &&
                          areasForSelectedCity.length === 0 && (
                            <div className="border-border bg-background rounded-2xl border p-5">
                              <p
                                role="status"
                                className="text-muted-foreground text-sm"
                              >
                                Nenhum serviço publicado para este município.
                              </p>
                              <Link
                                to={normalizeHtmlPath('/contato')}
                                className="text-primary mt-3 inline-flex text-sm font-semibold"
                              >
                                Consultar disponibilidade
                              </Link>
                            </div>
                          )}
                        {coverageStatus === 'ready' &&
                          areasForSelectedCity.length > 0 && (
                            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                              {areasForSelectedCity.map((area) => {
                                const service = servicesBySlug.get(
                                  area.serviceSlug,
                                );
                                const serviceName =
                                  service?.title || area.serviceName;
                                const cover = resolveServiceCover(
                                  service?.image,
                                  {
                                    slug: area.serviceSlug,
                                    fallbackType: 'servicos',
                                  },
                                );
                                const regionalHref = normalizeHtmlPath(
                                  generateServiceRegionalSlug(
                                    area.serviceSlug,
                                    selectedMunicipality.city,
                                    selectedMunicipality.uf,
                                  ),
                                );
                                const serviceHref = normalizeHtmlPath(
                                  `/servicos/${area.serviceSlug}`,
                                );

                                return (
                                  <motion.article
                                    key={area.serviceId}
                                    initial={false}
                                    animate="visible"
                                    variants={revealUp}
                                    className="h-full"
                                  >
                                    <PremiumCard
                                      rounded="2xl"
                                      hover
                                      interactable
                                      className="group/card flex h-full flex-col overflow-hidden p-0"
                                    >
                                      <div className="bg-surface-alt relative aspect-[16/10] overflow-hidden">
                                        <SafeImage
                                          src={cover}
                                          alt={`Imagem do serviço ${serviceName} da J&S Empregos`}
                                          className="h-full w-full object-cover transition-transform duration-500 group-hover/card:scale-[1.03]"
                                          loading="lazy"
                                          decoding="async"
                                        />
                                      </div>
                                      <div className="flex h-full flex-col p-5">
                                        <h5 className="text-foreground text-lg font-semibold">
                                          {serviceName}
                                        </h5>
                                        {service?.shortDescription && (
                                          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                                            {service.shortDescription}
                                          </p>
                                        )}
                                        {isLoadingServices && (
                                          <p
                                            role="status"
                                            className="text-muted-foreground mt-2 text-xs"
                                          >
                                            Carregando detalhes do serviço…
                                          </p>
                                        )}
                                        {servicesError && !service && (
                                          <p
                                            role="status"
                                            className="text-muted-foreground mt-2 text-xs"
                                          >
                                            Descrição indisponível neste
                                            momento.
                                          </p>
                                        )}
                                        <div className="mt-auto flex flex-col gap-2 pt-5">
                                          <Link
                                            to={regionalHref}
                                            aria-label={`Conhecer atendimento em ${selectedMunicipality.city}: ${serviceName}`}
                                            className="bg-primary text-primary-foreground inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold transition-transform hover:-translate-y-0.5"
                                          >
                                            Conhecer atendimento
                                          </Link>
                                          <Link
                                            to={serviceHref}
                                            aria-label={`Conhecer serviço completo: ${serviceName}`}
                                            className="text-primary inline-flex min-h-10 items-center justify-center rounded-xl px-3 py-2 text-sm font-semibold hover:underline"
                                          >
                                            Conhecer serviço completo
                                          </Link>
                                        </div>
                                      </div>
                                    </PremiumCard>
                                  </motion.article>
                                );
                              })}
                            </div>
                          )}
                      </section>

                      <section aria-labelledby="regional-jobs-title">
                        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <p className="text-primary text-xs font-semibold tracking-[0.16em] uppercase">
                              Oportunidades locais
                            </p>
                            <h4
                              id="regional-jobs-title"
                              className="text-foreground mt-1 text-xl font-bold sm:text-2xl"
                            >
                              Oportunidades em {selectedMunicipality.city}
                            </h4>
                          </div>
                          <Link
                            to={normalizeHtmlPath('/vagas')}
                            className="text-primary text-sm font-semibold"
                          >
                            Ver todas as vagas
                          </Link>
                        </div>
                        {isLoadingJobs && (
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
                            Não foi possível consultar as vagas agora. Você pode
                            abrir o quadro geral de oportunidades.
                          </p>
                        )}
                        {!isLoadingJobs &&
                          !jobsError &&
                          jobsForSelectedCity.length === 0 && (
                            <p
                              role="status"
                              className="text-muted-foreground rounded-xl border p-4 text-sm"
                            >
                              Nenhuma vaga publicada neste município no momento.
                            </p>
                          )}
                        {!isLoadingJobs &&
                          !jobsError &&
                          jobsForSelectedCity.length > 0 && (
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                              {jobsForSelectedCity.slice(0, 6).map((job) => {
                                const media = resolveVacancyMedia(
                                  {
                                    title: job.title,
                                    slug: job.slug,
                                    jobImageUrl: job.imagem_url,
                                    jobImagePurpose: editorialJobImagePurpose(
                                      job.metadata,
                                    ),
                                    jobImageApprovedForPublication:
                                      job.metadata?.approved_for_publication !==
                                      false,
                                    confidential:
                                      job.metadata?.confidential === true,
                                  },
                                  'card',
                                );
                                const jobHref = normalizeHtmlPath(
                                  `/vagas/${canonicalizePublicJobSlug(job.slug)}`,
                                );

                                return (
                                  <article
                                    key={job.id}
                                    className="border-border bg-background flex flex-col overflow-hidden rounded-2xl border shadow-sm sm:flex-row"
                                  >
                                    {media && (
                                      <div className="relative aspect-video w-full shrink-0 overflow-hidden sm:aspect-auto sm:h-auto sm:w-28">
                                        <SafeImage
                                          src={media.imageUrl}
                                          alt={media.altText}
                                          className="h-full w-full object-cover"
                                          style={{
                                            objectPosition:
                                              media.objectPosition,
                                          }}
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
                                    <div className="flex min-h-36 flex-1 flex-col p-4">
                                      <h5 className="text-foreground font-semibold">
                                        {job.title}
                                      </h5>
                                      <p className="text-muted-foreground mt-1 text-sm">
                                        {job.city} — {job.state}
                                      </p>
                                      <Link
                                        to={jobHref}
                                        aria-label={`Ver oportunidade: ${job.title}`}
                                        className="text-primary mt-auto inline-flex items-center gap-2 pt-4 text-sm font-semibold hover:underline"
                                      >
                                        Ver oportunidade{' '}
                                        <span aria-hidden="true">→</span>
                                      </Link>
                                    </div>
                                  </article>
                                );
                              })}
                            </div>
                          )}
                      </section>
                    </section>
                  )}
                </>
              )}
            </SectionReveal>
          </Container>
        </Section>

        <GoogleReputation
          showReviewActions
          mode="LINK_ONLY"
          title="Sua opinião é importante para nós"
          description="Sua experiência nos ajuda a melhorar nossos serviços de recrutamento, seleção e terceirização. Se você já foi atendido pela J&S, compartilhe sua experiência em nosso perfil oficial no Google."
        />

        <Section className="bg-primary">
          <Container>
            <SectionReveal staggerDelay={0.2} className="text-center">
              <motion.h2
                variants={revealUp}
                className="text-primary-foreground text-3xl font-bold sm:text-4xl"
              >
                Pronto para elevar sua equipe?
              </motion.h2>
              <motion.p
                variants={revealUp}
                className="text-primary-foreground/80 mx-auto mt-4 max-w-2xl text-lg"
              >
                Conectamos empresas e talentos com expertise em recrutamento,
                seleção e facilities.
              </motion.p>
              <motion.div
                variants={revealUp}
                className="mt-8 flex flex-col justify-center gap-4 sm:flex-row"
              >
                <MotionLink
                  to="/contato"
                  whileHover={{
                    scale: 1.05,
                    boxShadow: '0 0 30px hsla(43, 74%, 40%, 0.5)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  className="btn-primary text-primary-foreground inline-flex items-center justify-center rounded-xl px-8 py-3 text-sm font-semibold shadow-lg transition-all duration-300"
                >
                  Fale conosco
                </MotionLink>
                <MotionLink
                  to="/vagas/"
                  whileHover={{
                    scale: 1.05,
                    boxShadow: '0 0 20px hsla(43, 74%, 40%, 0.3)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  className="border-primary-foreground/30 text-primary-foreground inline-flex items-center justify-center rounded-xl border bg-transparent px-8 py-3 text-sm font-semibold transition-all duration-300"
                >
                  Ver vagas
                </MotionLink>
                {/*
                  Conteúdos para Empresas: link contextual exigido pelo pacote
                  institucional. Aponta para a página própria, não para /sobre.
                */}
                <MotionLink
                  to="/empresas/conteudos"
                  whileHover={{
                    scale: 1.05,
                    boxShadow: '0 0 20px hsla(43, 74%, 40%, 0.3)',
                  }}
                  whileTap={{ scale: 0.98 }}
                  className="border-primary-foreground/30 text-primary-foreground inline-flex items-center justify-center rounded-xl border bg-transparent px-8 py-3 text-sm font-semibold transition-all duration-300"
                >
                  Conteúdos para Empresas
                </MotionLink>
              </motion.div>
            </SectionReveal>
          </Container>
        </Section>
      </div>
    </NightSky>
  );
}
