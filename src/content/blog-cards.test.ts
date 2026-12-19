import { describe, expect, it } from 'vitest';
import { BLOG_ARTICLES } from '@/content/blog-posts';
import { encodeCmsBlogArticle } from '@/content/cms-blog-content';
import { buildBlogCards } from '@/content/blog-cards';

describe('buildBlogCards', () => {
  it('uses the CMS record once per slug and preserves the original card metadata', () => {
    const local = BLOG_ARTICLES[0];
    const cmsArticle = {
      ...local,
      title: 'Título CMS atualizado',
      category: 'CMS categoria',
      cardImage: '/images/blog/curriculo/cms-card.webp',
      imageAlt: 'ALT CMS preservado',
      date: '2026-12-18',
      readTime: '6 min',
    };

    const cards = buildBlogCards(
      [local],
      [
        {
          slug: local.slug,
          title: cmsArticle.title,
          excerpt: cmsArticle.excerpt,
          content: encodeCmsBlogArticle(cmsArticle),
          content_kind: 'ARTICLE',
        },
      ],
      true,
    );

    expect(cards).toEqual([
      {
        slug: local.slug,
        title: 'Título CMS atualizado',
        excerpt: local.excerpt,
        category: 'CMS categoria',
        date: '2026-12-18',
        readTime: '6 min',
        image: '/images/blog/curriculo/cms-card.webp',
        imageAlt: 'ALT CMS preservado',
      },
    ]);
  });

  it('does not republish local articles when a successful CMS read has no published rows', () => {
    expect(buildBlogCards(BLOG_ARTICLES, [], true)).toEqual([]);
  });

  it('uses real local articles only when the CMS source is unavailable', () => {
    const cards = buildBlogCards(BLOG_ARTICLES, [], false);

    expect(cards).toHaveLength(BLOG_ARTICLES.length);
    expect(cards[0]).toMatchObject({
      slug: BLOG_ARTICLES[0].slug,
      title: BLOG_ARTICLES[0].title,
      imageAlt: BLOG_ARTICLES[0].imageAlt,
    });
  });
});
