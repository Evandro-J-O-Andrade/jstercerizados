import type { VacancyMedia } from './types';

// Fallback visual por profissão, NUNCA fonte de dados de vagas.
// O CMS/media_assets deve sobrescrever este fallback quando houver associação real.
const FALLBACKS: Readonly<Record<string, VacancyMedia>> = {
  'auxiliar-de-laminacao': {
    cardImageUrl: '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
    heroImageUrl: '/images/vagas/auxiliar-de-laminacao/hero-auxiliar-de-laminacao-industria.webp',
    altText: 'Profissional industrial com capacete e equipamentos de proteção em ambiente de laminação',
    objectPosition: 'center 32%',
  },
  'portaria': { cardImageUrl: '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp', altText: 'Profissional de portaria e controle de acesso em ambiente corporativo' },
  'limpeza': { cardImageUrl: '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp', altText: 'Profissionais de limpeza e conservação em ambiente empresarial' },
  'recrutamento': { cardImageUrl: '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp', altText: 'Equipe de recrutamento realizando entrevista profissional' },
};
export const VACANCY_PORTAL_HERO = '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp';
export function resolveVacancyMedia(slug: string, cmsMedia?: VacancyMedia | null): VacancyMedia {
  // O cadastro da vaga vence sempre. Sem correspondência: não atribuir imagem de profissão errada.
  const key = slug in FALLBACKS ? slug : Object.keys(FALLBACKS).find(k => slug.includes(k));
  const fallback = key ? FALLBACKS[key] : {};
  return {
    cardImageUrl: cmsMedia?.cardImageUrl || fallback.cardImageUrl,
    heroImageUrl: cmsMedia?.heroImageUrl || fallback.heroImageUrl || fallback.cardImageUrl,
    altText: cmsMedia?.altText || fallback.altText || undefined,
    objectPosition: cmsMedia?.objectPosition || fallback.objectPosition || 'center 35%',
  };
}
