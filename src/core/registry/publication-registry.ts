/**
 * Contratos locais para publicação orientada por dados.
 *
 * Este registry não cria dados nem substitui o Supabase. Ele apenas fornece
 * tipos e filtros fail-closed para que páginas públicas consumam entidades
 * publicadas e elegíveis para indexação.
 */

export type RegistrySource = 'database' | 'cms' | 'pending';
export type PublicationStatus = 'draft' | 'published' | 'archived';

export interface GeographicEntity {
  id: string;
  slug: string;
  name: string;
  uf: string;
  ibgeCode?: string;
  source: RegistrySource;
  status: PublicationStatus;
  eligibleForIndexing: boolean;
}

export interface RegionalCoverage {
  id: string;
  entityId: string;
  geographicEntityId: string;
  source: RegistrySource;
  status: PublicationStatus;
  eligibleForIndexing: boolean;
  description?: string;
}

export interface ProfessionalProfile {
  id: string;
  slug: string;
  name: string;
  category?: string;
  description?: string;
  source: RegistrySource;
  status: PublicationStatus;
  eligibleForIndexing: boolean;
  coverage?: RegionalCoverage[];
}

function isIndexable(record: {
  source: RegistrySource;
  status: PublicationStatus;
  eligibleForIndexing: boolean;
}): boolean {
  return (
    record.source === 'database' &&
    record.status === 'published' &&
    record.eligibleForIndexing
  );
}

/** Retorna somente municípios publicados e confirmados pelo banco. */
export function getIndexableRegions(
  regions: readonly GeographicEntity[],
): GeographicEntity[] {
  return regions.filter(isIndexable);
}

/** Retorna somente vínculos regionais publicados e confirmados pelo banco. */
export function getIndexableCoverage(
  coverage: readonly RegionalCoverage[],
): RegionalCoverage[] {
  return coverage.filter(isIndexable);
}

/** Retorna somente perfis profissionais publicados e confirmados pelo banco. */
export function getIndexableProfessionalProfiles(
  profiles: readonly ProfessionalProfile[],
): ProfessionalProfile[] {
  return profiles.filter(isIndexable);
}
