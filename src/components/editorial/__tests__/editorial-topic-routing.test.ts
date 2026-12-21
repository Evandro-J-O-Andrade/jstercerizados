import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BLOG_EDITORIAL_TOPICS,
  CANONICAL_BLOG_TOPIC_IDS,
  resolveEditorialTopic,
} from '@/components/editorial/editorial-topics';
import { BLOG_ARTICLES } from '@/content/blog-posts';

const KNOWN_INTERNAL_PREFIXES = [
  '/blog',
  '/vagas',
  '/cursos',
  '/servicos',
  '/empresas',
  '/contato',
  '/sobre',
  '/noticias',
];

function isValidInternalHref(href: string) {
  if (!href.startsWith('/')) return false;
  if (href === '#') return false;
  return KNOWN_INTERNAL_PREFIXES.some(
    (p) => href === p || href.startsWith(`${p}/`) || href.startsWith(`${p}?`),
  );
}

const draftsPath = resolve(
  process.cwd(),
  'src/content/blog-posts-rascunhos.json',
);
const DRAFT_SLUGS = new Set(
  (JSON.parse(readFileSync(draftsPath, 'utf8')) as Array<{ slug: string }>).map(
    (d) => d.slug,
  ),
);

describe('editorial topic routing (12 cards)', () => {
  it('define exatamente os 12 assuntos canônicos', () => {
    expect(CANONICAL_BLOG_TOPIC_IDS).toHaveLength(12);
    expect(BLOG_EDITORIAL_TOPICS).toHaveLength(12);
  });

  it('cada card resolve para ação válida (href interno ou filtro por categoria)', () => {
    for (const topic of BLOG_EDITORIAL_TOPICS) {
      const hasHref =
        typeof topic.href === 'string' && isValidInternalHref(topic.href);
      const hasCategory =
        typeof topic.category === 'string' && topic.category.length > 0;
      expect(hasHref || hasCategory, `${topic.id} sem ação válida`).toBe(true);
      if (topic.href) {
        expect(topic.href).not.toBe('#');
        expect(
          isValidInternalHref(topic.href),
          `${topic.id} href inválido: ${topic.href}`,
        ).toBe(true);
      }
    }
  });

  it('não aponta para conteúdo DRAFT como publicado', () => {
    const publishedSlugs = new Set(BLOG_ARTICLES.map((a) => a.slug));
    for (const id of CANONICAL_BLOG_TOPIC_IDS) {
      const resolved = resolveEditorialTopic(id);
      if (resolved.kind === 'article' && resolved.slug) {
        expect(
          DRAFT_SLUGS.has(resolved.slug),
          `${id} apontou para draft ${resolved.slug}`,
        ).toBe(false);
        expect(
          publishedSlugs.has(resolved.slug),
          `${id} slug não publicado: ${resolved.slug}`,
        ).toBe(true);
      }
    }
  });

  it('não usa artigo de currículo como fallback genérico para assuntos diferentes', () => {
    const curriculoSlug = 'como-fazer-um-curriculo-que-se-destaque';
    expect(resolveEditorialTopic('primeiro-emprego').slug).not.toBe(
      curriculoSlug,
    );
    expect(resolveEditorialTopic('primeiro-emprego').href).not.toContain(
      curriculoSlug,
    );
    expect(resolveEditorialTopic('linkedin').slug).not.toBe(curriculoSlug);
    expect(resolveEditorialTopic('linkedin').href).not.toContain(curriculoSlug);
  });

  it('resolve destinos semanticamente corretos conhecidos', () => {
    expect(resolveEditorialTopic('curriculo')).toMatchObject({
      kind: 'article',
      slug: 'como-fazer-um-curriculo-que-se-destaque',
    });
    expect(resolveEditorialTopic('entrevista')).toMatchObject({
      kind: 'article',
      slug: 'como-se-preparar-para-entrevista',
    });
    expect(resolveEditorialTopic('processo-seletivo')).toMatchObject({
      kind: 'article',
      slug: 'recrutamento-e-selecao-como-funciona',
    });
    expect(resolveEditorialTopic('tendencias')).toMatchObject({
      kind: 'article',
      slug: 'tendencias-de-rh-2026',
    });
    expect(resolveEditorialTopic('cursos')).toMatchObject({
      kind: 'route',
      href: '/cursos',
    });
    expect(resolveEditorialTopic('vagas')).toMatchObject({
      kind: 'route',
      href: '/vagas/',
    });
    expect(resolveEditorialTopic('facilities')).toMatchObject({
      kind: 'route',
      href: '/servicos/facilities',
    });
  });

  it('usa filtro com estado honesto quando não há conteúdo publicado específico', () => {
    expect(resolveEditorialTopic('primeiro-emprego')).toMatchObject({
      kind: 'filter',
      category: 'Primeiro Emprego',
    });
    expect(resolveEditorialTopic('linkedin')).toMatchObject({
      kind: 'filter',
      category: 'LinkedIn',
    });
    expect(resolveEditorialTopic('legislacao')).toMatchObject({
      kind: 'filter',
      category: 'Legislação',
    });
  });

  it('usa imagens limpas sem texto impresso para os temas', () => {
    for (const topic of BLOG_EDITORIAL_TOPICS) {
      const src = topic.media?.src || '';
      expect(src.length, `${topic.id} sem imagem`).toBeGreaterThan(0);
      expect(src).not.toMatch(
        /referencia-montagem-original|moodboard|referencias-visuais-recortadas\/card-blog-/i,
      );
      expect(src).toMatch(
        /^\/images\/editorial-premium\/blog\/.+\/card\.webp$/,
      );
    }
  });
});
