'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { IntegrationSyncRun } from '../types';
import {
  formatDateTime,
  formatNumber,
  formatSuccessRate,
} from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

const SYNC_VARIANT: Record<
  IntegrationSyncRun['status'],
  'success' | 'warning' | 'danger' | 'secondary'
> = {
  success: 'success',
  partial: 'warning',
  failed: 'danger',
  running: 'secondary',
};

const SYNC_LABEL: Record<IntegrationSyncRun['status'], string> = {
  success: 'Sucesso',
  partial: 'Parcial',
  failed: 'Falha',
  running: 'Em curso',
};

/**
 * Histórico de execuções (integration_sync_runs).
 * Somente leitura: a disparo de sincronização é operação de servidor.
 */
export default function IntegracoesExecucoesPage() {
  const { currentTenantId } = useAuth();
  const [runs, setRuns] = useState<IntegrationSyncRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setRuns([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const page = await integrationsRepository.listSyncRuns(currentTenantId, {
        limit: 100,
      });
      if (req !== requestId.current) return;
      setRuns(page.rows);
    } catch (err) {
      if (req !== requestId.current) return;
      setRuns([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as execuções.',
      );
    } finally {
      if (req === requestId.current) setLoading(false);
    }
  }, [currentTenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <IntegracoesPageShell
      title="Histórico de execuções"
      description="Sincronizações realizadas por conexão, com direção, volume e resultado."
      viewKey="sync-runs"
      routePattern="/dashboard/integracoes/execucoes"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && runs.length === 0}
      emptyTitle="Nenhuma execução registrada"
      emptyDescription="Não há sincronizações registradas para este contexto."
      actions={
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void load()}
          disabled={loading}
        >
          <RefreshCw className="mr-2 h-4 w-4" />
          Atualizar
        </Button>
      }
    >
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead>
            <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-wide">
              <th className="px-3 py-2 font-semibold">Início</th>
              <th className="px-3 py-2 font-semibold">Direção</th>
              <th className="px-3 py-2 font-semibold">Status</th>
              <th className="px-3 py-2 font-semibold">Registros</th>
              <th className="px-3 py-2 font-semibold">Sucesso</th>
              <th className="px-3 py-2 font-semibold">Resumo do erro</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((run) => (
              <tr key={run.id} className="border-border border-b last:border-0">
                <td className="text-muted-foreground px-3 py-3">
                  {formatDateTime(run.started_at)}
                </td>
                <td className="px-3 py-3">
                  <Badge variant="outline">{run.direction}</Badge>
                </td>
                <td className="px-3 py-3">
                  <Badge variant={SYNC_VARIANT[run.status]}>
                    {SYNC_LABEL[run.status]}
                  </Badge>
                </td>
                <td className="text-muted-foreground px-3 py-3">
                  {formatNumber(run.records_total)}
                </td>
                <td className="text-muted-foreground px-3 py-3">
                  {formatSuccessRate(run.records_ok, run.records_failed)}
                  <span className="ml-1 text-xs">
                    ({formatNumber(run.records_ok)}/
                    {formatNumber(run.records_failed)})
                  </span>
                </td>
                <td className="text-muted-foreground max-w-[280px] truncate px-3 py-3">
                  {run.error_summary ?? '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </IntegracoesPageShell>
  );
}