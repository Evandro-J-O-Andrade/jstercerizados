import type { ModuleRoute } from '@/platform/router/types';
import IntegracoesDashboardPage from '../pages/IntegracoesDashboardPage';
import IntegracoesConexoesPage from '../pages/IntegracoesConexoesPage';
import IntegracoesEventosPage from '../pages/IntegracoesEventosPage';
import IntegracoesWebhooksPage from '../pages/IntegracoesWebhooksPage';
import IntegracoesExecucoesPage from '../pages/IntegracoesExecucoesPage';
import IntegracoesAutomacoesPage from '../pages/IntegracoesAutomacoesPage';
import IntegracoesIaPage from '../pages/IntegracoesIaPage';
import IntegracoesEmailPage from '../pages/IntegracoesEmailPage';
import { INTEGRACOES_PERMISSIONS } from '../permissions';

/**
 * Rotas canônicas da célula Integrações.
 * Todas exigem a permissão real `integrations.manage` (gate do CellRegistry e
 * do MODULE_PERMISSION_MAP). Não há rota fictícia nem permissão inventada.
 */
export const integracoesRoutes: ModuleRoute[] = [
  {
    path: '',
    label: 'Painel de Integrações',
    icon: 'LayoutDashboard',
    element: IntegracoesDashboardPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'conexoes',
    label: 'Conexões',
    icon: 'Plug',
    element: IntegracoesConexoesPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'eventos',
    label: 'Eventos e falhas',
    icon: 'Inbox',
    element: IntegracoesEventosPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'webhooks',
    label: 'Webhooks',
    icon: 'Webhook',
    element: IntegracoesWebhooksPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'execucoes',
    label: 'Execuções',
    icon: 'RefreshCw',
    element: IntegracoesExecucoesPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'automacoes',
    label: 'Automações',
    icon: 'Workflow',
    element: IntegracoesAutomacoesPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'ia',
    label: 'IA',
    icon: 'Bot',
    element: IntegracoesIaPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
  {
    path: 'email',
    label: 'E-mail',
    icon: 'Mail',
    element: IntegracoesEmailPage,
    requiredPermissions: [INTEGRACOES_PERMISSIONS.read],
    implementationStatus: 'implemented',
  },
];