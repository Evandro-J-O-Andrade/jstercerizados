import type { CellContract, CellRoute } from '@/core/types';
import { funcionariosRoutes } from './routes';
import { FUNCIONARIOS_PERMISSIONS } from './permissions';

const funcionariosCellRoutes: CellRoute[] = funcionariosRoutes.map((route) => ({
  path: route.path,
  label: route.label,
  requiredPermissions: route.requiredPermissions,
  icon: route.icon,
  children: route.children,
  implementationStatus: route.implementationStatus,
}));

/**
 * Contrato da célula Funcionários — 27ª célula (CHECK BOULER 24H).
 *
 * Decisão arquitetural (2026-11-14, proprietário): a experiência do colaborador
 * é célula própria, independente do RH administrativo. O RH continua dono de
 * admissão, contratos, documentos e movimentações; esta célula é o
 * autoatendimento, com a mesma forma canônica das demais células
 * (`cellContract` + `manifest` + `layout` + `FuncionariosContainer` +
 * `FuncionariosContext` + `FuncionariosSidebar` + `DashboardFuncionarios`).
 *
 * - `category: 'funcionarios'`: campo livre (string) no contrato; identifica a
 *   célula operacional, como `candidato` faz.
 * - `homeRoute: '/dashboard/funcionarios/painel'`: a célula é montada como
 *   `path="funcionarios/*"` (regra canônica: toda célula com rotas em
 *   `module-routes.ts` é montada como sub-árvore `<id>/*`).
 *   `/dashboard/funcionarios` e `/dashboard/funcionarios/:id` continuam
 *   pertencendo às páginas administrativas legadas
 *   (`src/pages/dashboard/Funcionarios.tsx` e `FuncionarioDetalhe.tsx`), que são
 *   referenciadas por `ModuleRegistry.ts` e `DashboardRh.tsx`. Por isso a home
 *   desta célula é a sub-rota estática `painel` (estática vence `:id` no ranking
 *   do React Router, então não há sombra).
 * - `layout.skipLayout = false`: usa o shell SaaS compartilhado (mesmo padrão de
 *   `rh` e `recrutamento`); o `FuncionariosLayout` é a fronteira de CONTEÚDO da
 *   célula, não um segundo shell.
 * - `permissions`: apenas códigos reais de `public.permissions` (ver
 *   `./permissions`). Nenhuma permissão administrativa de RH é concedida.
 * - O isolamento de dados é responsabilidade da RLS, não deste contrato.
 */
export const funcionariosCellContract: CellContract = {
  id: 'funcionarios',
  name: 'Funcionários',
  version: '1.0.0',
  description:
    'Célula do colaborador (autoatendimento): acesso aos próprios dados, documentos, contrato e jornada, isolado por titularidade.',
  category: 'funcionarios',
  domain: 'tenant',
  scope: 'tenant',
  lifecycle: { status: 'active', health: 'healthy' },
  homeRoute: '/dashboard/funcionarios/painel',
  routes: funcionariosCellRoutes,
  layout: { skipLayout: false },
  navigation: { sidebar: true, label: 'Funcionários', icon: 'UserRound' },
  permissions: Object.values(FUNCIONARIOS_PERMISSIONS),
  enabled: true,
};