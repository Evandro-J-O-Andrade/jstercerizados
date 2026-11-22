import type { ModuleRoute } from '@/platform/router/types';
import { lazy } from 'react';
import { PREFERENCIAS_PERMISSIONS } from '../permissions';

const PreferenciasDashboardPage = lazy(() =>
  import('../dashboard').then((m) => ({
    default: m.PreferenciasDashboardPage,
  })),
);

export const preferenciasRoutes: ModuleRoute[] = [
  {
    path: '',
    label: 'Preferências',
    element: PreferenciasDashboardPage,
    requiredPermissions: [PREFERENCIAS_PERMISSIONS.read],
    icon: 'Sliders',
    implementationStatus: 'implemented',
  },
];