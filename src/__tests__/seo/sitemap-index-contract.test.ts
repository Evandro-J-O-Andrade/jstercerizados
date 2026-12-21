import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Contrato do sitemap raiz (decisão aprovada em 15/11/2026).
 *
 * `sitemap.xml` é o SITEMAPINDEX canônico: aponta para os sitemaps
 * especializados em vez de repetir todas as URLs num único urlset. Evita
 * duplicação entre raiz e filhos e mantém a arquitetura upstream.
 *
 * `sitemap-index.xml` é apenas alias de compatibilidade e deve ser
 * byte-idêntico ao `sitemap.xml` — se divergirem, existe um segundo escritor
 * (regressão do conflito já corrigido entre `generate-seo-files.mjs` e
 * `prerender-public-seo.mjs`).
 */
describe('contrato do sitemap raiz', () => {
  const read = (name: string) =>
    readFileSync(resolve(process.cwd(), 'public', name), 'utf8');

  const index = read('sitemap.xml');
  const alias = read('sitemap-index.xml');

  it('sitemap.xml é um sitemapindex, não um urlset', () => {
    expect(index).toContain('<sitemapindex');
    expect(index).not.toContain('<urlset');
    // Um índice não carrega URLs de página: só `<sitemap><loc>`.
    expect(index).not.toContain('<url>');
  });

  it('referencia os sitemaps especializados existentes', () => {
    const children = [...index.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => m[1],
    );
    expect(children.length).toBeGreaterThanOrEqual(4);

    const nomes = children.map((loc) => loc.split('/').pop() ?? '');
    for (const esperado of [
      'sitemap-pages.xml',
      'sitemap-vagas.xml',
      'sitemap-servicos.xml',
    ]) {
      expect(nomes, `índice deve referenciar ${esperado}`).toContain(esperado);
      expect(
        existsSync(resolve(process.cwd(), 'public', esperado)),
        `filho referenciado ausente: ${esperado}`,
      ).toBe(true);
    }
  });

  it('sitemap-index.xml é idêntico ao sitemap.xml (fonte única)', () => {
    expect(alias).toBe(index);
  });

  it('robots.txt aponta para o sitemap canônico', () => {
    const robots = read('robots.txt');
    expect(robots).toContain('Sitemap: https://jsempregos.com.br/sitemap.xml');
    expect(robots).toContain(
      'Content-Signal: search=yes, ai-input=yes, ai-train=no',
    );
  });
});
