import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { SEO } from './SEO';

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
