import { describe, expect, it } from 'vitest';
import {
  buildCanonicalUrl,
  normalizeInternalHtmlHref,
  normalizeHtmlPath,
  normalizeSitemapUrl,
} from './canonical-url';

describe('canonical URL policy', () => {
  it('uses a trailing slash only for HTML routes', () => {
    expect(normalizeHtmlPath('/')).toBe('/');
    expect(normalizeHtmlPath('/blog/artigo')).toBe('/blog/artigo/');
    expect(normalizeHtmlPath('/blog/artigo///')).toBe('/blog/artigo/');
    expect(normalizeHtmlPath('/vagas/auxiliar?origem=sobre#candidatura')).toBe(
      '/vagas/auxiliar/?origem=sobre#candidatura',
    );
  });

  it('builds the preferred host and route', () => {
    expect(buildCanonicalUrl('/servicos/limpeza')).toBe(
      'https://jsempregos.com.br/servicos/limpeza/',
    );
  });

  it('shares the HTML slash policy with the sitemap while preserving file URLs', () => {
    expect(normalizeSitemapUrl('https://jsempregos.com.br/blog/artigo')).toBe(
      'https://jsempregos.com.br/blog/artigo/',
    );
    expect(
      normalizeSitemapUrl('https://jsempregos.com.br/sitemap-index.xml'),
    ).toBe('https://jsempregos.com.br/sitemap-index.xml');
    expect(normalizeSitemapUrl('https://jsempregos.com.br/robots.txt')).toBe(
      'https://jsempregos.com.br/robots.txt',
    );
    expect(normalizeSitemapUrl('https://jsempregos.com.br/')).toBe(
      'https://jsempregos.com.br/',
    );
  });

  it('rejects non-HTTPS sitemap locations instead of silently canonizing them', () => {
    expect(() =>
      normalizeSitemapUrl('http://jsempregos.com.br/blog/artigo'),
    ).toThrow('URL não-HTTPS');
  });

  it('canonicalizes only known public HTML links, not APIs, assets, or external URLs', () => {
    const publishedRoutes = ['/blog/artigo', '/vagas', '/'];
    expect(
      normalizeInternalHtmlHref('/blog/artigo?ref=home', publishedRoutes),
    ).toBe('/blog/artigo/?ref=home');
    expect(
      normalizeInternalHtmlHref('/api/seo-generate', publishedRoutes),
    ).toBe('/api/seo-generate');
    expect(normalizeInternalHtmlHref('/manifest.json', publishedRoutes)).toBe(
      '/manifest.json',
    );
    expect(
      normalizeInternalHtmlHref(
        'https://example.com/blog/artigo',
        publishedRoutes,
      ),
    ).toBe('https://example.com/blog/artigo');
  });
});
