'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowRightLeft,
  Inbox,
  Plug,
  RefreshCw,
  Webhook,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { IntegracoesPageShell } from '../components/IntegracoesPageShell';
import { integrationsRepository } from '@/repositories/integrations.repository';
import type { IntegrationsDashboardSummary } from '../types';
import { formatDateTime, formatNumber } from '../lib/format';
import { useAuth } from '@/contexts/AuthContext';

/**
 * Dashboard da célula Integrações.
 * Todos os números vêm de agregados reais (count head:true) do Supabase do
 * tenant ativo. Não há dado fictício nem projeção não comprovada.
 */
export default function IntegracoesDashboardPage() {
  const { currentTenantId } = useAuth();
  const [summary, setSummary] = useState<IntegrationsDashboardSummary | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const req = ++requestId.current;
    if (!currentTenantId) {
      setSummary(null);
      setError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await integrationsRepository.getDashboardSummary(
        currentTenantId,
      );
      if (req !== requestId.current) return;
      setSummary(data);
    } catch (err) {
      if (req !== requestId.current) return;
      setSummary(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível carregar os indicadores de integrações.',
      );
    } finally {
      if (req === requestId.current) setLoading(false);
    }
  }, [currentTenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  const connectionCards = summary
    ? [
        { label: 'Total', value: summary.connections.total },
        { label: 'Ativas', value: summary.connections.active },
        { label: 'Pausadas', value: summary.connections.paused },
        { label: 'Com erro', value: summary.connections.error },
        { label: 'Revogadas', value: summary.connections.revoked },
      ]
    : [];

  const eventCards = summary
    ? [
        { label: 'Pendentes', value: summary.events.pending },
        { label: 'Enviados', value: summary.events.sent },
        { label: 'Entregues', value: summary.events.delivered },
        { label: 'Falharam', value: summary.events.failed },
        { label: 'Retentando', value: summary.events.retrying },
      ]
    : [];

  return (
    <IntegracoesPageShell
      title="Integrações"
      description="Visão operacional das conexões, eventos, webhooks e sincronizações com serviços externos."
      viewKey="dashboard"
      routePattern="/dashboard/integracoes"
      loading={loading}
      error={error}
      onRetry={() => void load()}
      isEmpty={!loading && !error && !summary}
      emptyTitle="Sem dados de integração"
      emptyDescription="Nenhuma conexão ou evento foi registrado para este contexto."
      actions={
        <>
          {summary && (
            <span className="text-muted-foreground hidden text-xs sm:inline">
              Atualizado em {formatDateTime(summary.collectedAt)}
            </span>
          )}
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
        </>
      }
    >
      {summary && (
        <div className="space-y-6">
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card className="space-y-2">
              <div className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                <Plug className="h-4 w-4" /> Conexões
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatNumber(summary.connections.total)}
              </p>
              <Link
                to="/dashboard/integracoes/conexoes"
                className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                Gerenciar conexões <ArrowRightLeft className="h-3 w-3" />
              </Link>
            </Card>

            <Card className="space-y-2">
              <div className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                <Inbox className="h-4 w-4" /> Eventos pendentes
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatNumber(summary.events.pending)}
              </p>
              <Link
                to="/dashboard/integracoes/eventos"
                className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                Ver eventos <ArrowRightLeft className="h-3 w-3" />
              </Link>
            </Card>

            <Card className="space-y-2">
              <div className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                <Webhook className="h-4 w-4" /> Webhooks não processados
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatNumber(summary.webhooks.unprocessed)}
              </p>
              <Link
                to="/dashboard/integracoes/webhooks"
                className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                Ver webhooks <ArrowRightLeft className="h-3 w-3" />
              </Link>
            </Card>

            <Card className="space-y-2">
              <div className="text-muted-foreground flex items-center gap-2 text-xs font-semibold uppercase tracking-wide">
                <AlertTriangle className="h-4 w-4" /> Erros não resolvidos
              </div>
              <p className="text-2xl font-bold text-foreground">
                {formatNumber(summary.errors.unresolved)}
              </p>
              <span className="text-muted-foreground text-xs">
                Último erro:{' '}
                {summary.errors.lastOccurredAt
                  ? formatDateTime(summary.errors.lastOccurredAt)
                  : '—'}
              </span>
            </Card>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Conexões por status
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {connectionCards.map((item) => (
                  <li
                    key={item.label}
                    className="rounded-lg border border-border px-3 py-2"
                  >
                    <span className="text-muted-foreground block text-[11px] uppercase tracking-wide">
                      {item.label}
                    </span>
                    <span className="text-foreground text-lg font-semibold">
                      {formatNumber(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Eventos de integração por status
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {eventCards.map((item) => (
                  <li
                    key={item.label}
                    className="rounded-lg border border-border px-3 py-2"
                  >
                    <span className="text-muted-foreground block text-[11px] uppercase tracking-wide">
                      {item.label}
                    </span>
                    <span className="text-foreground text-lg font-semibold">
                      {formatNumber(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="space-y-3">
              <h2 className="text-sm font-semibold text-foreground">
                Sincronizações por status
              </h2>
              <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { label: 'Em curso', value: summary.syncRuns.running },
                  { label: 'Sucesso', value: summary.syncRuns.success },
                  { label: 'Parcial', value: summary.syncRuns.partial },
                  { label: 'Falha', value: summary.syncRuns.failed },
                ].map((item) => (
                  <li
                    key={item.label}
                    className="rounded-lg border border-border px-3 py-2"
                  >
                    <span className="text-muted-foreground block text-[11px] uppercase tracking-wide">
                      {item.label}
                    </span>
                    <span className="text-foreground text-lg font-semibold">
                      {formatNumber(item.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">
                  Eventos de domínio (automações)
                </h2>
                <Badge variant="secondary">
                  <Activity className="mr-1 h-3 w-3" />
                  Outbox
                </Badge>
              </div>
              <p className="text-muted-foreground text-sm">
                {formatNumber(summary.domainEvents.pendingDelivery)} evento(s)
                aguardando entrega ao consumidor, de um total de{' '}
                {formatNumber(summary.domainEvents.total)}.
              </p>
              <Link
                to="/dashboard/integracoes/automacoes"
                className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
              >
                Ver automações <ArrowRightLeft className="h-3 w-3" />
              </Link>
            </Card>
          </div>

          <Card className="space-y-2">
            <h2 className="text-sm font-semibold text-foreground">
              Webhooks
            </h2>
            <p className="text-muted-foreground text-sm">
              {formatNumber(summary.webhooks.total)} webhook(s) recebido(s),{' '}
              {formatNumber(summary.webhooks.unprocessed)} não processado(s) e{' '}
              {formatNumber(summary.webhooks.invalidSignature)} com assinatura
              inválida.
            </p>
            <Link
              to="/dashboard/integracoes/webhooks"
              className="text-primary inline-flex items-center gap-1 text-xs font-medium hover:underline"
            >
              Abrir webhooks <ArrowRightLeft className="h-3 w-3" />
            </Link>
          </Card>
        </div>
      )}
    </IntegracoesPageShell>
  );
}