import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  BLOG_ARTICLES,
  blogArticlePlainText,
  estimateReadTime,
  formatIsoDate,
  getAdjacentBlogArticles,
  getBlogArticleBySlug,
  type BlogArticleBlock,
} from '@/content/blog-posts';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

describe('catálogo editorial do blog', () => {
  it('publica ao menos um artigo com dados completos', () => {
    expect(BLOG_ARTICLES.length).toBeGreaterThan(0);
    for (const article of BLOG_ARTICLES) {
      expect(article.slug).toMatch(SLUG_PATTERN);
      expect(article.title.trim().length).toBeGreaterThan(10);
      expect(article.excerpt.trim().length).toBeGreaterThan(30);
      expect(article.category.trim().length).toBeGreaterThan(0);
      expect(article.authorName.trim().length).toBeGreaterThan(0);
      expect(article.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(article.blocks.length).toBeGreaterThan(2);
    }
  });

  it('não duplica slugs', () => {
    const slugs = BLOG_ARTICLES.map((article) => article.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it('todo artigo tem conteúdo textual real (não apenas resumo)', () => {
    for (const article of BLOG_ARTICLES) {
      const text = blogArticlePlainText(article);
      expect(text.length).toBeGreaterThan(600);
      expect(estimateReadTime(text)).toMatch(/^\d+ min$/);
    }
  });

  it('valida a estrutura dos blocos editoriais', () => {
    for (const article of BLOG_ARTICLES) {
      for (const block of article.blocks as BlogArticleBlock[]) {
        if (block.type === 'list') {
          expect(Array.isArray(block.items)).toBe(true);
          expect((block.items || []).length).toBeGreaterThan(0);
        } else if (block.type === 'heading') {
          expect(String(block.text || '').trim().length).toBeGreaterThan(3);
        } else if (block.type === 'image') {
          // Imagem interna: precisa apontar para arte realmente existente em
          // public/ (o build falharia silenciosamente com 404 de imagem).
          expect(
            block.src.startsWith('/images/blog/') ||
              block.src.startsWith('/images/editorial-premium/'),
          ).toBe(true);
          expect(String(block.alt || '').trim().length).toBeGreaterThan(5);
        } else if (block.type === 'cta') {
          // CTA contextual: só pode apontar para rota interna existente; URL
          // externa aqui viraria link vazio para o visitante do guia.
          expect(block.href.startsWith('/')).toBe(true);
          expect(block.href.startsWith('//')).toBe(false);
          expect(String(block.label || '').trim().length).toBeGreaterThan(3);
        } else {
          expect(block.type).toBe('paragraph');
          expect(String(block.text || '').trim().length).toBeGreaterThan(30);
        }
      }
    }
  });

  it('busca artigo por slug e devolve null para slug inexistente', () => {
    const first = BLOG_ARTICLES[0];
    expect(getBlogArticleBySlug(first.slug)).toEqual(first);
    expect(getBlogArticleBySlug('artigo-que-nao-existe')).toBeNull();
    expect(getBlogArticleBySlug(undefined)).toBeNull();
  });

  it('calcula artigos adjacentes sem repetir o artigo atual', () => {
    const middle = BLOG_ARTICLES[1];
    const { previous, next } = getAdjacentBlogArticles(middle.slug);
    expect(previous).toBe(BLOG_ARTICLES[0]);
    expect(next).toBe(BLOG_ARTICLES[2]);
    expect(getAdjacentBlogArticles('artigo-que-nao-existe')).toEqual({
      previous: null,
      next: null,
    });
  });

  it('formata datas ISO sem deslocamento de fuso', () => {
    expect(formatIsoDate('2026-08-10')).toBe('10/08/2026');
    expect(formatIsoDate('2026-01-01')).toBe('01/01/2026');
    expect(formatIsoDate('2026-08-10T23:00:00Z')).toBe('10/08/2026');
    expect(formatIsoDate('')).toBe('');
  });
});

describe('fonte compartilhada com o pipeline de SEO', () => {
  it('mantém src/content/blog-posts.json em sincronia com o catálogo', () => {
    const jsonPath = resolve(process.cwd(), 'src/content/blog-posts.json');
    const raw = readFileSync(jsonPath, 'utf8').replace(/^\uFEFF/, '');
    const fromJson = JSON.parse(raw) as Array<{ slug: string; title: string }>;

    // O JSON alimenta o sitemap e só contém conteúdo publicado. Rascunhos
    // (`blog-posts-rascunhos.json`) são deliberadamente excluídos daqui.
    const publicados = BLOG_ARTICLES.filter(
      (article) => article.status !== 'rascunho',
    );

    expect(fromJson.map((item) => item.slug)).toEqual(
      publicados.map((article) => article.slug),
    );
    expect(fromJson.map((item) => item.title)).toEqual(
      publicados.map((article) => article.title),
    );
  });
});
