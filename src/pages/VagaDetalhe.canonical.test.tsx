import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/hooks/useJobs', () => ({
  usePublicJobBySlugAsVaga: () => ({
    job: null,
    isLoading: true,
    isNotFound: false,
    error: null,
    refetch: vi.fn(),
  }),
  usePublicJobsAsVagas: () => ({ jobs: [] }),
}));

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: vi.fn(() => null),
}));

import VagaDetalhe from './VagaDetalhe';

function LocationProbe() {
  const { pathname, search, hash } = useLocation();
  return (
    <output data-testid="current-location">
      {`${pathname}${search}${hash}`}
    </output>
  );
}

describe('VagaDetalhe canonical route', () => {
  it('redirects the legacy slug to the stable path while preserving query and candidature fragment', async () => {
    render(
      <MemoryRouter
        initialEntries={[
          '/vagas/auxiliar-de-laminacao-poa-2026-11?utm_source=sobre#candidatura',
        ]}
      >
        <Routes>
          <Route
            path="/vagas/:slug"
            element={
              <>
                <VagaDetalhe />
                <LocationProbe />
              </>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('current-location')).toHaveTextContent(
        '/vagas/auxiliar-de-laminacao-poa/?utm_source=sobre#candidatura',
      );
    });
  });
});
