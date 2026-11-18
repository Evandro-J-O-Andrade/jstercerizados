import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { BLOG_ARTICLES, BLOG_DRAFTS_PUBLIC_META } from '@/content/blog-posts';

/**
 * Paridade do catálogo editorial do blog.
 *
 * O site renderiza os artigos a partir de `src/content/blog-posts.ts` (React) e o
 * pipeline de SEO gera HTML/sitemap a partir de `src/content/blog-posts.json`
 * (prerender). Se os dois catálogos divergirem, o sitemap anuncia uma URL cujo
 * conteúdo público é outro (ou inexistente) — quebra de canonical/paridade
 * HTML-React. Este teste falha antes de o build publicar a divergência.
 *
 * Rascunhos: o conteúdo completo vive em `blog-posts-rascunhos.json` (fonte
 * editorial preservada) mas NÃO integra o catálogo público/SEO nem o bundle
 * cliente; expomos apenas metadados informativos (`BLOG_DRAFTS_PUBLIC_META`).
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

  const draftsPath = resolve(
    process.cwd(),
    'src/content/blog-posts-rascunhos.json',
  );
  const drafts = JSON.parse(readFileSync(draftsPath, 'utf8')) as Array<{
    slug: string;
    title: string;
    status?: string;
  }>;

  it('mantém os mesmos slugs, títulos e datas nos dois catálogos publicados', () => {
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

  it('mantém rascunhos fora do catálogo publicado/SEO e expõe apenas metadados públicos seguros', () => {
    const publicados = new Set(BLOG_ARTICLES.map((article) => article.slug));

    expect(drafts.length).toBeGreaterThan(0);
    for (const draft of drafts) {
      expect(draft.status).toBe('rascunho');
      expect(publicados.has(draft.slug)).toBe(false);
      expect(catalog.some((article) => article.slug === draft.slug)).toBe(
        false,
      );
    }

    expect(BLOG_DRAFTS_PUBLIC_META.length).toBe(drafts.length);
    for (const meta of BLOG_DRAFTS_PUBLIC_META) {
      expect(typeof meta.title).toBe('string');
      expect(meta.title.trim().length).toBeGreaterThan(0);
      expect(typeof meta.category).toBe('string');
      // Não deve expor slug/corpo/links de preview no metadado público.
      expect((meta as Record<string, unknown>).slug).toBeUndefined();
      expect((meta as Record<string, unknown>).blocks).toBeUndefined();
      expect((meta as Record<string, unknown>).excerpt).toBeUndefined();
    }
  });
});
