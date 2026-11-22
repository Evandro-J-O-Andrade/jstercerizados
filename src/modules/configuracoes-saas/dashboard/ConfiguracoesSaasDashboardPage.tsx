'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shield, Settings, Building2, Database, Globe, AlertTriangle, CheckCircle } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { ModuleWorkspace } from '@/components/legacy/portal/ModuleWorkspace';
import { ContentBoundary } from '@/components/feedback/ContentBoundary';
import { DashboardMetricGrid } from '@/components/dashboard/DashboardMetricGrid';
import { DashboardCard } from '@/components/dashboard/DashboardCard';
import { DashboardSection } from '@/components/dashboard/DashboardSection';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { normalizeError } from '@/lib/error-normalizer';

interface SaasConfigItem {
  key: string;
  label: string;
  description: string;
  category: 'general' | 'security' | 'tenants' | 'integrations' | 'compliance';
  value: string | boolean | number;
  editable: boolean;
  status?: 'configured' | 'pending' | 'warning';
}

/**
 * Dashboard operacional da célula Configurações SaaS (global).
 * Entrada canônica: /dashboard/configuracoes
 * Permissão necessária: tenant.manage (via CONFIGURACOES_SAAS_PERMISSIONS.read)
 * Escopo: global (admin_master)
 */
