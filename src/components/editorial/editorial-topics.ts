import { BLOG_ARTICLES } from '@/content/blog-posts';
import type { JSETopic, JSETopicIcon } from './JSEEditorialPortal';

export type EditorialTopicId =
  | 'curriculo'
  | 'entrevista'
  | 'primeiro-emprego'
  | 'processo-seletivo'
  | 'linkedin'
  | 'cursos'
  | 'rh'
  | 'empresas'
  | 'tendencias'
  | 'facilities'
  | 'vagas'
  | 'legislacao';

export interface EditorialTopicResolution {
  kind: 'article' | 'route' | 'filter';
  /** href para navegação (article/route) ou filtro por categoria no portal */
  href: string;
  /** categoria quando kind === 'filter' (estado honesto se sem publicados) */
  category?: string;
  /** slug do artigo publicado quando kind === 'article' */
  slug?: string;
}

interface EditorialTopicDef {
  id: EditorialTopicId;
  title: string;
  description: string;
  icon: JSETopicIcon;
  /**
   * Destino semântico explícito (nunca fallback genérico não relacionado):
   * - article: slug de artigo publicado diretamente relacionado
   * - route: página de domínio real
   * - filter: categoria real/honesta (pode resultar em estado vazio "Em preparação")
   */
  intent:
    | { kind: 'article'; slug: string }
    | { kind: 'route'; href: string }
    | { kind: 'filter'; category: string };
  mediaSrc: string;
  mediaAlt: string;
}

const published = BLOG_ARTICLES.filter((a) => a.status !== 'rascunho');
const bySlug = new Map(published.map((a) => [a.slug, a]));

const TOPIC_DEFS: EditorialTopicDef[] = [
  {
    id: 'curriculo',
    title: 'Currículo Profissional',
    description: 'Como montar, atualizar e destacar seu perfil.',
    icon: 'career',
    intent: {
      kind: 'article',
      slug: 'como-fazer-um-curriculo-que-se-destaque',
    },
    mediaSrc:
      '/images/editorial-premium/blog/como-fazer-um-curriculo-que-se-destaque/card.webp',
    mediaAlt: 'Profissional revisando currículo em uma mesa de trabalho',
  },
  {
    id: 'entrevista',
    title: 'Entrevista de Emprego',
    description: 'Preparação, postura e respostas com clareza.',
    icon: 'interview',
    intent: { kind: 'article', slug: 'como-se-preparar-para-entrevista' },
    mediaSrc:
      '/images/editorial-premium/blog/como-se-preparar-para-entrevista/card.webp',
    mediaAlt:
      'Candidata e recrutadora conversando em um ambiente de entrevista',
  },
  {
    id: 'primeiro-emprego',
    title: 'Primeiro Emprego',
    description: 'Primeiros passos para entrar no mercado.',
    icon: 'first-job',
    // Sem artigo publicado específico: estado honesto (não usar currículo como fallback).
    intent: { kind: 'filter', category: 'Primeiro Emprego' },
    mediaSrc:
      '/images/editorial-premium/blog/como-conseguir-o-primeiro-emprego/card.webp',
    mediaAlt: 'Pessoa iniciando sua trajetória profissional',
  },
  {
    id: 'processo-seletivo',
    title: 'Processo Seletivo',
    description: 'Etapas, critérios e como se preparar.',
    icon: 'selection',
    intent: { kind: 'article', slug: 'recrutamento-e-selecao-como-funciona' },
    mediaSrc:
      '/images/editorial-premium/blog/recrutamento-e-selecao-como-funciona/card.webp',
    mediaAlt: 'Equipe de recrutamento conversando com um candidato',
  },
  {
    id: 'linkedin',
    title: 'LinkedIn e Oportunidades',
    description: 'Presença digital e networking profissional.',
    icon: 'linkedin',
    // Sem artigo publicado específico: estado honesto (não usar currículo como fallback).
    intent: { kind: 'filter', category: 'LinkedIn' },
    mediaSrc:
      '/images/editorial-premium/blog/como-usar-o-linkedin-para-encontrar-vagas/card.webp',
    mediaAlt: 'Profissional usando uma rede de oportunidades no computador',
  },
  {
    id: 'cursos',
    title: 'Cursos e Qualificação',
    description: 'Capacitação para evoluir na carreira.',
    icon: 'courses',
    intent: { kind: 'route', href: '/cursos' },
    mediaSrc:
      '/images/editorial-premium/blog/cursos-e-qualificacao-para-crescer-na-carreira/card.webp',
    mediaAlt: 'Pessoa estudando para desenvolver a carreira',
  },
  {
    id: 'rh',
    title: 'RH e Gestão de Pessoas',
    description: 'Rotinas, contratação e desenvolvimento.',
    icon: 'rh',
    intent: { kind: 'filter', category: 'RH' },
    mediaSrc:
      '/images/editorial-premium/blog/rh-e-departamento-pessoal/card.webp',
    mediaAlt: 'Profissionais de RH analisando uma rotina de trabalho',
  },
  {
    id: 'empresas',
    title: 'Empresas e Negócios',
    description: 'Contratação, facilities e operação.',
    icon: 'companies',
    intent: { kind: 'filter', category: 'Empresas' },
    mediaSrc: '/images/editorial-premium/blog/empresas-e-facilities/card.webp',
    mediaAlt: 'Equipe organizando uma operação empresarial',
  },
  {
    id: 'tendencias',
    title: 'Tendências do Mercado',
    description: 'Mudanças e cenários do trabalho.',
    icon: 'trends',
    intent: { kind: 'article', slug: 'tendencias-de-rh-2026' },
    mediaSrc: '/images/editorial-premium/blog/tendencias-de-rh-2026/card.webp',
    mediaAlt: 'Profissional analisando tendências do mercado de trabalho',
  },
  {
    id: 'facilities',
    title: 'Facilities e Terceirização',
    description: 'Serviços, rotinas e gestão de apoio.',
    icon: 'facilities',
    intent: { kind: 'route', href: '/servicos/facilities' },
    mediaSrc:
      '/images/editorial-premium/blog/facilities-gestao-integrada-e-qualidade/card.webp',
    mediaAlt: 'Equipe planejando uma operação de facilities',
  },
  {
    id: 'vagas',
    title: 'Vagas e Oportunidades',
    description: 'Busca e candidatura com orientação.',
    icon: 'jobs',
    intent: { kind: 'route', href: '/vagas/' },
    mediaSrc:
      '/images/editorial-premium/blog/como-encontrar-vagas-com-seguranca/card.webp',
    mediaAlt: 'Pessoa pesquisando oportunidades profissionais',
  },
  {
    id: 'legislacao',
    title: 'Legislação Trabalhista',
    description: 'Informações e boas práticas para o trabalho.',
    icon: 'law',
    // Sem publicado: estado honesto "Em preparação" via filtro sem resultados.
    intent: { kind: 'filter', category: 'Legislação' },
    mediaSrc:
      '/images/editorial-premium/blog/direitos-trabalhistas-orientacoes-gerais/card.webp',
    mediaAlt: 'Profissional consultando orientações trabalhistas',
  },
];

