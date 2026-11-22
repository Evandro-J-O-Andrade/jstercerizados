import type { EditorialJobImagePurpose as VacancyMediaPurpose } from '@/utils/job-media';

export type { EditorialJobImagePurpose as VacancyMediaPurpose } from '@/utils/job-media';

export interface VacancyPhoto {
  src: string;
  alt: string;
  width: number;
  height: number;
  objectPosition: string;
  illustrative: true;
  approvedForPublication: boolean;
  /** Reenquadramentos da mesma fotografia compartilham a origem. */
  source: string;
  purposes: readonly VacancyMediaPurpose[];
  slugs?: readonly string[];
  categoryFallback?: string;
}

const LAMINATION_SLUGS = [
  'auxiliar-de-laminacao',
  'auxiliar-de-laminacao-poa',
  'auxiliar-de-laminacao-poa-2026-11',
];

const ADMINISTRATIVE_SLUGS = [
  'assistente-administrativo-remoto',
  'auxiliar-administrativo',
  'assistente-de-compras',
  'ajudante-geral',
];

const STAGE_02_VARIANTS = [
  { file: 'card', purpose: 'card', width: 640, height: 480 },
  { file: 'banner', purpose: 'hero', width: 1600, height: 630 },
  { file: 'sidebar', purpose: 'sidebar', width: 520, height: 680 },
  { file: 'insider-01', purpose: 'insider', width: 960, height: 640 },
  { file: 'insider-02', purpose: 'insider', width: 960, height: 640 },
] as const;

function stage02Photos(
  category: string,
  slugs: readonly string[],
  alt: string,
  approvedForPublication: boolean,
): VacancyPhoto[] {
  return STAGE_02_VARIANTS.map(({ file, purpose, width, height }) => ({
    src: `/images/vagas/${category}/${file}-${category}.webp`,
    alt,
    width,
    height,
    objectPosition: 'center',
    illustrative: true,
    approvedForPublication,
    source: `stage-02/${category}`,
    purposes: [purpose],
    slugs,
  }));
}

const PUBLIC_PHOTO = {
  illustrative: true,
  approvedForPublication: true,
} as const;

const CATEGORY_PHOTO = {
  ...PUBLIC_PHOTO,
  width: 768,
  height: 512,
  purposes: ['card'],
} as const;

/**
 * Acervo editorial e decisões de publicação dos pacotes Stage 01 e Stage 02.
 * Os quinze recortes de montagem continuam bloqueados e fora de public/.
 */
export const VACANCY_MEDIA_MANIFEST: readonly VacancyPhoto[] = [
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/auxiliar-de-laminacao/banner-auxiliar-de-laminacao.webp',
    alt: 'Ilustração de ambiente industrial de laminação de madeira com operador em linha de produção',
    width: 2172,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/laminacao-banner',
    purposes: ['hero'],
    slugs: LAMINATION_SLUGS,
  },
  {
    ...PUBLIC_PHOTO,
    /*
     * Recorte alternativo da mesma fotografia de origem do banner Stage 01,
     * aprovado para publicação. O banner 3:1 é o recorte usado no hero do
     * slug; este recorte 16:9 permanece como ativo editorial secundário.
     */
    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    alt: 'Ambiente de laminação industrial com operador e máquinas de produção',
    width: 980,
    height: 960,
    objectPosition: 'center',
    source: 'stage-01/laminacao-hero-industria',
    purposes: ['hero'],
    slugs: LAMINATION_SLUGS,
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    alt: 'Ilustração de profissional industrial com capacete e equipamentos de proteção',
    width: 800,
    height: 800,
    objectPosition: 'center 32%',
    source: 'stage-01/laminacao',
    purposes: ['card'],
    slugs: LAMINATION_SLUGS,
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
    alt: 'Ilustração de profissionais de limpeza e conservação',
    objectPosition: 'center 40%',
    source: 'stage-01/facilities',
    categoryFallback: 'facilities',
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/facilities-limpeza/hero-facilities-limpeza.webp',
    alt: 'Ambiente de limpeza e conservação profissional',
    width: 2172,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/facilities',
    purposes: ['hero'],
    categoryFallback: 'facilities',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
    alt: 'Ilustração de uma entrevista de recrutamento',
    objectPosition: 'center 38%',
    source: 'stage-01/rh',
    categoryFallback: 'rh',
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/recrutamento-selecao/hero-recrutamento-selecao.webp',
    alt: 'Ambiente de recrutamento e seleção em escritório',
    width: 2172,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/rh',
    purposes: ['hero'],
    categoryFallback: 'rh',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
    alt: 'Ilustração de profissional de gestão acompanhando uma equipe',
    objectPosition: 'center 40%',
    source: 'stage-01/gestao',
    categoryFallback: 'gestao',
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/gestao-operacional/hero-gestao-operacional.webp',
    alt: 'Ambiente de gestão operacional com equipe em reunião',
    width: 2172,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/gestao',
    purposes: ['hero'],
    categoryFallback: 'gestao',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
    alt: 'Ilustração de profissional de portaria em posto de controle de acesso',
    objectPosition: 'center 38%',
    source: 'stage-01/portaria',
    categoryFallback: 'portaria',
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/portaria-controle-acesso/hero-portaria-controle-acesso.webp',
    alt: 'Posto de controle de acesso em entrada corporativa',
    width: 2172,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/portaria',
    purposes: ['hero'],
    categoryFallback: 'portaria',
  },
  {
    ...CATEGORY_PHOTO,
    src: '/images/vagas/producao-industrial/card-producao-industrial.webp',
    alt: 'Ilustração de ambiente industrial de produção e manutenção',
    width: 965,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/producao-industrial',
    categoryFallback: 'industria',
  },
  {
    ...PUBLIC_PHOTO,
    src: '/images/vagas/producao-industrial/hero-producao-industrial.webp',
    alt: 'Ambiente industrial de produção com máquinas e painéis de madeira',
    width: 2172,
    height: 724,
    objectPosition: 'center',
    source: 'stage-01/producao-industrial',
    purposes: ['hero'],
    categoryFallback: 'industria',
  },
  ...stage02Photos(
    'administrativo',
    ADMINISTRATIVE_SLUGS,
    'Ilustração de profissional de apoio administrativo usando um notebook em escritório',
    true,
  ),
  ...stage02Photos(
    'atendimento',
    ['consultor-de-vendas-hibrido'],
    'Ilustração de profissional de atendimento usando headset',
    false,
  ),
  ...stage02Photos(
    'tecnologia',
    ['analista-de-sistemas-sr', 'desenvolvedor-react'],
    'Ilustração de profissional junto a equipamentos de infraestrutura de TI',
    false,
  ),
  ...stage02Photos(
    'logistica',
    ['auxiliar-de-expedicao'],
    'Ilustração de profissional movimentando mercadorias em armazém',
    false,
  ),
];
