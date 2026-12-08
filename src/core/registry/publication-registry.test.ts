import { describe, expect, it } from 'vitest';
import {
  getIndexableCoverage,
  getIndexableProfessionalProfiles,
  getIndexableRegions,
} from './publication-registry';

describe('publication registry', () => {
  it('fails closed for regions that are not database-backed and published', () => {
    const result = getIndexableRegions([
      {
        id: 'db-region',
        slug: 'poa-sp',
        name: 'Poá',
        uf: 'SP',
        source: 'database',
        status: 'published',
        eligibleForIndexing: true,
      },
      {
        id: 'cms-region',
        slug: 'aruja-sp',
        name: 'Arujá',
        uf: 'SP',
        source: 'cms',
        status: 'published',
        eligibleForIndexing: true,
      },
    ]);

    expect(result.map((region) => region.id)).toEqual(['db-region']);
  });

  it('does not expose pending regional coverage', () => {
    const result = getIndexableCoverage([
      {
        id: 'coverage-pending',
        entityId: 'service-1',
        geographicEntityId: 'region-1',
        source: 'pending',
        status: 'published',
        eligibleForIndexing: true,
      },
    ]);

    expect(result).toEqual([]);
  });

  it('filters professional profiles using the same publication contract', () => {
    const result = getIndexableProfessionalProfiles([
      {
        id: 'profile-1',
        slug: 'auxiliar-de-limpeza',
        name: 'Auxiliar de limpeza',
        source: 'database',
        status: 'published',
        eligibleForIndexing: true,
      },
      {
        id: 'profile-2',
        slug: 'perfil-pendente',
        name: 'Perfil pendente',
        source: 'database',
        status: 'draft',
        eligibleForIndexing: true,
      },
    ]);

    expect(result.map((profile) => profile.id)).toEqual(['profile-1']);
  });
});
