import { useCallback, useEffect, useMemo, useState } from 'react';
import { servicesRepository } from '@/repositories/services.repository';
import { mapPublicServiceV1ToService } from '@/types/domain/service-mapper';
import type { Service } from '@/types/common';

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
