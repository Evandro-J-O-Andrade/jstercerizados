import type { VacancyMediaPurpose } from './vacancyMediaManifest';
import {
  VACANCY_GALLERY_BY_CATEGORY,
  VACANCY_GALLERY_BY_SLUG,
  type VacancyGalleryImage,
} from './vacancyGalleryManifest';
import {
  isSameVacancyMediaUrl,
  isVacancyPhotoUrl,
  resolveVacancyPhoto,
} from './vacancyPhotos';

export type { VacancyMediaPurpose } from './vacancyMediaManifest';
export type { VacancyGalleryImage } from './vacancyGalleryManifest';

export type VacancyVisualKind =
  | 'job-image'
  | 'category-photo'
  | 'company-logo'
  | 'institutional'
  | 'confidential';

export type VacancyCategory =
  | 'administrativo'
  | 'atendimento'
  | 'facilities'
  | 'gestao'
  | 'industria'
  | 'logistica'
  | 'portaria'
  | 'rh'
  | 'tecnologia'
  | 'geral';

export interface VacancyVisualInput {
  title: string;
  slug?: string | null;
  area?: string | null;
  jobImageUrl?: string | null;
  /** Imagem legada sem finalidade explícita é elegível apenas para o hero. */
  jobImagePurpose?: VacancyMediaPurpose;
  /** URLs legadas já fornecidas pela camada pública podem omitir a flag. */
  jobImageApprovedForPublication?: boolean;
  jobImageWidth?: number | null;
  jobImageHeight?: number | null;
  companyLogoUrl?: string | null;
  companyLogoWidth?: number | null;
  companyLogoHeight?: number | null;
  companyName?: string | null;
  confidential?: boolean;
  /**
   * Autorização de uso da marca/logo do contratante.
   * `undefined` preserva o comportamento atual (logo exibido quando a vaga não
   * é confidencial). O CMS pode revogar explicitamente com `false`.
   */
  companyLogoAuthorized?: boolean;
}

export interface VacancyMedia {
  kind: Extract<
    VacancyVisualKind,
    'job-image' | 'category-photo' | 'company-logo'
  >;
  imageUrl: string;
  altText: string;
  /** Mídia do CMS pode chegar sem dimensões fornecidas. */
  width: number | null;
  height: number | null;
  objectPosition: string;
  illustrative: boolean;
  approvedForPublication: true;
}

export interface VacancyVisual {
  kind: VacancyVisualKind;
  category: VacancyCategory;
  imageUrl: string | null;
  altText: string;
  companyLabel: string;
  width: number | null;
  height: number | null;
  /** Ponto focal da fotografia, quando o acervo define um. */
  objectPosition?: string;
  /** `true` quando a fotografia ilustra a categoria e não a vaga/empresa real. */
  illustrative: boolean;
}

const CATEGORY_TERMS: ReadonlyArray<{
  category: VacancyCategory;
  terms: readonly string[];
}> = [
  {
    category: 'administrativo',
    terms: ['administr', 'financeir', 'contabil', 'fiscal', 'compras'],
  },
  {
    category: 'atendimento',
    terms: ['atendimento', 'recep', 'comercial', 'vendas', 'cliente'],
  },
  {
    category: 'portaria',
    terms: [
      'portaria',
      'controle de acesso',
      'vigilante',
      'segurança patrimonial',
    ],
  },
  {
    category: 'facilities',
    terms: ['limpeza', 'facilities', 'zelador', 'conservação', 'jardinagem'],
  },
  {
    category: 'gestao',
    terms: ['gestão', 'gerente', 'supervisor', 'coordenador', 'coordenação'],
  },
  {
    category: 'industria',
    terms: ['produção', 'lamina', 'operador', 'industrial', 'manutenção'],
  },
  {
    category: 'logistica',
    terms: ['logística', 'estoque', 'armaz', 'expedição', 'motorista'],
  },
  {
    category: 'rh',
    terms: ['recursos humanos', 'recrut', 'seleção', 'departamento pessoal'],
  },
  {
    category: 'tecnologia',
    terms: ['desenvolv', 'software', 'dados', 'tecnologia', 'ti ', 'devops'],
  },
];

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR');
}

/** Nome legível da categoria para textos alternativos. */
export function categoryLabel(category: VacancyCategory): string {
  const labels: Record<VacancyCategory, string> = {
    administrativo: 'área administrativa',
    atendimento: 'atendimento ao cliente',
    facilities: 'limpeza e conservação',
    gestao: 'gestão e liderança',
    industria: 'indústria e produção',
    logistica: 'logística',
    portaria: 'portaria e controle de acesso',
    rh: 'recursos humanos',
    tecnologia: 'tecnologia',
    geral: 'ambiente de trabalho',
  };
  return labels[category];
}

export function inferVacancyCategory(
  title: string,
  area?: string | null,
): VacancyCategory {
  const searchable = normalize(`${title} ${area ?? ''}`);
  return (
    CATEGORY_TERMS.find(({ terms }) =>
      terms.some((term) => searchable.includes(normalize(term))),
    )?.category ?? 'geral'
  );
}

function resolveCompanyLabel(input: VacancyVisualInput): string {
  return input.confidential
    ? 'Empresa confidencial'
    : input.companyName?.trim() || 'Divulgação pela J&S Empregos LTDA';
}

function publicMediaUrl(
  url: string | null | undefined,
  authorized: boolean,
): string | null {
  const source = url?.trim();
  return authorized && source && !isVacancyPhotoUrl(source) ? source : null;
}

