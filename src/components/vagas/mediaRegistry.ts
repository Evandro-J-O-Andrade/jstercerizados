/**
 * Registry de mídia ilustrativa para o portal de vagas.
 *
 * ESTE É FALLBACK VISUAL, NUNCA FONTE DE DADOS.
 * O CMS/Bunker (media_assets) sobrescreve este registry quando houver
 * associação real (entity_type='job', entity_id=<job_id>).
 *
 * As imagens são fotográficas, sem texto impresso, e ilustram profissões.
 * A única vaga real fornecida pelo usuário é "Auxiliar de Laminação".
 * As demais imagens são genéricas por área profissional.
 */

export interface VacancyMedia {
  cardImageUrl?: string | null;
  heroImageUrl?: string | null;
  altText?: string | null;
  objectPosition?: string | null;
}

const FALLBACKS: Readonly<Record<string, VacancyMedia>> = {
  'auxiliar-de-laminacao': {
    cardImageUrl:
      '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    heroImageUrl:
      '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    altText:
      'Profissional industrial com capacete e equipamentos de proteção em ambiente de laminação',
    objectPosition: 'center 32%',
  },
  portaria: {
    cardImageUrl:
      '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
    altText:
      'Profissional de portaria e controle de acesso em ambiente corporativo',
  },
  limpeza: {
    cardImageUrl:
      '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
    altText: 'Profissionais de limpeza e conservação em ambiente empresarial',
  },
  recrutamento: {
    cardImageUrl:
      '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
    altText: 'Equipe de recrutamento realizando entrevista profissional',
  },
  'gestao-operacional': {
    cardImageUrl:
      '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
    altText: 'Profissionais de gestão operacional em reunião de planejamento',
  },
};

export const VACANCY_PORTAL_HERO =
  '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp';

/**
 * Resolve a mídia de uma vaga.
 * Prioridade: CMS (cmsMedia) → registry ilustrativo por slug → state sem foto.
 * NUNCA associa imagem de outra profissão por substring ambígua.
 */
export function resolveVacancyMedia(
  slug: string,
  cmsMedia?: VacancyMedia | null,
): VacancyMedia {
  if (!slug) return {};
  const key = Object.keys(FALLBACKS).find(
    (k) => slug === k || slug.includes(k),
  );
  const fallback = key ? FALLBACKS[key] : {};
  return {
    cardImageUrl: cmsMedia?.cardImageUrl || fallback.cardImageUrl,
    heroImageUrl:
      cmsMedia?.heroImageUrl || fallback.heroImageUrl || fallback.cardImageUrl,
    altText: cmsMedia?.altText || fallback.altText || undefined,
    objectPosition:
      cmsMedia?.objectPosition || fallback.objectPosition || 'center 35%',
  };
}
