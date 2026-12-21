import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BLOG_ARTICLES } from '@/content/blog-posts';
import { decodeCmsBlogArticle } from '@/content/cms-blog-content';
import {
  buildPublishedBlogPostInsert,
  parseEditorialDraftCatalog,
  slugifyBlogCategory,
} from './blog-cms-import';

describe('authenticated CMS catalog import contract', () => {
  it('preserves the complete source article while mapping the real CMS columns', () => {
    const article = BLOG_ARTICLES[0];
    const row = buildPublishedBlogPostInsert(article, 'tenant-1', 'category-1');

    expect(row).toMatchObject({
      tenant_id: 'tenant-1',
      category_id: 'category-1',
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt,
      cover_image_url: article.coverImage,
      seo_title: article.title,
      seo_description: article.excerpt,
      status: 'PUBLISHED',
      content_kind: 'ARTICLE',
      published_at: `${article.date}T12:00:00.000Z`,
    });
    expect(Object.hasOwn(row, 'author_person_id')).toBe(false);
    expect(decodeCmsBlogArticle(row.content, article.slug)).toEqual(article);
  });

  it('derives stable category slugs from the real editorial category labels', () => {
    expect(slugifyBlogCategory('Tendências')).toBe('tendencias');
    expect(slugifyBlogCategory('Carreira')).toBe('carreira');
  });

  it('validates the complete 15-article draft catalog without bundling it', () => {
    const source = JSON.parse(
      readFileSync(
        resolve(process.cwd(), 'src/content/blog-posts-rascunhos.json'),
        'utf8',
      ),
    );

    expect(parseEditorialDraftCatalog(source)).toHaveLength(15);
    expect(() => parseEditorialDraftCatalog(source.slice(0, 14))).toThrow(
      /15 artigos/i,
    );
  });
});
