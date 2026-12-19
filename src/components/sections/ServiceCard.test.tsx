import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import type { Service } from '@/types/common';
import { ServiceCard } from './ServiceCard';

const service: Service = {
  id: 'service-facilities',
  slug: 'facilities',
  title: 'Facilities',
  description: 'Serviços de facilities publicados.',
  shortDescription: 'Apoio e gestão operacional.',
  benefits: [],
  image: '/images/servicos/facilities/facilities-real.webp',
  icon: 'building',
  category: 'facilities',
};

describe('ServiceCard', () => {
  it('keeps the canonical service destination by default', () => {
    render(
      <MemoryRouter>
        <ServiceCard service={service} index={0} animateOnView={false} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link').getAttribute('href')).toBe(
      '/servicos/facilities/',
    );
    expect(screen.getByText('Saiba mais')).toBeInTheDocument();
  });

  it('supports a regional destination and action without hiding the card', () => {
    render(
      <MemoryRouter>
        <ServiceCard
          service={service}
          index={0}
          href="/servicos/facilities/poa-sp/"
          actionLabel="Conhecer atendimento"
          linkLabel="Conhecer atendimento de Facilities em Poá"
          animateOnView={false}
        />
      </MemoryRouter>,
    );

    const card = screen.getByRole('link', {
      name: 'Conhecer atendimento de Facilities em Poá',
    });
    expect(card).toHaveAttribute('href', '/servicos/facilities/poa-sp/');
    expect(card).toBeVisible();
    expect(screen.getByText('Conhecer atendimento')).toBeInTheDocument();
  });
});
