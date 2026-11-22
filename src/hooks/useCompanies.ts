import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  companiesRepository,
  type RelationshipType,
  type PublicCompanyByType,
} from '@/repositories/companies.repository';
import type { Company } from '@/types/domain/company';
import { useAsync } from '@/hooks/useAsync';

/**
 * Hooks públicos de empresas/relacionamentos.
 *
 * CONTRATO (P0/P1 — eliminação de mocks das páginas públicas):
 * DB-first puro. Não há mais fallback para `CLIENTS_LIST`/`PARTNERS_LOGOS`:
 * quando o banco não retornar registros (vazio, erro ou Supabase ausente),
 * o hook expõe estado explícito (`source = 'none'`, lista vazia) e a página
 * renderiza um estado institucional honesto — nunca dados simulados.
 *
 * Uma empresa CADASTRADA no banco não é automaticamente cliente/parceiro/
 * fornecedor público: apenas linhas vindas de `public_companies_by_type`
 * (com relationship_type autorizado e relationship_status ativo) entram na
 * vitrine. Isso preserva o multi-tenant e a RLS da view.
 */

export function useCompaniesPublic() {
  const [items, setItems] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'db' | 'none'>('none');

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await companiesRepository.findAllPublic();

      setItems(data);
      setSource(data.length > 0 ? 'db' : 'none');
    } catch (err) {
      setItems([]);
      setSource('none');
      setError(
        err instanceof Error ? err.message : 'Erro ao carregar empresas',
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return {
    companies: items,
    isLoading,
    error,
    source,
    refetch: load,
  };
}

export function useCompanyPublic(slug: string | undefined) {
  const fetcher = useCallback(async (currentSlug: string) => {
    // DB-only: sem fallback mock. Slug inexistente retorna null e a página
    // exibe estado 404 honesto, nunca um registro fictício.
    return companiesRepository.findBySlug(currentSlug);
  }, []);

  const asyncState = useAsync<Company | null>(
    async (currentSlug: unknown) => {
      if (typeof currentSlug !== 'string' || !currentSlug) return null;
      return fetcher(currentSlug);
    },
    { timeoutMs: 8000, warningMs: 2500, retries: 0 },
  );

  useEffect(() => {
    if (slug) {
      void asyncState.run(slug);
    } else {
      asyncState.reset();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  return useMemo(
    () => ({
      company: asyncState.data,
      isLoading: asyncState.isLoading,
      isTimeout: asyncState.isTimeout,
      isError: asyncState.isError,
      isNotFound: asyncState.isSuccess && asyncState.data === null,
      error: asyncState.error,
      refetch: () => slug && asyncState.run(slug),
    }),
    [asyncState, slug],
  );
}

/**
 * Vitrines por tipo de relacionamento (client / partner / supplier).
 *
 * Fonte única: `public_companies_by_type` (view pública, security_invoker).
 * Sem fallback simulado: vazio ou erro resultam em `source = 'none'` e lista
 * vazia, para que a página exiba estado honesto em vez de catálogo de
 * demonstração.
 */
export function useCompaniesByType(type: RelationshipType) {
  const [items, setItems] = useState<PublicCompanyByType[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [source, setSource] = useState<'db' | 'none'>('none');

  const load = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const data = await companiesRepository.findPublicByRelationshipType(type);

      setItems(data);
      setSource(data.length > 0 ? 'db' : 'none');
    } catch (err) {
      setItems([]);
      setSource('none');
      setError(
        err instanceof Error
          ? err.message
          : `Erro ao carregar ${type === 'client' ? ' clientes' : type === 'partner' ? ' parceiros' : ' fornecedores'}`,
      );
    } finally {
      setIsLoading(false);
    }
  }, [type]);

  useEffect(() => {
    load();
  }, [load]);

  return {
    companies: items,
    isLoading,
    error,
    source,
    refetch: load,
  };
}