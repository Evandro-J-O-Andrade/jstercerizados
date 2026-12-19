import { describe, expect, it } from 'vitest';
import { BLOG_ARTICLES } from '@/content/blog-posts';
import { decodeCmsBlogArticle } from '@/content/cms-blog-content';
import {
  buildPublishedBlogPostInsert,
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
});
