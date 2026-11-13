import type { CellContract, CellRoute } from '@/core/types';
import { CandidatoRoutes } from './CandidatoRoutes';
import { CANDIDATO_PERMISSIONS } from './permissions';

/**
 * Rotas da célula Candidato expostas ao CORE/registry.
 * Mantém path relativo para funcionar sob a base canônica `/dashboard/candidato`
 * (ModuleRouter resolve em relação a moduleRouteBase).
 */
const candidatoCellRoutes: CellRoute[] = CandidatoRoutes.map((route) => ({
  path: route.path,
  label: route.label,
  requiredPermissions: route.requiredPermissions,
  icon: route.icon,
  children: route.children,
  implementationStatus: route.implementationStatus,
}));

/**
 * Contrato da célula Candidato (arquitetura CHECK BOULER 24H).
 *
 * Decisão arquitetural: o antigo Portal do Candidato deixa de existir como
 * sistema paralelo e passa a ser célula de primeira classe integrada ao CORE,
 * Dispatcher Master, Policy Engine e ao shell SaaS compartilhado.
 *
 * - homeRoute canônico: `/dashboard/candidato` (funcionalidades em
 *   `/dashboard/candidato/<funcionalidade>`). `/candidato/*` permanece apenas
 *   como redirecionamento de compatibilidade, sem renderizar portal legado.
 * - category: `SaaSCellContract.category` é `string` opcional (src/core/types.ts).
 *   Usa-se `'candidato'` para identificar a célula operacional (não mais portal
 *   isolado `portal`), alinhado à identidade do domínio.
 * - layout.skipLayout=false: a célula deve usar o shell SaaS compartilhado.
 *   Evidência: células operacionais em dashboard declaram skipLayout=false
 *   (ex.: src/modules/rh/cellContract.ts, src/modules/servicos/cellContract.ts,
 *   src/modules/recrutamento/cellContract.ts) e o gate do registry aceita layout
 *   ou navegação próprios (CellRegistryContract: "skipLayout explícito" válido;
 *   aqui declaramos layout compartilhado/navegação). A montagem final no App.tsx
 *   definirá o ModuleRouter sem skipLayout sob `/dashboard/candidato/*`.
 * - Permissões: códigos reais do banco (public.permissions), sem inventar.
 */
export const candidatoCellContract: CellContract = {
  id: 'candidato',
  name: 'Candidato',
  version: '2.0.0',
  description:
    'Célula do candidato integrada ao SaaS: cadastro, currículo, candidaturas e acompanhamento de processos seletivos.',
  // Campo livre (string) no contrato; valor operacional da célula, não container portal.
  category: 'candidato',
  domain: 'tenant',
  scope: 'tenant',
  lifecycle: { status: 'active', health: 'healthy' },
  // Rota canônica da célula no shell SaaS compartilhado.
  homeRoute: '/dashboard/candidato',

  routes: candidatoCellRoutes,
  // Shell compartilhado (não pular layout do dashboard/admin).
  layout: { skipLayout: false },
  navigation: { sidebar: true, label: 'Candidato', icon: 'User' },
  permissions: Object.values(CANDIDATO_PERMISSIONS),
  enabled: true,
};
