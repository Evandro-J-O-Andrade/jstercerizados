import { useCallback, useEffect, useMemo, useState } from 'react';
import { servicesRepository } from '@/repositories/services.repository';
import {
  RegionalViewUnavailableError,
  serviceAreasRepository,
} from '@/repositories/service-areas.repository';
import type {
  PublicRegionalCoverage,
  PublicRegionalMunicipality,
} from '@/repositories/service-areas.repository';
import { mapPublicServiceV1ToService } from '@/types/domain/service-mapper';
import type { Service } from '@/types/common';

export type RegionalQueryStatus = 'loading' | 'ready' | 'unavailable' | 'error';

/**
 * The municipal catalog is independent from service associations. Coverage
 * comes only from the public tenant-scoped view, which joins published areas
 * to published services.
 */
export function usePublicServiceAreas() {
  const [municipalities, setMunicipalities] = useState<
    PublicRegionalMunicipality[]
  >([]);
  const [areas, setAreas] = useState<PublicRegionalCoverage[]>([]);
  const [catalogStatus, setCatalogStatus] =
    useState<RegionalQueryStatus>('loading');
  const [coverageStatus, setCoverageStatus] =
    useState<RegionalQueryStatus>('loading');
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [coverageError, setCoverageError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setCatalogStatus('loading');
    setCoverageStatus('loading');
    setCatalogError(null);
    setCoverageError(null);

    const [catalogResult, coverageResult] = await Promise.allSettled([
      serviceAreasRepository.findPublicMunicipalities(),
      serviceAreasRepository.findPublicCoverage(),
    ]);

    if (catalogResult.status === 'fulfilled') {
      setMunicipalities(catalogResult.value);
      setCatalogStatus('ready');
    } else {
      setMunicipalities([]);
      setCatalogStatus(
        catalogResult.reason instanceof RegionalViewUnavailableError
          ? 'unavailable'
          : 'error',
      );
      setCatalogError(
        errorMessage(
          catalogResult.reason,
          'Não foi possível carregar o catálogo regional.',
        ),
      );
      if (!(catalogResult.reason instanceof RegionalViewUnavailableError)) {
        console.error(
          '[usePublicServiceAreas] Falha ao carregar o catálogo regional',
          catalogResult.reason,
        );
      }
    }

    if (coverageResult.status === 'fulfilled') {
      setAreas(coverageResult.value);
      setCoverageStatus('ready');
    } else {
      setAreas([]);
      setCoverageStatus(
        coverageResult.reason instanceof RegionalViewUnavailableError
          ? 'unavailable'
          : 'error',
      );
      setCoverageError(
        errorMessage(
          coverageResult.reason,
          'Não foi possível carregar a cobertura publicada.',
        ),
      );
      if (!(coverageResult.reason instanceof RegionalViewUnavailableError)) {
        console.error(
          '[usePublicServiceAreas] Falha ao carregar a cobertura publicada',
          coverageResult.reason,
        );
      }
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const isLoading = catalogStatus === 'loading' || coverageStatus === 'loading';

  return useMemo(
    () => ({
      municipalities,
      areas,
      isLoading,
      catalogStatus,
      coverageStatus,
      catalogError,
      coverageError,
      isEmpty: !isLoading && coverageStatus === 'ready' && areas.length === 0,
      refetch: load,
    }),
    [
      municipalities,
      areas,
      isLoading,
      catalogStatus,
      coverageStatus,
      catalogError,
      coverageError,
      load,
    ],
  );
}

function errorMessage(cause: unknown, fallback: string): string {
  return cause instanceof Error ? cause.message : fallback;
}

/**
 * Hook público usado por /servicos.
 * Consulta exclusivamente o catálogo real em `public_services_v1`.
 * Não utiliza dados fictícios em caso de erro ou ausência de registros.
 */
export function usePublicServices() {
  const [services, setServices] = useState<Service[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const rows = await servicesRepository.findPublicServices();
      const mapped = rows
        .map(mapPublicServiceV1ToService)
        .filter((s): s is Service => s !== null);

      setServices(mapped);
    } catch (err) {
      console.error('[usePublicServices] Falha ao carregar serviços', err);
      setServices([]);
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar serviços',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return useMemo(
    () => ({
      services,
      isLoading,
      error,
      isEmpty: !isLoading && !error && services.length === 0,
      refetch: load,
    }),
    [services, isLoading, error, load],
  );
}

/**
 * Hook público usado por /servicos/:slug.
 * Consulta exclusivamente o catálogo real em `public_services_v1`.
 * Slug inexistente resulta em não encontrado; falha de consulta resulta em erro real.
 */
export function usePublicServiceBySlug(slug?: string) {
  const [service, setService] = useState<Service | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!slug) {
      setService(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      const row = await servicesRepository.findPublicServiceBySlug(slug);
      const mapped = row ? mapPublicServiceV1ToService(row) : null;
      setService(mapped);
    } catch (err) {
      console.error('[usePublicServiceBySlug] Falha ao carregar serviço', err);
      setService(null);
      setError(err instanceof Error ? err.message : 'Erro ao carregar serviço');
    } finally {
      setIsLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  return useMemo(
    () => ({
      service,
      isLoading,
      isNotFound: !isLoading && !error && service === null,
      error,
      refetch: load,
    }),
    [service, isLoading, error, load],
  );
}
