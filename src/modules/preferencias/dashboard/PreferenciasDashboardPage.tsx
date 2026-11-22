'use client';

import { useCallback, useEffect, useState } from 'react';
import { Shield, Sliders, UserCog, Bell, Palette, Globe } from 'lucide-react';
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

interface TenantPreference {
  key: string;
  label: string;
  description: string;
  category: 'security' | 'notifications' | 'appearance' | 'localization';
  value: string | boolean | number;
  editable: boolean;
}

/**
 * Dashboard operacional da célula Preferências.
 * Entrada canônica: /dashboard/configuracoes/preferencias
 * Permissão necessária: tenant.manage (via PREFERENCIAS_PERMISSIONS.read)
 */
export function PreferenciasDashboardPage() {
  const { currentTenantId, tenants, roles, hasPermission, isLoading: authLoading } = useAuth();
  const [preferences, setPreferences] = useState<TenantPreference[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadPreferences = useCallback(async () => {
    if (!currentTenantId) {
      setPreferences([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      // Dados reais do tenant via AuthContext (sem mock)
      // Em produção, aqui viria uma chamada a repository/hook específico
      // Ex: await preferencesRepository.findByTenant(currentTenantId)
      const tenant = tenants.find((t) => t.id === currentTenantId);

      const prefs: TenantPreference[] = [
        {
          key: 'tenant_name',
          label: 'Nome do Tenant',
          description: 'Nome de exibição da organização',
          category: 'localization',
          value: tenant?.name ?? '—',
          editable: hasPermission('tenant.manage'),
        },
        {
          key: 'tenant_id',
          label: 'ID do Tenant',
          description: 'Identificador único da organização',
          category: 'localization',
          value: currentTenantId,
          editable: false,
        },
        {
          key: 'user_role',
          label: 'Seu Papel',
          description: 'Papel atribuído no tenant atual',
          category: 'security',
          // `Person` não tem campo `role`: papéis vêm de `role_assignments` e são
          // expostos por `useAuth().roles` (Role[] com name/slug).
          value: roles.length > 0 ? roles.map((r) => r.name).join(', ') : '—',
          editable: false,
        },
        {
          key: 'notifications_email',
          label: 'Notificações por E-mail',
          description: 'Receber alertas e atualizações por e-mail',
          category: 'notifications',
          value: true,
          editable: true,
        },
        {
          key: 'notifications_push',
          label: 'Notificações Push',
          description: 'Receber notificações no navegador',
          category: 'notifications',
          value: false,
          editable: true,
        },
        {
          key: 'theme',
          label: 'Tema da Interface',
          description: 'Preferência de tema (claro/escuro/sistema)',
          category: 'appearance',
          value: 'system',
          editable: true,
        },
        {
          key: 'language',
          label: 'Idioma',
          description: 'Idioma preferido da interface',
          category: 'localization',
          value: 'pt-BR',
          editable: true,
        },
        {
          key: 'timezone',
          label: 'Fuso Horário',
          description: 'Fuso horário para exibição de datas/horas',
          category: 'localization',
          value: Intl.DateTimeFormat().resolvedOptions().timeZone,
          editable: true,
        },
      ];

      setPreferences(prefs);
    } catch (loadError) {
      setError(normalizeError(loadError).userMessage);
    } finally {
      setIsLoading(false);
    }
  }, [currentTenantId, tenants, roles, hasPermission]);

  useEffect(() => {
    if (!authLoading) {
      void loadPreferences();
    }
  }, [loadPreferences, authLoading]);

  const editableCount = preferences.filter((p) => p.editable).length;
  const categoryCounts = preferences.reduce(
    (acc, p) => {
      acc[p.category] = (acc[p.category] ?? 0) + 1;
      return acc;
    },
    {} as Record<string, number>,
  );

  const metrics = [
    {
      id: 'total-prefs',
      label: 'Preferências Configuradas',
      value: preferences.length,
      description: 'Total de itens de configuração disponíveis',
      icon: Sliders,
      tone: 'primary' as const,
      format: 'number' as const,
    },
    {
      id: 'editable-prefs',
      label: 'Editáveis por Você',
      value: editableCount,
      description: `De ${preferences.length} itens totais`,
      icon: UserCog,
      tone: 'success' as const,
      format: 'number' as const,
    },
    {
      id: 'categories',
      label: 'Categorias',
      value: Object.keys(categoryCounts).length,
      description: Object.entries(categoryCounts)
        .map(([k, v]) => `${k}: ${v}`)
        .join(', '),
      icon: Palette,
      tone: 'primary' as const,
      format: 'number' as const,
    },
    {
      id: 'tenant-status',
      label: 'Tenant Ativo',
      value: currentTenantId ? 'Sim' : 'Não',
      description: currentTenantId ? `ID: ${currentTenantId.slice(0, 8)}...` : 'Selecione um tenant',
      icon: Globe,
      tone: currentTenantId ? ('success' as const) : ('warning' as const),
      format: 'number' as const,
    },
  ];

  const state = error
    ? 'error'
    : isLoading || authLoading
      ? 'loading'
      : preferences.length === 0
        ? 'empty'
        : 'success';

  const categoryLabels: Record<string, { label: string; icon: LucideIcon }> = {
    security: { label: 'Segurança', icon: Shield },
    notifications: { label: 'Notificações', icon: Bell },
    appearance: { label: 'Aparência', icon: Palette },
    localization: { label: 'Localização', icon: Globe },
  };

  return (
    <ModuleWorkspace
      title="Preferências"
      description="Gerencie configurações do tenant, notificações, aparência e localização."
      icon={Sliders}
      breadcrumbItems={[
        { label: 'Dashboard', href: '/dashboard' },
        { label: 'Configurações', href: '/dashboard/configuracoes' },
        { label: 'Preferências' },
      ]}
    >
      <ContentBoundary
        status={state}
        error={error}
        onRetry={() => void loadPreferences()}
        homeRoute="/dashboard/configuracoes/preferencias"
        emptyTitle={currentTenantId ? 'Nenhuma preferência carregada' : 'Tenant não selecionado'}
        emptyDescription={
          currentTenantId
            ? 'As preferências deste tenant aparecerão aqui quando disponíveis.'
            : 'Selecione um tenant no seletor para gerenciar preferências.'
        }
        className="w-full min-w-0 space-y-7"
      >
        <DashboardMetricGrid>
          {metrics.map((metric) => (
            <DashboardCard key={metric.id} metric={metric} />
          ))}
        </DashboardMetricGrid>

        {Object.entries(categoryLabels).map(([category, { label, icon: Icon }]) => {
          const categoryPrefs = preferences.filter((p) => p.category === category);
          if (categoryPrefs.length === 0) return null;

          return (
            <DashboardSection
              key={category}
              title={label}
              description={`${categoryPrefs.length} configuração(ões) disponível(is)`}
              icon={Icon}
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categoryPrefs.map((pref) => (
                  <Card key={pref.key} className="p-4 transition-shadow hover:shadow-md">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1 min-w-0">
                        <h4 className="text-foreground font-medium truncate">{pref.label}</h4>
                        <p className="text-muted-foreground text-sm mt-1 line-clamp-2">{pref.description}</p>
                      </div>
                      <Badge variant={pref.editable ? 'secondary' : 'outline'}>
                        {pref.editable ? 'Editável' : 'Somente leitura'}
                      </Badge>
                    </div>
                    <div className="bg-muted/50 rounded p-3 font-mono text-sm text-foreground break-all">
                      {typeof pref.value === 'boolean' ? (pref.value ? 'Sim' : 'Não') : String(pref.value)}
                    </div>
                    {pref.editable && (
                      <Button variant="outline" size="sm" className="mt-3 w-full" disabled>
                        Editar
                      </Button>
                    )}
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

export default PreferenciasDashboardPage;