/**
 * Fallbacks institucionais por finalidade. Só entram na camada de
 * apresentação (VacancyCard, VagaDetalhe) quando não existe mídia aprovada
 * para o cargo/profissão/categoria. Nunca substituem fotos reais aprovadas.
 * O cargo é sempre renderizado em HTML, nunca gravado na imagem.
 *
 * Nota: o resolver canônico continua devolvendo `null` quando não há mídia
 * aprovada, preservando o bloqueio Stage 02 (atendimento/tecnologia/logística
 * com `approved_for_publication=false`). Os componentes decidem se usam o
 * fallback institucional ou exibem um estado vazio.
 */
export const FALLBACK_BY_PURPOSE: Record<
  Exclude<VacancyMediaPurpose, 'sidebar'>,
  { src: string; alt: string }
> = {
  card: {
    src: '/images/vagas/fallback/fallback-card-institucional.webp',
    alt: 'Arte institucional J&S Empregos para oportunidade de vaga',
  },
  hero: {
    src: '/images/vagas/fallback/fallback-banner-horizontal-sem-cargo.webp',
    alt: 'Banner institucional J&S Empregos para divulgação de vaga',
  },
  insider: {
    src: '/images/vagas/fallback/fallback-galeria-sem-fotos.webp',
    alt: 'Galeria de imagens em preparação — J&S Empregos',
  },
} as const;

/**
 * Seleciona mídia da vaga ou acervo do slug ou categoria. A marca só pode
 * ocupar uma posição secundária, nunca a fotografia principal de card/hero.
 * Insider usa acervo autorizado de origem diferente da fotografia do hero.
 */
export function resolveVacancyMedia(
  input: VacancyVisualInput,
  purpose: VacancyMediaPurpose,
): VacancyMedia | null {
  const jobImageUrl = publicMediaUrl(
    input.jobImageUrl,
    !input.confidential && input.jobImageApprovedForPublication !== false,
  );
  const jobImagePurpose = input.jobImagePurpose ?? 'hero';
  if (
    jobImageUrl &&
    jobImagePurpose === purpose &&
    !isSameVacancyMediaUrl(jobImageUrl, input.companyLogoUrl)
  ) {
    return {
      kind: 'job-image',
      imageUrl: jobImageUrl,
      altText: `Imagem da oportunidade de ${input.title}`,
      width: input.jobImageWidth ?? null,
      height: input.jobImageHeight ?? null,
      objectPosition: 'center 35%',
      illustrative: false,
      approvedForPublication: true,
    };
  }

  const photoInput = {
    slug: input.slug,
    category: inferVacancyCategory(input.title, input.area),
  };
  const heroSource =
    purpose === 'insider' && !(jobImageUrl && jobImagePurpose === 'hero')
      ? resolveVacancyPhoto(photoInput, 'hero').photo?.source
      : undefined;
  const { photo } = resolveVacancyPhoto(photoInput, purpose, heroSource);
  if (photo) {
    return {
      kind: 'category-photo',
      imageUrl: photo.src,
      altText: photo.alt,
      width: photo.width,
      height: photo.height,
      objectPosition: photo.objectPosition,
      illustrative: photo.illustrative,
      approvedForPublication: true,
    };
  }

  const logoUrl = publicMediaUrl(
    input.companyLogoUrl,
    !input.confidential && input.companyLogoAuthorized !== false,
  );
  if (!logoUrl || purpose !== 'sidebar') return null;

  return {
    kind: 'company-logo',
    imageUrl: logoUrl,
    altText: `Logo de ${resolveCompanyLabel(input)}`,
    width: input.companyLogoWidth ?? null,
    height: input.companyLogoHeight ?? null,
    objectPosition: 'center',
    illustrative: false,
    approvedForPublication: true,
  };
}

/** Preserva o estado institucional e a identificação de vaga confidencial. */
export function resolveVacancyVisual(
  input: VacancyVisualInput,
  purpose: VacancyMediaPurpose = 'hero',
): VacancyVisual {
  const media = resolveVacancyMedia(input, purpose);
  const placeholder = input.confidential
    ? `Identidade neutra para a vaga de ${input.title}`
    : `Identidade institucional para a vaga de ${input.title}`;

  return {
    kind: input.confidential
      ? 'confidential'
      : (media?.kind ?? 'institutional'),
    category: inferVacancyCategory(input.title, input.area),
    companyLabel: resolveCompanyLabel(input),
    imageUrl: media?.imageUrl ?? null,
    altText: media?.altText ?? placeholder,
    width: media?.width ?? null,
    height: media?.height ?? null,
    objectPosition: media?.objectPosition,
    illustrative: media?.illustrative ?? false,
  };
}

/**
 * Galeria "Conheça o ambiente de trabalho".
 *
 * Ordem: família de cargo (laminação vs marcenaria/produção) e depois a
 * categoria inferida. Categoria sem acervo aprovado devolve lista vazia — a
 * seção não é renderizada, em vez de repetir a foto do hero ou usar imagem de
 * outra profissão.
 */
export function resolveVacancyGallery(input: {
  slug?: string | null;
  category?: VacancyCategory | string | null;
}): readonly VacancyGalleryImage[] {
  const slug = input.slug?.trim().toLocaleLowerCase('pt-BR') ?? '';
  const bySlug = VACANCY_GALLERY_BY_SLUG.find(({ slugPattern }) =>
    slugPattern.test(slug),
  );
  if (bySlug) return bySlug.images;

  const category = input.category?.trim().toLocaleLowerCase('pt-BR') ?? '';
  return VACANCY_GALLERY_BY_CATEGORY[category] ?? [];
}
