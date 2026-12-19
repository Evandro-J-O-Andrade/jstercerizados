import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COMPANY } from '@/config';

vi.mock('@/components/sections/PalavraDoDia', () => ({
  PalavraDoDia: () => null,
}));

import { Footer } from './Footer';

describe('Footer', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
        takeRecords() {
          return [];
        }
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('direciona a localização para o endereço institucional completo no Google Maps', () => {
    render(
      <MemoryRouter>
        <Footer />
      </MemoryRouter>,
    );

    const mapLink = screen.getByRole('link', { name: /Ver localização/i });
    const mapUrl = new URL(mapLink.getAttribute('href') ?? '');

    expect(mapUrl.origin).toBe('https://www.google.com');
    expect(mapUrl.pathname).toBe('/maps/search/');
    expect(mapUrl.searchParams.get('api')).toBe('1');
    expect(mapUrl.searchParams.get('query')).toBe(
      `${COMPANY.address.street}, ${COMPANY.address.number} - ${COMPANY.address.neighborhood}, ${COMPANY.address.city} - ${COMPANY.address.state}, ${COMPANY.address.zip}, ${COMPANY.address.country}`,
    );
    expect(mapLink).toHaveAttribute('target', '_blank');
    expect(mapLink).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
