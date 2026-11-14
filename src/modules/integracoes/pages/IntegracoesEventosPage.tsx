'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { IntegrationError, IntegrationEvent } from '../types';
import {
  formatDateTime,
  integrationEventStatusLabel,
} from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

type EventFilter = 'pending' | 'failed' | 'all';

const EVENT_VARIANT: Record<
  string,
  'success' | 'warning' | 'danger' | 'default' | 'secondary'
> = {
  pending: 'warning',
  sent: 'secondary',
  delivered: 'success',
  failed: 'danger',
  retrying: 'warning',
};

/**
 * Eventos de integração pendentes e falhas.
 * A aba de falhas cruza `integration_events` (status failed/retrying) com o log
 * `integration_errors`, ambos isolados por tenant via conexões.
 */
export default function IntegracoesEventosPage() {
  const { currentTenantId } = useAuth();
  const [filter, setFilter] = useState<EventFilter>('pending');
  const [events, setEvents] = useState<IntegrationEvent[]>([]);
  const [errors, setErrors] = useState<IntegrationError[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setEvents([]);
      setErrors([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const status =
        filter === 'pending' ? 'pending' : filter === 'failed' ? 'failed' : undefined;

      const [eventPage, errorPage] = await Promise.all([
        integrationsRepository.listEvents(currentTenantId, {
          status,
          limit: 100,
        }),
        filter === 'pending'
          ? Promise.resolve({ rows: [], total: 0 })
          : integrationsRepository.listErrors(currentTenantId, {
              resolved: false,
              limit: 100,
            }),
      ]);

      if (req !== requestId.current) return;
      setEvents(eventPage.rows);
      setErrors(errorPage.rows);
    } catch (err) {
      if (req !== requestId.current) return;
      setEvents([]);
      setErrors([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os eventos de integração.',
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
      title="Eventos pendentes e falhas"
      description="Eventos de saída aguardando entrega e erros registrados nas integrações."
      viewKey="events"
      routePattern="/dashboard/integracoes/eventos"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && events.length === 0 && errors.length === 0}
      emptyTitle="Nenhum evento pendente"
      emptyDescription="Não há eventos de integração pendentes ou com falha para este contexto."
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
        <div
          className="flex flex-wrap gap-2"
          role="tablist"
          aria-label="Filtrar eventos"
        >
          {(
            [
              { value: 'pending', label: 'Pendentes' },
              { value: 'failed', label: 'Falhas' },
              { value: 'all', label: 'Todos' },
            ] as Array<{ value: EventFilter; label: string }>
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
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="px-3 py-2 font-semibold">Tipo</th>
                <th className="px-3 py-2 font-semibold">Provedor</th>
                <th className="px-3 py-2 font-semibold">Status</th>
                <th className="px-3 py-2 font-semibold">Tentativas</th>
                <th className="px-3 py-2 font-semibold">Criado em</th>
                <th className="px-3 py-2 font-semibold">Último erro</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-border border-b last:border-0">
                  <td className="px-3 py-3 font-medium text-foreground">
                    {event.event_type}
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant="outline">{event.provider_code}</Badge>
                  </td>
                  <td className="px-3 py-3">
                    <Badge variant={EVENT_VARIANT[event.status] ?? 'default'}>
                      {integrationEventStatusLabel(event.status)}
                    </Badge>
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {event.attempts}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatDateTime(event.created_at)}
                  </td>
                  <td className="text-muted-foreground max-w-[280px] truncate px-3 py-3">
                    {event.last_error ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {filter !== 'pending' && errors.length > 0 && (
          <Card className="space-y-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="text-destructive h-4 w-4" />
              <h2 className="text-sm font-semibold text-foreground">
                Erros não resolvidos
              </h2>
            </div>
            <ul className="space-y-2">
              {errors.map((item) => (
                <li
                  key={item.id}
                  className="rounded-lg border border-border px-3 py-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-foreground">
                      {item.error_message}
                    </span>
                    <Badge variant="outline">{item.provider_code}</Badge>
                  </div>
                  <div className="text-muted-foreground mt-1 text-xs">
                    {item.error_code ? `${item.error_code} · ` : ''}
                    {formatDateTime(item.occurred_at)}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    </IntegracoesPageShell>
  );
}