export function resolveEditorialTopic(
  id: EditorialTopicId,
): EditorialTopicResolution {
  const def = TOPIC_DEFS.find((d) => d.id === id);
  if (!def) return { kind: 'route', href: '/blog' };

  if (def.intent.kind === 'route') {
    return { kind: 'route', href: def.intent.href };
  }

  if (def.intent.kind === 'article') {
    const article = bySlug.get(def.intent.slug);
    if (article) {
      return {
        kind: 'article',
        href: `/blog/${article.slug}`,
        slug: article.slug,
        category: article.category,
      };
    }
    // Artigo não publicado: fallback honesto por filtro (estado vazio), sem promover draft nem usar assunto não relacionado
    return { kind: 'filter', href: `/blog?categoria=Blog`, category: 'Blog' };
  }

  // filter explícito: categoria honesta (pode não ter publicados)
  return {
    kind: 'filter',
    href: `/blog?categoria=${encodeURIComponent(def.intent.category)}`,
    category: def.intent.category,
  };
}

export const BLOG_EDITORIAL_TOPICS: JSETopic[] = TOPIC_DEFS.map((def) => {
  const resolved = resolveEditorialTopic(def.id);
  const topic: JSETopic = {
    id: def.id,
    title: def.title,
    description: def.description,
    icon: def.icon,
    media: { src: def.mediaSrc, alt: def.mediaAlt },
  };
  if (resolved.kind === 'article' || resolved.kind === 'route') {
    topic.href = resolved.href;
  } else {
    topic.category = resolved.category || '';
  }
  return topic;
});

export const CANONICAL_BLOG_TOPIC_IDS: EditorialTopicId[] = TOPIC_DEFS.map(
  (d) => d.id,
);

export function getEditorialTopicDef(id: EditorialTopicId) {
  return TOPIC_DEFS.find((d) => d.id === id);
}
