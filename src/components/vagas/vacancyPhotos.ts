/**
 * Acervo fotográfico do portal de vagas.
 *
 * REGRAS DESTE MÓDULO
 * - Só referencia arquivos que existem em `public/images/vagas/**`.
 * - Fotografias não contêm texto impresso: títulos, badges e CTAs são HTML.
 * - Nenhuma foto é associada a uma empresa ou local real de trabalho. Quando a
 *   foto é de categoria (e não específica da vaga), o consumidor deve tratá-la
 *   como ilustrativa.
 * - Não criar nem renomear assets aqui: o Bunker/CMS continua sendo a fonte das
 *   imagens próprias da vaga (`jobs.metadata.imagem_url` e `media_assets`).
 */

export interface VacancyPhoto {
  src: string;
  alt: string;
  objectPosition?: string;
  /**
   * Fotografia de acervo genérico (não é o local/equipe do contratante).
   * Quando `true`, a interface exibe o selo "Imagem ilustrativa".
   */
  illustrative?: boolean;
}

/** Banner institucional do portal (fotografia sem texto). */
export const VACANCY_PORTAL_BANNER =
  '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp';

/**
 * Fotografias específicas por slug de vaga.
 *
 * As chaves são slugs REAIS e explícitos — nada de `includes` sobre o slug,
 * que associaria a foto à vaga errada. O alias abaixo usa o slug publicado da
 * oportunidade de laminação da Abarca Móveis.
 */
const PHOTOS_BY_SLUG: Readonly<Record<string, VacancyPhoto>> = {
  'auxiliar-de-laminacao': {
    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    alt: 'Profissionais de indústria com EPIs em área de laminação',
    objectPosition: 'center 32%',
    illustrative: true,
  },
  'auxiliar-de-laminacao-poa-2026-11': {
    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    alt: 'Profissionais de indústria com EPIs em área de laminação',
    objectPosition: 'center 32%',
    illustrative: true,
  },
};

/**
 * Fotografias por categoria profissional.
 *
 * Existe apenas para as categorias com acervo real aprovado. Categorias sem
 * fotografia caem no layout institucional — nunca em imagem de outra profissão
 * escolhida por semelhança de texto.
 */
const PHOTOS_BY_CATEGORY: Readonly<Record<string, VacancyPhoto>> = {
  facilities: {
    src: '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
    alt: 'Profissionais de limpeza e conservação em ambiente empresarial',
    objectPosition: 'center 40%',
    illustrative: true,
  },
  industria: {
    src: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    alt: 'Profissional industrial com capacete e equipamentos de proteção',
    objectPosition: 'center 32%',
    illustrative: true,
  },
  rh: {
    src: '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
    alt: 'Equipe de recrutamento durante uma entrevista profissional',
    objectPosition: 'center 38%',
    illustrative: true,
  },
  gestao: {
    src: '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
    alt: 'Profissional de gestão acompanhando a operação de uma equipe',
    objectPosition: 'center 40%',
    illustrative: true,
  },
  portaria: {
    src: '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
    alt: 'Profissional de portaria com controle de acesso em ambiente corporativo',
    objectPosition: 'center 38%',
    illustrative: true,
  },
};

export interface VacancyPhotoResolution {
  photo: VacancyPhoto | null;
  /** `true` quando a foto representa a categoria, não a vaga específica. */
  illustrative: boolean;
}

export function resolveVacancyPhoto(input: {
  slug?: string | null;
  category?: string | null;
}): VacancyPhotoResolution {
  const slug = input.slug?.trim();
  if (slug && PHOTOS_BY_SLUG[slug]) {
    const photo = PHOTOS_BY_SLUG[slug];
    return { photo, illustrative: photo.illustrative ?? false };
  }

  const category = input.category?.trim();
  if (category && PHOTOS_BY_CATEGORY[category]) {
    return { photo: PHOTOS_BY_CATEGORY[category], illustrative: true };
  }

  return { photo: null, illustrative: false };
}
