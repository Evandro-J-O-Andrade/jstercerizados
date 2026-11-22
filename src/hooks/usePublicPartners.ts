import { useCallback, useEffect, useMemo, useState } from 'react';
import { companiesRepository } from '@/repositories/companies.repository';
import type { PartnerVisual } from '@/types/domain/partner-visual';
import { mapPublicCompanyByTypeToPartnerVisual } from '@/types/domain/partner-visual';

/**
 * Hook público da vitrine /parceiros.
 *
 * CONTRATO (P0/P1 — eliminação de mocks): DB-first puro por
 * `public_companies_by_type` (relationship_type = 'partner'). Não há mais
 * fallback para `PARTNERS_LOGOS`: quando não houver parceiros públicos
 * autorizados no banco, o hook retorna lista vazia com `source = 'none'` e a
 * página exibe estado institucional honesto.
 *
 * Uma empresa cadastrada no banco NÃO é automaticamente parceira da J&S: apenas
 * linhas da view com relationship_type = 'partner' e relationship_status ativo
 * entram na vitrine.
 */
export function usePublicPartnersAsPartnerVisuals() {
  const [items, setItems] = useState<PartnerVisual[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'db' | 'none'>('none');

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const rows =
        await companiesRepository.findPublicByRelationshipType('partner');
      const mapped = rows
        .filter((r) => r.relationship_type === 'partner')
        .map(mapPublicCompanyByTypeToPartnerVisual);

      setItems(mapped);
      setSource(mapped.length > 0 ? 'db' : 'none');
    } catch (err) {
      console.error('[usePublicPartners] Falha ao carregar parceiros', err);
      setItems([]);
      setSource('none');
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar parceiros',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return useMemo(
    () => ({
      partners: items,
      isLoading,
      error,
      source,
      refetch: load,
    }),
    [items, isLoading, error, source, load],
  );
}
