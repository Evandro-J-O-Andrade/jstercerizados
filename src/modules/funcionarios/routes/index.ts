/**
 * Rotas da célula Funcionários (autoatendimento do colaborador).
 *
 * Base de montagem: `/dashboard/funcionarios` (a célula é montada no App.tsx
 * como `path="funcionarios/*"`, regra canônica de toda célula com rotas em
 * `module-routes.ts`).
 *
 * POR QUE a home é a sub-rota `painel` e não a raiz:
 * `/dashboard/funcionarios` já é a página administrativa
 * `src/pages/dashboard/Funcionarios.tsx` (CRUD de colaboradores do RH) e
 * `/dashboard/funcionarios/:id` é a `FuncionarioDetalhe`; ambas são referenciadas
 * por `ModuleRegistry.ts` e `DashboardRh.tsx`. Ocupar a raiz faria a home do
 * colaborador renderizar o CRUD de RH. `painel` é estática e vence `:id` no
 * ranking de rotas do React Router, portanto as rotas legadas seguem funcionando.
 *
 * O provider da célula é montado em `FuncionariosLayout`, que envolve cada
 * elemento (ver `./with-layout`) — assim toda tela compartilha a mesma carga do
 * vínculo funcional.
 *
 * PERMISSÕES: cada rota declara o código REAL de `public.permissions` que
 * libera sua entrada. A linha visível continua restrita ao próprio colaborador
 * pela RLS; a permissão não concede acesso a dados de terceiros.
 *
 * ATENÇÃO: este arquivo deve permanecer `.ts` (sem JSX). O caminho
 * `@/modules/funcionarios/routes` já está no grafo do Vite; renomeá-lo para
 * `.tsx` faz o servidor dev solicitar `.../routes/index.ts` e receber 404.
 */

import { lazy } from 'react';
import type { ModuleRoute } from '@/platform/router/types';
import { FUNCIONARIOS_PERMISSIONS } from '@/modules/funcionarios/permissions';
import { withLayout } from './with-layout';

const DashboardFuncionarios = lazy(
  () => import('@/modules/funcionarios/DashboardFuncionarios'),
);
const MeuDadosPage = lazy(() => import('@/modules/funcionarios/pages/MeuDadosPage'));
const MeusDocumentosPage = lazy(
  () => import('@/modules/funcionarios/pages/MeusDocumentosPage'),
);
const MeuContratoPage = lazy(
  () => import('@/modules/funcionarios/pages/MeuContratoPage'),
);
const MeuHistoricoPage = lazy(
  () => import('@/modules/funcionarios/pages/MeuHistoricoPage'),
);

export const funcionariosRoutes: ModuleRoute[] = [
  {
    path: 'painel',
    label: 'Meu painel',
    icon: 'LayoutDashboard',
    element: withLayout(DashboardFuncionarios),
    requiredPermissions: [FUNCIONARIOS_PERMISSIONS.cellAccess],
    implementationStatus: 'implemented',
  },
  {
    path: 'dados',
    label: 'Meus dados',
    icon: 'IdCard',
    element: withLayout(MeuDadosPage),
    requiredPermissions: [FUNCIONARIOS_PERMISSIONS.accountRead],
    implementationStatus: 'implemented',
  },
  {
    path: 'documentos',
    label: 'Meus documentos',
    icon: 'FolderCheck',
    element: withLayout(MeusDocumentosPage),
    requiredPermissions: [FUNCIONARIOS_PERMISSIONS.documentsRead],
    implementationStatus: 'implemented',
  },
  {
    path: 'contrato',
    label: 'Meu contrato',
    icon: 'FileSignature',
    element: withLayout(MeuContratoPage),
    requiredPermissions: [FUNCIONARIOS_PERMISSIONS.contractsRead],
    implementationStatus: 'implemented',
  },
  {
    path: 'historico',
    label: 'Minha jornada',
    icon: 'Route',
    element: withLayout(MeuHistoricoPage),
    requiredPermissions: [FUNCIONARIOS_PERMISSIONS.cellAccess],
    implementationStatus: 'implemented',
  },
];