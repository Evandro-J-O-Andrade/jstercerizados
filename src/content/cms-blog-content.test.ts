import { describe, expect, it } from 'vitest';
import { BLOG_ARTICLES } from '@/content/blog-posts';
import {
  decodeCmsBlogArticle,
  encodeCmsBlogArticle,
  getPublishedCmsBlogArticle,
  getArticleGallery,
  selectPublishedBlogPosts,
} from '@/content/cms-blog-content';

describe('CMS blog article content contract', () => {
  it('round-trips every original editorial field and block without loss', () => {
    const article = BLOG_ARTICLES[0];
    const stored = encodeCmsBlogArticle(article);

    expect(decodeCmsBlogArticle(stored, article.slug)).toEqual(article);
    expect(JSON.parse(stored)).toMatchObject({
      format: 'jse-blog-article',
      version: 1,
      article,
    });
  });

  it('rejects content whose envelope slug does not match the CMS row', () => {
    const stored = encodeCmsBlogArticle(BLOG_ARTICLES[0]);

    expect(decodeCmsBlogArticle(stored, 'outro-slug')).toBeNull();
  });

  it('fails closed for legacy text, unknown versions, and unsafe links or images', () => {
    expect(decodeCmsBlogArticle('texto legado sem envelope')).toBeNull();
    expect(
      decodeCmsBlogArticle(
        JSON.stringify({
          format: 'jse-blog-article',
          version: 2,
          article: BLOG_ARTICLES[0],
        }),
        BLOG_ARTICLES[0].slug,
      ),
    ).toBeNull();

    const unsafe = structuredClone(BLOG_ARTICLES[0]);
    unsafe.blocks = [
      { type: 'cta', label: 'Abrir', href: 'javascript:alert(1)' },
    ];
    expect(
      decodeCmsBlogArticle(
        JSON.stringify({
          format: 'jse-blog-article',
          version: 1,
          article: unsafe,
        }),
        unsafe.slug,
      ),
    ).toBeNull();

    unsafe.blocks = [
      {
        type: 'image',
        src: 'data:text/html,<script>alert(1)</script>',
        alt: 'Imagem',
      },
    ];
    expect(
      decodeCmsBlogArticle(
        JSON.stringify({
          format: 'jse-blog-article',
          version: 1,
          article: unsafe,
        }),
        unsafe.slug,
      ),
    ).toBeNull();
  });

  it('treats published CMS rows as source of truth and falls back locally only when CMS is unavailable', () => {
    const local = [BLOG_ARTICLES[0]];
    const remote = [
      {
        slug: local[0].slug,
        title: 'CMS',
        status: 'PUBLISHED',
        content_kind: 'ARTICLE',
      },
      {
        slug: 'news-real',
        title: 'Notícia',
        status: 'PUBLISHED',
        content_kind: 'NEWS',
      },
      {
        slug: 'draft-only',
        title: 'Rascunho',
        status: 'DRAFT',
        content_kind: 'ARTICLE',
      },
    ];

    expect(selectPublishedBlogPosts(local, remote, true)).toEqual(
      remote.slice(0, 2),
    );
    expect(selectPublishedBlogPosts(local, [], true)).toEqual([]);
    expect(selectPublishedBlogPosts(local, [], false)).toEqual(local);
  });

  it('deduplicates repeated published CMS slugs, keeping the first ordered record', () => {
    const first = {
      slug: 'artigo',
      title: 'Primeiro',
      status: 'PUBLISHED',
      content_kind: 'ARTICLE',
    };
    const duplicate = { ...first, title: 'Duplicata' };

    expect(selectPublishedBlogPosts([], [first, duplicate], true)).toEqual([
      first,
    ]);
  });
});

describe('Editorial publication and media parity', () => {
  it('uses the published CMS row even when the original envelope was a draft', () => {
    const original = { ...BLOG_ARTICLES[0], status: 'rascunho' as const };
    const content = encodeCmsBlogArticle(original);
    const post = { slug: original.slug, content, content_kind: 'ARTICLE' };
    expect(getPublishedCmsBlogArticle({ ...post, status: 'DRAFT' })).toBeNull();
    expect(
      getPublishedCmsBlogArticle({
        ...post,
        status: 'PUBLISHED',
        content_kind: 'NEWS',
      }),
    ).toBeNull();
    expect(
      getPublishedCmsBlogArticle({ ...post, status: 'PUBLISHED' })?.status,
    ).toBe('publicado');
    expect(decodeCmsBlogArticle(content, original.slug)?.status).toBe(
      'rascunho',
    );
  });

  it('uses the same distinct gallery and descriptive metadata in HTML and React', () => {
    const article = BLOG_ARTICLES[0];
    const inline = article.blocks.find((block) => block.type === 'image');
    const gallery = getArticleGallery(article);
    expect(gallery.length).toBeGreaterThan(0);
    expect(gallery.every((item) => item.alt.trim().length > 0)).toBe(true);
    expect(gallery.map((item) => item.src)).not.toContain(article.cardImage);
    if (inline?.type === 'image')
      expect(gallery.map((item) => item.src)).not.toContain(inline.src);
    expect(new Set(gallery.map((item) => item.src)).size).toBe(gallery.length);
  });
});
