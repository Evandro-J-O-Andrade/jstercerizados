import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { BLOG_ARTICLES } from '@/content/blog-posts';

/**
 * Paridade do catálogo editorial do blog.
 *
 * O site renderiza os artigos a partir de `src/content/blog-posts.ts` (React) e o
 * pipeline de SEO gera HTML/sitemap a partir de `src/content/blog-posts.json`
 * (prerender). Se os dois catálogos divergirem, o sitemap anuncia uma URL cujo
 * conteúdo público é outro (ou inexistente) — quebra de canonical/paridade
 * HTML-React. Este teste falha antes de o build publicar a divergência.
 */
describe('catálogo editorial do blog', () => {
  const jsonPath = resolve(process.cwd(), 'src/content/blog-posts.json');
  const catalog = JSON.parse(readFileSync(jsonPath, 'utf8')) as Array<{
    slug: string;
    title: string;
    excerpt?: string;
    date?: string;
    updatedDate?: string;
    blocks?: unknown[];
  }>;

  it('mantém os mesmos slugs, títulos e datas nos dois catálogos', () => {
    expect(Array.isArray(catalog)).toBe(true);
    expect(catalog.length).toBe(BLOG_ARTICLES.length);

    const bySlug = new Map(catalog.map((article) => [article.slug, article]));

    for (const article of BLOG_ARTICLES) {
      const fromJson = bySlug.get(article.slug);
      expect(fromJson, `artigo ausente no JSON: ${article.slug}`).toBeDefined();

      expect(fromJson?.title).toBe(article.title);
      expect(fromJson?.date).toBe(article.date);
      expect(fromJson?.updatedDate ?? article.date).toBe(
        article.updatedDate ?? article.date,
      );
      expect((fromJson?.blocks ?? []).length).toBeGreaterThan(0);
    }
  });

  it('não duplica slugs entre os catálogos', () => {
    const jsonSlugs = catalog.map((article) => article.slug);
    expect(new Set(jsonSlugs).size).toBe(jsonSlugs.length);
    expect(new Set(BLOG_ARTICLES.map((article) => article.slug)).size).toBe(
      BLOG_ARTICLES.length,
    );
  });
});