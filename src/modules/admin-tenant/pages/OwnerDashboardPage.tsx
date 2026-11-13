/**
 * OwnerDashboardPage — Dashboard do SaaS Control Center (proprietário/tenant).
 *
 * Indicadores e mosaicos derivados de contratos/fontes reais disponíveis nesta execução
 * (CellRegistry/navegação canônica). Não inventa contagem de tenants nem rotas manuais.
 */

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Boxes,
  LayoutDashboard,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import {
  DashboardCard,
  DashboardMetricGrid,
  DashboardSection,
} from '@/components/dashboard';
import {
  filterDashboardMetrics,
  type DashboardMetricTone,
} from '@/components/dashboard/dashboard-model';
import { EmptyState } from '@/components/fallback';
import { useAccount } from '@/contexts/AccountContext';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import type { CellContract } from '@/core/types';
import { useCellNavigation } from '@/components/navigation/useCellNavigation';
import { getModuleName } from '@/components/navigation/cell-navigation-model';
import { resolveIcon } from '@/utils/navigation-icons';

interface SystemHealthProps {
  stats: ReturnType<typeof cellRegistry.stats>;
  allCells: CellContract[];
}

function SystemHealth({ stats, allCells }: SystemHealthProps) {
  const healthyCells = allCells.filter(
    (c) => c.lifecycle?.health === 'healthy',
  ).length;
  const degradedCells = allCells.filter(
    (c) => c.lifecycle?.health === 'degraded',
  ).length;
  const unavailableCells = allCells.filter(
    (c) => c.lifecycle?.health === 'unavailable',
  ).length;

  return (
    <DashboardSection
      title="Saúde declarada (contratos locais)"
      description="Evidência local do CellRegistry/ciclo de vida. Não comprova saúde funcional remota ou telemetria de serviços."
      icon={Activity}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardCard
          metric={{
            id: 'cells-registered',
            label: 'Células registradas',
            value: stats.total,
            description: 'Contratos no CellRegistry (memória local)',
            icon: Boxes,
            tone: 'primary',
            format: 'number',
          }}
        />
        <DashboardCard
          metric={{
            id: 'cells-enabled',
            label: 'Células habilitadas',
            value: stats.enabled,
            description: 'Contratos com enabled=true',
            icon: ShieldCheck,
            tone: 'success',
            format: 'number',
          }}
        />
        <DashboardCard
          metric={{
            id: 'cells-disabled',
            label: 'Células desabilitadas',
            value: stats.disabled,
            description: 'Contratos desabilitados',
            icon: Lock,
            tone: 'neutral',
            format: 'number',
          }}
        />
        <DashboardCard
          metric={{
            id: 'system-health',
            label: 'Saúde declarada',
            value:
              unavailableCells > 0
                ? 'Indisponível'
                : degradedCells > 0
                  ? 'Degradado'
                  : healthyCells === stats.total && stats.total > 0
                    ? 'Saudável'
                    : 'Desconhecido',
            description: 'Baseada em lifecycle.health declarado; sem telemetria remota',
            icon: Activity,
            tone: (unavailableCells > 0
              ? 'danger'
              : degradedCells > 0
                ? 'warning'
                : healthyCells === stats.total && stats.total > 0
                  ? 'success'
                  : 'neutral') as DashboardMetricTone,
          }}
        />
      </div>
      {Object.keys(stats.byModule).length > 0 && (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {Object.entries(stats.byModule).map(([module, count]) => (
            <div key={module} className="border-border rounded-lg border p-3 text-sm">
              <div className="mb-1 flex justify-between">
                <span className="text-muted-foreground">{module}</span>
                <span className="text-foreground font-medium">{count}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </DashboardSection>
  );
}

export default function OwnerDashboardPage() {
  const { identity, permissions } = useAccount();
  const { cells } = useCellNavigation();

  const allCells = useMemo(
    () => cellRegistry.getAll().map((entry) => entry.cell),
    [],
  );
  const stats = useMemo(() => cellRegistry.stats(), []);

  const authorizedMosaic = useMemo(
    () => cells.filter((cell) => cell.homeRoute),
    [cells],
  );

  const metrics = useMemo(
    () => [
      {
        id: 'authorized-cells',
        label: 'Células autorizadas',
        value: cells.length,
        description: 'Módulos visíveis por CellRegistry/permissões/escopo neste contexto',
        icon: Boxes,
        tone: 'primary' as const,
        href: '/dashboard/modulos',
        permission: 'owner.management.read',
        format: 'number' as const,
      },
      {
        id: 'cells-enabled-registry',
        label: 'Células habilitadas (catálogo)',
        value: stats.enabled,
        description: 'Contratos habilitados no CellRegistry local',
        icon: ShieldCheck,
        tone: 'success' as const,
        permission: 'owner.systems.read',
        format: 'number' as const,
      },
      {
        id: 'cells-registered-registry',
        label: 'Células registradas (catálogo)',
        value: stats.total,
        description: 'Total de contratos registrados; não representa contagem de tenants',
        icon: LayoutDashboard,
        tone: 'neutral' as const,
        permission: 'owner.systems.read',
        format: 'number' as const,
      },
    ],
    [cells.length, stats.enabled, stats.total],
  );

  const visibleMetrics = filterDashboardMetrics(metrics, permissions);

  return (
    <div className="space-y-6">
      <section className="from-primary/10 via-card to-card border-border relative overflow-hidden rounded-2xl border bg-gradient-to-br p-6 shadow-sm">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-primary mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase">
              <ShieldCheck className="h-4 w-4" />
              SaaS Control Center — Proprietário
            </div>
            <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
              {identity.greeting}, {identity.firstName}.
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-6">
              Visão do contexto autorizado: células/módulos, rotas canônicas e estado declarado dos contratos.
              Contagens de tenants/usuários remotos exigem fonte autorizada específica (não inferida de células).
            </p>
          </div>
          <div className="text-muted-foreground text-sm lg:text-right">
            <p className="text-foreground font-medium">
              {identity.contextLabel}
            </p>
            <p>
              {new Date().toLocaleDateString('pt-BR', { dateStyle: 'long' })}
            </p>
          </div>
        </div>
      </section>

      {visibleMetrics.length > 0 ? (
        <DashboardMetricGrid>
          {visibleMetrics.map((metric) => (
            <DashboardCard key={metric.id} metric={metric} />
          ))}
        </DashboardMetricGrid>
      ) : (
        <EmptyState
          title="Nenhum indicador disponível"
          description="Seu perfil não possui indicadores liberados para visualização."
        />
      )}

      <SystemHealth stats={stats} allCells={allCells} />

      <DashboardSection
        title="Mosaico de células autorizadas"
        description="Destinos canônicos do catálogo (CellRegistry/navegação). Sem rotas montadas manualmente."
        icon={BarChart3}
      >
        {authorizedMosaic.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {authorizedMosaic.map((cell) => {
              const Icon = resolveIcon(cell.navigation?.icon);
              return (
                <Link
                  key={cell.id}
                  to={cell.homeRoute!}
                  className="border-border bg-card hover:bg-accent hover:text-accent-foreground group flex flex-col gap-3 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <div className="bg-primary/10 text-primary flex h-10 w-10 items-center justify-center rounded-lg transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-foreground text-sm font-semibold">
                    {getModuleName(cell)}
                  </h3>
                  <p className="text-muted-foreground line-clamp-2 text-xs">
                    {cell.description ?? 'Sem descrição declarada no contrato.'}
                  </p>
                  <div className="mt-auto flex items-center gap-2 text-xs">
                    <span className="bg-muted text-muted-foreground border-border rounded border px-1.5 py-0.5">
                      {cell.scope === 'global' ? 'Global' : 'Tenant'}
                    </span>
                    {cell.version && (
                      <span className="text-muted-foreground/70">v{cell.version}</span>
                    )}
                    <span className="text-primary ml-auto text-[11px] font-semibold">Abrir</span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="Nenhuma célula autorizada"
            description="Não há células visíveis para este contexto. Revise permissões/escopo."
          />
        )}
      </DashboardSection>
    </div>
  );
}
