import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { SEO } from './SEO';

afterEach(() => {
  cleanup();
  document.head
    .querySelectorAll('link[rel="canonical"], meta[property="og:url"]')
    .forEach((node) => node.remove());
});

describe('SEO canonical vacancy metadata', () => {
  it('uses the canonical alias consistently in canonical, Open Graph, breadcrumbs, and JobPosting', async () => {
    render(
      <MemoryRouter
        initialEntries={['/vagas/auxiliar-de-laminacao-poa-2026-11']}
      >
        <SEO
          title="Auxiliar de Laminação"
          description="Oportunidade publicada em Poá."
          canonicalPath="/vagas/auxiliar-de-laminacao-poa/"
          breadcrumbs={[
            { label: 'Início', href: '/' },
            { label: 'Vagas', href: '/vagas/' },
            {
              label: 'Auxiliar de Laminação',
              href: '/vagas/auxiliar-de-laminacao-poa/',
            },
          ]}
          jobPosting={{
            title: 'Auxiliar de Laminação',
            description: 'Oportunidade publicada em Poá.',
            datePosted: '2026-11-01',
            city: 'Poá',
            state: 'SP',
            slug: 'auxiliar-de-laminacao-poa-2026-11',
          }}
        />
      </MemoryRouter>,
    );

    const canonicalUrl =
      'https://jsempregos.com.br/vagas/auxiliar-de-laminacao-poa/';
    await waitFor(() => {
      expect(document.querySelector('link[rel="canonical"]')).toHaveAttribute(
        'href',
        canonicalUrl,
      );
      expect(document.querySelector('meta[property="og:url"]')).toHaveAttribute(
        'content',
        canonicalUrl,
      );
    });

    const graph = JSON.parse(
      document.querySelector('script[data-seo-runtime="1"]')?.textContent ??
        '{}',
    )['@graph'] as Array<Record<string, unknown>>;
    expect(graph.find((node) => node['@type'] === 'JobPosting')?.url).toBe(
      canonicalUrl,
    );
    const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList');
    expect(
      (breadcrumb?.itemListElement as Array<{ item: string }>)[2]?.item,
    ).toBe(canonicalUrl);
  });
});

describe('SEO Service schema', () => {
  it('emits areaServed only when a real regional municipality is provided', () => {
    const { container } = render(
      <MemoryRouter
        initialEntries={['/servicos/recrutamento-e-selecao/poa-sp']}
      >
        <SEO
          title="Recrutamento em Poá"
          description="Serviço publicado em Poá."
          type="Service"
          service={{
            name: 'Recrutamento e Seleção em Poá',
            description: 'Serviço publicado em Poá.',
            areaServed: { '@type': 'City', name: 'Poá' },
          }}
        />
      </MemoryRouter>,
    );

    const jsonLd = container.querySelector(
      'script[type="application/ld+json"]',
    );
    const schema = JSON.parse(jsonLd?.textContent ?? '{}');
    const service = schema['@graph'].find(
      (node: { '@type'?: string }) => node['@type'] === 'Service',
    );

    expect(service.areaServed).toEqual({ '@type': 'City', name: 'Poá' });
  });

  it('omits areaServed when the service has no verified regional context', () => {
    const { container } = render(
      <MemoryRouter initialEntries={['/servicos/recrutamento-e-selecao']}>
        <SEO
          title="Recrutamento e Seleção"
          description="Serviço institucional."
          type="Service"
          service={{
            name: 'Recrutamento e Seleção',
            description: 'Serviço institucional.',
          }}
        />
      </MemoryRouter>,
    );

    const jsonLd = container.querySelector(
      'script[type="application/ld+json"]',
    );
    const schema = JSON.parse(jsonLd?.textContent ?? '{}');
    const service = schema['@graph'].find(
      (node: { '@type'?: string }) => node['@type'] === 'Service',
    );

    expect(service).not.toHaveProperty('areaServed');
  });
});