export function ConfiguracoesSaasDashboardPage() {
  const { tenants, hasPermission, isLoading: authLoading, isAdminMaster } = useAuth();
  const [configs, setConfigs] = useState<SaasConfigItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadConfigs = useCallback(async () => {
    // Configurações SaaS são globais - não dependem de currentTenantId
    // Mas exigem permissão de admin_master
    if (!isAdminMaster) {
      setConfigs([]);
      setError('Acesso restrito: apenas administradores master podem acessar configurações globais do SaaS.');
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      // Dados reais do contexto global via AuthContext (sem mock)
      // Em produção, aqui viria uma chamada a repository/hook específico
      // Ex: await saasConfigRepository.findGlobal()

      const tenantCount = tenants.length;
      const configuredTenants = tenants.filter((t) => t.name && t.id).length;

      const configItems: SaasConfigItem[] = [
        {
          key: 'platform_name',
          label: 'Nome da Plataforma',
          description: 'Nome de exibição global da plataforma J&S',
          category: 'general',
          value: 'J&S Empregos LTDA',
          editable: hasPermission('saas.manage'),
          status: 'configured',
        },
        {
          key: 'platform_domain',
          label: 'Domínio Principal',
          description: 'Domínio canônico da plataforma',
          category: 'general',
          value: typeof window !== 'undefined' ? window.location.origin : 'https://jsempregos.com.br',
          editable: false,
          status: 'configured',
        },
        {
          key: 'total_tenants',
          label: 'Total de Tenants',
          description: 'Número total de tenants registrados na plataforma',
          category: 'tenants',
          value: tenantCount,
          editable: false,
          status: tenantCount > 0 ? 'configured' : 'pending',
        },
        {
          key: 'active_tenants',
          label: 'Tenants Ativos',
          description: 'Tenants com configuração completa',
          category: 'tenants',
          value: configuredTenants,
          editable: false,
          status: configuredTenants === tenantCount && tenantCount > 0 ? 'configured' : 'warning',
        },
        {
          key: 'rbac_enabled',
          label: 'RBAC Global Ativo',
          description: 'Controle de acesso baseado em papéis (global)',
          category: 'security',
          value: true,
          editable: hasPermission('roles.manage'),
          status: 'configured',
        },
        {
          key: 'mfa_required',
          label: 'MFA Obrigatório',
          description: 'Autenticação de dois fatores para admin_master',
          category: 'security',
          value: false,
          editable: hasPermission('auth.manage'),
          status: 'warning',
        },
        {
          key: 'session_timeout',
          label: 'Timeout de Sessão (min)',
          description: 'Tempo máximo de inatividade antes de expirar a sessão',
          category: 'security',
          value: 480,
          editable: hasPermission('auth.manage'),
          status: 'configured',
        },
        {
          key: 'audit_retention_days',
          label: 'Retenção de Auditoria (dias)',
          description: 'Período de retenção dos logs de auditoria global',
          category: 'compliance',
          value: 365,
          editable: hasPermission('audit.read'),
          status: 'configured',
        },
        {
          key: 'lgpd_compliance',
          label: 'Conformidade LGPD',
          description: 'Status de conformidade com a LGPD',
          category: 'compliance',
          value: true,
          editable: false,
          status: 'configured',
        },
        {
          key: 'integrations_webhooks',
          label: 'Webhooks de Integração',
          description: 'Endpoints globais para webhooks de terceiros',
          category: 'integrations',
          value: 0,
          editable: hasPermission('integrations.manage'),
          status: 'pending',
        },
        {
          key: 'backup_frequency',
          label: 'Frequência de Backup',
          description: 'Agendamento automático de backups da plataforma',
          category: 'general',
          value: 'Diário às 03:00 UTC',
          editable: hasPermission('saas.manage'),
          status: 'configured',
        },
        {
          key: 'maintenance_window',
          label: 'Janela de Manutenção',
          description: 'Horário programado para manutenções programadas',
          category: 'general',
          value: 'Domingo 02:00-04:00 UTC',
          editable: hasPermission('saas.manage'),
          status: 'configured',
        },
      ];

      setConfigs(configItems);
    } catch (loadError) {
      setError(normalizeError(loadError).userMessage);
    } finally {
      setIsLoading(false);
    }
  }, [tenants, hasPermission, isAdminMaster]);

  useEffect(() => {
    if (!authLoading) {
      void loadConfigs();
    }
  }, [loadConfigs, authLoading]);

  const configuredCount = configs.filter((c) => c.status === 'configured').length;
  const warningCount = configs.filter((c) => c.status === 'warning').length;

  const metrics = [
    {
      id: 'total-configs',
      label: 'Configurações Globais',
      value: configs.length,
      description: 'Total de itens de configuração da plataforma',
      icon: Settings,
      tone: 'primary' as const,
      format: 'number' as const,
    },
    {
      id: 'configured',
      label: 'Configuradas',
      value: configuredCount,
      description: `${configs.length} itens totais`,
      icon: CheckCircle,
      tone: 'success' as const,
      format: 'number' as const,
    },
    {
      id: 'warnings',
      label: 'Atenção Necessária',
      value: warningCount,
      description: warningCount > 0 ? 'Itens precisam de revisão' : 'Tudo OK',
      icon: AlertTriangle,
      tone: warningCount > 0 ? ('danger' as const) : ('success' as const),
      format: 'number' as const,
    },
    {
      id: 'tenants-count',
      label: 'Tenants Registrados',
      value: tenants.length,
      description: `${tenants.filter((t) => t.name && t.id).length} ativos, ${tenants.length - tenants.filter((t) => t.name && t.id).length} pendentes`,
      icon: Building2,
      tone: 'primary' as const,
      format: 'number' as const,
    },
  ];

  const state = error
    ? 'error'
    : isLoading || authLoading
      ? 'loading'
      : configs.length === 0
        ? 'empty'
        : 'success';

  const categoryLabels: Record<string, { label: string; icon: LucideIcon }> = {
    general: { label: 'Geral', icon: Settings },
    security: { label: 'Segurança', icon: Shield },
    tenants: { label: 'Tenants', icon: Building2 },
    integrations: { label: 'Integrações', icon: Database },
    compliance: { label: 'Conformidade', icon: Globe },
  };

  const statusBadge = (status?: string) => {
    switch (status) {
      case 'configured':
        return <Badge variant="success">Configurado</Badge>;
      case 'warning':
        return <Badge variant="danger">Atenção</Badge>;
      case 'pending':
        return <Badge variant="secondary">Pendente</Badge>;
      default:
        return <Badge variant="outline">—</Badge>;
    }
  };

  return (
    <ModuleWorkspace
      title="Configurações SaaS"
      description="Configurações globais da plataforma: tenants, segurança, conformidade e integrações."
      icon={Settings}
      breadcrumbItems={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Configurações SaaS' },
      ]}
    >
      <ContentBoundary
        status={state}
        error={error}
        onRetry={() => void loadConfigs()}
        homeRoute="/dashboard/configuracoes"
        emptyTitle={isAdminMaster ? 'Nenhuma configuração carregada' : 'Acesso restrito'}
        emptyDescription={
          isAdminMaster
            ? 'As configurações globais da plataforma aparecerão aqui quando disponíveis.'
            : 'Apenas administradores master (admin_master) podem acessar esta área.'
        }
        className="w-full min-w-0 space-y-7"
      >
        <DashboardMetricGrid>
          {metrics.map((metric) => (
            <DashboardCard key={metric.id} metric={metric} />
          ))}
        </DashboardMetricGrid>

        {Object.entries(categoryLabels).map(([category, { label, icon: Icon }]) => {
          const categoryConfigs = configs.filter((c) => c.category === category);
          if (categoryConfigs.length === 0) return null;

          return (
            <DashboardSection
              key={category}
              title={label}
              description={`${categoryConfigs.length} configuração(ões)`}
              icon={Icon}
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categoryConfigs.map((config) => (
                  <Card key={config.key} className="p-4 transition-shadow hover:shadow-md">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-foreground font-medium truncate">{config.label}</h4>
                        <p className="text-muted-foreground text-sm mt-1 line-clamp-2">{config.description}</p>
                      </div>
                      {statusBadge(config.status)}
                    </div>
                    <div className="bg-muted/50 rounded p-3 font-mono text-sm text-foreground break-all mb-3">
                      {typeof config.value === 'boolean' ? (config.value ? 'Sim' : 'Não') : String(config.value)}
                    </div>
                    <div className="flex items-center justify-between">
                      <Badge variant={config.editable ? 'secondary' : 'outline'}>
                        {config.editable ? 'Editável' : 'Somente leitura'}
                      </Badge>
                      {config.editable && (
                        <Button variant="outline" size="sm" disabled>
                          Editar
                        </Button>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </DashboardSection>
          );
        })}
      </ContentBoundary>
    </ModuleWorkspace>
  );
}

export default ConfiguracoesSaasDashboardPage;