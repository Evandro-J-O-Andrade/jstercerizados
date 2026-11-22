import type { ModuleRoute } from '@/platform/router/types';
import { lazy } from 'react';
import { CONFIGURACOES_SAAS_PERMISSIONS } from '../permissions';

const ConfiguracoesSaasDashboardPage = lazy(() =>
  import('../dashboard').then((m) => ({
    default: m.ConfiguracoesSaasDashboardPage,
  })),
);

export const configuracoesSaasRoutes: ModuleRoute[] = [
  {
    path: '',
    label: 'Configurações SaaS',
    element: ConfiguracoesSaasDashboardPage,
    requiredPermissions: [CONFIGURACOES_SAAS_PERMISSIONS.read],
    icon: 'Settings',
    implementationStatus: 'implemented',
  },
];