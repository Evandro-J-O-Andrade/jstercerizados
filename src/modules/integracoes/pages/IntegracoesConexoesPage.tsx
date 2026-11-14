'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input } from '@/components/ui/Input';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { IntegrationConnection, IntegrationConnectionStatus } from '../types';
import { connectionStatusLabel, formatDateTime } from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

const STATUS_VARIANT: Record<
  IntegrationConnectionStatus,
  'success' | 'warning' | 'danger' | 'default'
> = {
  active: 'success',
  paused: 'warning',
  error: 'danger',
  revoked: 'default',
};

/**
 * Conexões e provedores.
 *
 * Somente leitura: a criação/edição de conexões e o ciclo de vida das
 * credenciais são operações de servidor (Edge Function com service_role).
 * A tabela `integration_credentials` nunca é consultada pelo cliente
 * (policy `integration_credentials_deny_all`), portanto a página não expõe
 * segredos nem simula sua existência.
 */
export default function IntegracoesConexoesPage() {
  const { currentTenantId } = useAuth();
  const [connections, setConnections] = useState<IntegrationConnection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setConnections([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await integrationsRepository.listConnections(currentTenantId, {
        search: search.trim() || undefined,
        status: status || undefined,
      });
      if (req !== requestId.current) return;
      setConnections(data);
    } catch (err) {
      if (req !== requestId.current) return;
      setConnections([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar as conexões.',
      );
    } finally {
      if (req === requestId.current) setLoading(false);
    }
  }, [currentTenantId, search, status]);

  useEffect(() => {
    const timer = setTimeout(() => void load(), 250);
    return () => clearTimeout(timer);
  }, [load]);

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'Todos os status' },
      { value: 'active', label: 'Ativa' },
      { value: 'paused', label: 'Pausada' },
      { value: 'error', label: 'Com erro' },
      { value: 'revoked', label: 'Revogada' },
    ],
    [],
  );

  return (
    <IntegracoesPageShell
      title="Conexões e provedores"
      description="Conexões configuradas por provedor para o tenant ativo."
      viewKey="connections"
      routePattern="/dashboard/integracoes/conexoes"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && connections.length === 0}
      emptyTitle="Nenhuma conexão cadastrada"
      emptyDescription="Não há conexões registradas para este contexto. A configuração de conexões é feita no servidor."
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
      <div className="space-y-4">
        <Card className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="text-muted-foreground pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <Input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar por nome de exibição"
              aria-label="Buscar conexões"
              className="pl-9"
            />
          </div>
          <label className="sr-only" htmlFor="integracoes-status">
            Filtrar por status
          </label>
          <select
            id="integracoes-status"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="border-input bg-background h-10 rounded-lg border px-3 text-sm"
          >
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Card>

        <Card className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="px-3 py-2 font-semibold">Conexão</th>
                <th className="px-3 py-2 font-semibold">Provedor</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Última sincronização</th>
                <th className="px-3 py-2 font-semibold">Último erro</th>
              </tr>
            </thead>
            <tbody>
              {connections.map((connection) => (
                <tr key={connection.id} className="border-border border-b last:border-0">
                  <td className="px-3 py-3">
                    <div className="font-medium text-foreground">
                      {connection.display_name}
                    </div>
                    {connection.external_account_id && (
                      <div className="text-muted-foreground text-xs">
                        Conta externa: {connection.external_account_id}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline">{connection.provider_code}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={STATUS_VARIANT[connection.status]}>
                      {connectionStatusLabel(connection.status)}
                    </Badge>
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatDateTime(connection.last_synced_at)}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatDateTime(connection.last_error_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <p className="text-muted-foreground flex items-start gap-2 text-xs">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
          As credenciais (ciphertext e key_uri) são gerenciadas exclusivamente no
          servidor e nunca são expostas nesta interface.
        </p>
      </div>
    </IntegracoesPageShell>
  );
}