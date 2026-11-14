'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Workflow } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { DomainEvent } from '../types';
import { formatDateTime } from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Automações cadastradas.
 *
 * Fonte real: `domain_events` (Transactional Outbox). Não existe, no schema
 * atual, tabela de definição de automações (`automation_jobs`,
 * `automation_templates` não possuem migration). Por isso esta página lista os
 * eventos de domínio efetivamente emitidos pelo tenant — que são o gatilho real
 * das automações — e não simula definições inexistentes.
 */
export default function IntegracoesAutomacoesPage() {
  const { currentTenantId } = useAuth();
  const [events, setEvents] = useState<DomainEvent[]>([]);
  const [eventNames, setEventNames] = useState<string[]>([]);
  const [pendingOnly, setPendingOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setEvents([]);
      setEventNames([]);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const [page, names] = await Promise.all([
        integrationsRepository.listDomainEvents(currentTenantId, {
          pendingOnly,
          limit: 100,
        }),
        integrationsRepository.listDomainEventNames(currentTenantId),
      ]);
      if (req !== requestId.current) return;
      setEvents(page.rows);
      setEventNames(names);
    } catch (err) {
      if (req !== requestId.current) return;
      setEvents([]);
      setEventNames([]);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os eventos de domínio.',
      );
    } finally {
      if (req === requestId.current) setLoading(false);
    }
  }, [currentTenantId, pendingOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  const pendingCount = useMemo(
    () => events.filter((event) => !event.published_at).length,
    [events],
  );

  return (
    <IntegracoesPageShell
      title="Automações"
      description="Eventos de domínio emitidos pelo tenant que acionam automações."
      viewKey="automations"
      routePattern="/dashboard/integracoes/automacoes"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && events.length === 0}
      emptyTitle="Nenhum evento de domínio"
      emptyDescription="Nenhum evento de automação foi emitido para este contexto até o momento."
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
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <Workflow className="text-primary h-4 w-4" />
            <h2 className="text-sm font-semibold text-foreground">
              Catálogo de eventos ({eventNames.length})
            </h2>
          </div>
          {eventNames.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhum evento de domínio emitido.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {eventNames.map((name) => (
                <li key={name}>
                  <Badge variant="outline">{name}</Badge>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              size="sm"
              variant={pendingOnly ? 'primary' : 'outline'}
              aria-pressed={pendingOnly}
              onClick={() => setPendingOnly((value) => !value)}
            >
              Somente não entregues
            </Button>
            <span className="text-muted-foreground text-xs">
              {pendingCount} não entregue(s) nesta listagem
            </span>
          </div>
        </Card>

        <Card className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead>
              <tr className="border-border text-muted-foreground border-b text-xs uppercase tracking-wide">
                <th className="px-3 py-2 font-semibold">Evento</th>
                <th className="px-3 py-2 font-semibold">Agregado</th>
                <th className="px-3 py-2 font-semibold">Ocorrido em</th>
                <th className="px-3 py-2 font-semibold">Entregue em</th>
                <th className="px-3 py-2 font-semibold">Tentativas</th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id} className="border-border border-b last:border-0">
                  <td className="px-3 py-3">
                    <div className="font-medium text-foreground">
                      {event.event_name}
                    </div>
                    <div className="text-muted-foreground text-xs">
                      v{event.event_version}
                    </div>
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {event.aggregate_type
                      ? `${event.aggregate_type}`
                      : '—'}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {formatDateTime(event.occurred_at)}
                  </td>
                  <td className="px-3 py-3">
                    {event.published_at ? (
                      <span className="text-muted-foreground">
                        {formatDateTime(event.published_at)}
                      </span>
                    ) : (
                      <Badge variant="warning">Pendente</Badge>
                    )}
                  </td>
                  <td className="text-muted-foreground px-3 py-3">
                    {event.delivery_attempts}
                    {event.last_error ? (
                      <span
                        className="text-destructive ml-2 text-xs"
                        title={event.last_error}
                      >
                        erro
                      </span>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <p className="text-muted-foreground text-xs">
          A definição de automações (agendamentos e templates) não possui tabela
          provisionada no schema atual; esta visão reflete exclusivamente os
          eventos de domínio persistidos.
        </p>
      </div>
    </IntegracoesPageShell>
  );
}