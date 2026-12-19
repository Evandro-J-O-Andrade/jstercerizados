import { describe, expect, it } from 'vitest';
import { editorialPath } from '../../../scripts/generate-seo-files.mjs';

describe('CMS editorial content_kind SEO routing', () => {
  it('routes ARTICLE to the existing blog path', () => {
    expect(editorialPath({ slug: 'guia-rh', content_kind: 'ARTICLE' })).toBe(
      '/blog/guia-rh',
    );
  });

  it('routes NEWS to the canonical news path', () => {
    expect(
      editorialPath({ slug: 'mercado-de-trabalho', content_kind: 'NEWS' }),
    ).toBe('/noticias/mercado-de-trabalho');
  });

  it('uses the legacy ARTICLE path when content_kind is unavailable', () => {
    expect(editorialPath({ slug: 'legado' })).toBe('/blog/legado');
  });
});
