/**
 * GlobalDashboardPage — Dashboard global do proprietário/admin do tenant.
 *
 * Visão consolidada da plataforma para o perfil com autoridade máxima.
 * Não depende de componentes legacy; utiliza a estrutura oficial de
 * dashboard e os contextos de identidade e autenticação.
 */

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  BriefcaseBusiness,
  Building2,
  ClipboardList,
  Headphones,
  LayoutDashboard,
  ShieldCheck,
  Users,
  UserPlus,
  Wrench,
} from 'lucide-react';
import {
  DashboardCard,
  DashboardErrorState,
  DashboardMetricGrid,
  DashboardSection,
  DashboardSkeleton,
} from '@/components/dashboard';
import {
  filterDashboardMetrics,
  type DashboardMetric,
} from '@/components/dashboard/dashboard-model';
import { EmptyState } from '@/components/fallback';
import { useAccount } from '@/contexts/AccountContext';
import { useAuth } from '@/contexts/AuthContext';
import { useGlobalDashboardStats } from '@/hooks/useGlobalDashboardStats';
import { hasPermission } from '@/utils/rbac';

export default function GlobalDashboardPage() {
  const { identity, activePermissions, availableModules } = useAccount();
  const { permissions } = useAuth();
  const stats = useGlobalDashboardStats();
  const canReadDomainEvents = hasPermission(permissions, 'domain_events.read');

  const metrics = useMemo<DashboardMetric[]>(
    () => [
      {
        id: 'tenants',
        label: 'Tenants',
        value: stats.kpiErrors?.tenants != null ? 'Indisponível' : stats.tenants,
        description:
          stats.kpiErrors?.tenants != null
            ? `Fonte indisponível: ${stats.kpiErrors.tenants}`
            : 'Ambientes ativos na plataforma',
        icon: Building2,
        tone: stats.kpiErrors?.tenants != null ? 'warning' : 'primary',
        href: '/dashboard/tenants',
        permission: 'tenants.read',
        format: 'number',
      },
      {
        id: 'companies',
        label: 'Empresas',
        value: stats.kpiErrors?.companies != null ? 'Indisponível' : stats.companies,
        description:
          stats.kpiErrors?.companies != null
            ? `Fonte indisponível: ${stats.kpiErrors.companies}`
            : 'Empresas cadastradas',
        icon: Building2,
        tone: stats.kpiErrors?.companies != null ? 'warning' : 'success',
        href: '/dashboard/empresas',
        permission: 'companies.read',
        format: 'number',
      },
      {
        id: 'people',
        label: 'Pessoas',
        value: stats.kpiErrors?.people != null ? 'Indisponível' : stats.people,
        description:
          stats.kpiErrors?.people != null
            ? `Fonte indisponível: ${stats.kpiErrors.people}`
            : 'Pessoas com identidade na plataforma',
        icon: Users,
        tone: stats.kpiErrors?.people != null ? 'warning' : 'primary',
        href: '/dashboard/pessoas',
        permission: 'people.read',
        format: 'number',
      },
      {
        id: 'candidates',
        label: 'Candidatos',
        value: stats.kpiErrors?.candidates != null ? 'Indisponível' : stats.candidates,
        description:
          stats.kpiErrors?.candidates != null
            ? `Fonte indisponível: ${stats.kpiErrors.candidates}`
            : 'Candidatos no banco de talentos',
        icon: UserPlus,
        tone: stats.kpiErrors?.candidates != null ? 'warning' : 'warning',
        href: '/dashboard/recrutamento/candidatos',

        permission: 'candidates.read',
        format: 'number',
      },
      {
        id: 'jobs',
        label: 'Vagas',
        value: stats.kpiErrors?.jobs != null ? 'Indisponível' : stats.jobs,
        description:
          stats.kpiErrors?.jobs != null
            ? `Fonte indisponível: ${stats.kpiErrors.jobs}`
            : 'Vagas cadastradas',
        icon: BriefcaseBusiness,
        tone: stats.kpiErrors?.jobs != null ? 'warning' : 'success',
        href: '/dashboard/vagas',
        permission: 'jobs.read',
        format: 'number',
      },
      {
        id: 'applications',
        label: 'Candidaturas',
        value: stats.kpiErrors?.applications != null ? 'Indisponível' : stats.applications,
        description:
          stats.kpiErrors?.applications != null
            ? `Fonte indisponível: ${stats.kpiErrors.applications}`
            : 'Candidaturas registradas',
        icon: ClipboardList,
        tone: stats.kpiErrors?.applications != null ? 'warning' : 'primary',
        href: '/dashboard/candidaturas',
        permission: 'applications.read',
        format: 'number',
      },
      {
        id: 'service-orders',
        label: 'Ordens de serviço',
        value: stats.kpiErrors?.serviceOrders != null ? 'Indisponível' : stats.serviceOrders,
        description:
          stats.kpiErrors?.serviceOrders != null
            ? `Fonte indisponível: ${stats.kpiErrors.serviceOrders}`
            : 'Ordens operacionais registradas',
        icon: Wrench,
        tone: stats.kpiErrors?.serviceOrders != null ? 'warning' : 'neutral',
        href: '/dashboard/servicos',
        permission: 'service_orders.read',
        format: 'number',
      },
      {
        id: 'support-tickets',
        label: 'Chamados',
        value: stats.kpiErrors?.supportTickets != null ? 'Indisponível' : stats.supportTickets,
        description:
          stats.kpiErrors?.supportTickets != null
            ? `Fonte indisponível: ${stats.kpiErrors.supportTickets}`
            : 'Chamados de suporte registrados',
        icon: Headphones,
        tone: stats.kpiErrors?.supportTickets != null ? 'warning' : 'danger',
        href: '/dashboard/suporte',
        permission: 'support_tickets.read',
        format: 'number',
      },
    ],
    [
      stats.applications,
      stats.candidates,
      stats.companies,
      stats.jobs,
      stats.people,
      stats.serviceOrders,
      stats.supportTickets,
      stats.tenants,
      stats.kpiErrors.applications,
      stats.kpiErrors.candidates,
      stats.kpiErrors.companies,
      stats.kpiErrors.jobs,
      stats.kpiErrors.people,
      stats.kpiErrors.serviceOrders,
      stats.kpiErrors.supportTickets,
      stats.kpiErrors.tenants,
    ],
  );
  const visibleMetrics = filterDashboardMetrics(metrics, activePermissions);
  const modules = availableModules.filter((module) => module.id !== 'inicio');

  return (
    <div className="space-y-6">
      <section className="from-primary/10 via-card to-card border-border relative overflow-hidden rounded-2xl border bg-gradient-to-br p-6 shadow-sm">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-primary mb-2 flex items-center gap-2 text-xs font-semibold tracking-[0.16em] uppercase">
              <ShieldCheck className="h-4 w-4" />
              Administração Global
            </div>
            <h2 className="text-foreground text-2xl font-bold tracking-tight sm:text-3xl">
              {identity.greeting}, {identity.firstName}.
            </h2>
            <p className="text-muted-foreground mt-2 max-w-2xl text-sm leading-6">
              Controle central da plataforma: tenants, empresas, pessoas, RH,
              operação, suporte e demais domínios disponíveis para sua conta.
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

      {stats.error ? (
        <DashboardErrorState message={stats.error} />
      ) : stats.loading ? (
        <DashboardSkeleton count={visibleMetrics.length || 8} />
      ) : visibleMetrics.length > 0 ? (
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

      {canReadDomainEvents && (
        <DashboardSection
          title="Atividade recente da plataforma"
          description="Eventos operacionais registrados nos domínios autorizados."
          icon={Activity}
        >
          {stats.recentEvents.length === 0 ? (
            <EmptyState
              title="Nenhum evento recente"
              description="Quando houver atividade na plataforma, ela aparecerá aqui."
            />
          ) : (
            <div className="border-border overflow-x-auto rounded-lg border">
              <table className="divide-border min-w-full divide-y">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold tracking-wider uppercase">
                      Evento
                    </th>
                    <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold tracking-wider uppercase">
                      Domínio
                    </th>
                    <th className="text-muted-foreground px-4 py-3 text-left text-xs font-semibold tracking-wider uppercase">
                      Data
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-border divide-y">
                  {stats.recentEvents.slice(0, 8).map((event) => (
                    <tr
                      key={event.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      <td className="text-foreground px-4 py-3 text-sm font-medium">
                        {event.event_type}
                      </td>
                      <td className="text-muted-foreground px-4 py-3 text-sm">
                        {event.aggregate_type || '—'}
                      </td>
                      <td className="text-muted-foreground px-4 py-3 text-sm whitespace-nowrap">
                        {new Date(event.created_at).toLocaleDateString(
                          'pt-BR',
                          {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          },
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </DashboardSection>
      )}

      {modules.length > 0 && (
        <DashboardSection
          title="Módulos do Portal"
          description="Acesse as áreas operacionais disponíveis para o seu perfil."
          icon={BarChart3}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {modules.slice(0, 6).map((module) => (
              <Link
                key={module.id}
                to={module.route}
                className="border-border bg-card hover:bg-accent hover:text-accent-foreground flex flex-col gap-3 rounded-xl border p-4 text-left transition-colors"
              >
                <div className="bg-primary/10 text-primary group-hover:bg-primary group-hover:text-primary-foreground flex h-10 w-10 items-center justify-center rounded-lg transition-colors">
                  <LayoutDashboard className="h-5 w-5" />
                </div>
                <h3 className="text-foreground group-hover:text-primary-foreground text-sm font-semibold transition-colors">
                  {module.title}
                </h3>
                <p className="text-muted-foreground text-xs">
                  {module.description || 'Acesse o módulo'}
                </p>
              </Link>
            ))}
          </div>
        </DashboardSection>
      )}
    </div>
  );
}
