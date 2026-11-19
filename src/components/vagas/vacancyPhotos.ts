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
}

/** Banner institucional do portal (fotografia sem texto). */
export const VACANCY_PORTAL_BANNER =
  '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp';

/**
 * Fotografias específicas por slug de vaga.
 * Entram apenas quando a imagem realmente corresponde àquela oportunidade.
 */
const PHOTOS_BY_SLUG: Readonly<Record<string, VacancyPhoto>> = {
  'auxiliar-de-laminacao': {
    src: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    alt: 'Profissional da indústria com equipamentos de proteção em ambiente de produção',
    objectPosition: 'center 32%',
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
  },
  industria: {
    src: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    alt: 'Profissional industrial com capacete e equipamentos de proteção',
    objectPosition: 'center 32%',
  },
  rh: {
    src: '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
    alt: 'Equipe de recrutamento durante uma entrevista profissional',
    objectPosition: 'center 38%',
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
    return { photo: PHOTOS_BY_SLUG[slug], illustrative: false };
  }

  const category = input.category?.trim();
  if (category && PHOTOS_BY_CATEGORY[category]) {
    return { photo: PHOTOS_BY_CATEGORY[category], illustrative: true };
  }

  return { photo: null, illustrative: false };
}
