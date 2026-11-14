'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { IntegrationWebhook } from '../types';
import { formatDateTime } from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

type WebhookFilter = 'all' | 'unprocessed' | 'processed';

/**
 * Webhooks e entregas (inbound).
 * A validação de assinatura é registrada pelo recebedor; a página apenas
 * expõe o estado persistido (não reprocessa nem invoca provedores).
 */
export default function IntegracoesWebhooksPage() {
  const { currentTenantId } = useAuth();
  const [filter, setFilter] = useState<WebhookFilter>('unprocessed');
  const [webhooks, setWebhooks] = useState<IntegrationWebhook[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setWebhooks([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const processed =
        filter === 'all' ? undefined : filter === 'processed';
      const page = await integrationsRepository.listWebhooks(currentTenantId, {
        processed,
        limit: 100,
      });
      if (req !== requestId.current) return;
      setWebhooks(page.rows);
    } catch (err) {
      if (req !== requestId.current) return;
      setWebhooks([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os webhooks.',
      );
    } finally {
      if (req === requestId.current) setLoading(false);
    }
  }, [currentTenantId, filter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <IntegracoesPageShell
      title="Webhooks e entregas"
      description="Webhooks recebidos dos provedores, com validação de assinatura e estado de processamento."
      viewKey="webhooks"
      routePattern="/dashboard/integracoes/webhooks"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && webhooks.length === 0}
      emptyTitle="Nenhum webhook recebido"
      emptyDescription="Não há webhooks registrados para este contexto."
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
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar webhooks">
          {(
            [
              { value: 'unprocessed', label: 'Não processados' },
              { value: 'processed', label: 'Processados' },
              { value: 'all', label: 'Todos' },
            ] as Array<{ value: WebhookFilter; label: string }>
          ).map((option) => (
            <Button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={filter === option.value}
              variant={filter === option.value ? 'primary' : 'outline'}
              size="sm"
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </Button>
          ))}
        </div>

        <Card className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="px-3 py-2 font-semibold">Provedor</th>
                <th className="px-3 py-2 font-semibold">Evento</th>
                <th className="px-3 py-2 font-semibold">Assinatura</th>
                <th className="px-3 py-2 font-semibold">Processado</th>
                <th className="px-3 py-2 font-semibold">Recebido em</th>
              </tr>
            </thead>
            <tbody>
              {webhooks.map((webhook) => (
                <tr key={webhook.id} className="border-border border-b last:border-0">
                  <td className="px-3 py-3">
                    <Badge variant="outline">{webhook.provider_code}</Badge>
                  </td>
                  <td className="px-3 py-3 font-medium text-foreground">
                    {webhook.event_type}
                  </td>
                  <td className="px-3 py-3">
                    {webhook.signature_valid === null ? (
                      <Badge variant="default">Não informada</Badge>
                    ) : webhook.signature_valid ? (
                      <Badge variant="success">
                        <ShieldCheck className="mr-1 h-3 w-3" /> Válida
                      </Badge>
                    ) : (
                      <Badge variant="danger">
                        <ShieldAlert className="mr-1 h-3 w-3" /> Inválida
                      </Badge>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {webhook.processed ? (
                      <Badge variant="success">
                        {webhook.processed_at
                          ? formatDateTime(webhook.processed_at)
                          : 'Sim'}
                      </Badge>
                    ) : (
                      <Badge variant="warning">Pendente</Badge>
                    )}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatDateTime(webhook.received_at)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>
    </IntegracoesPageShell>
  );
}