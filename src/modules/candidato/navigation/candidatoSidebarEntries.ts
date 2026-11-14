/**
 * Adaptador entre a navegação agrupada do Candidato e o modelo de entradas da
 * sidebar canônica (`NavEntry`).
 *
 * POR QUE ESTE ARQUIVO EXISTE
 *
 * A sidebar única (`ContextualCellSidebar`) renderiza `NavEntry[]` agrupados por
 * seção. O Candidato, porém, tem contrato próprio de agrupamento em cinco grupos
 * editoriais (Visão Geral, Oportunidades, Minha Carreira, Documentos, Minha
 * Conta). Este adaptador traduz os grupos da célula em seções da sidebar sem que
 * a sidebar precise conhecer a célula, e sem duplicar a lógica de autorização —
 * quem decide é `isCandidatoRouteAuthorized` (exige TODAS as permissões).
 *
 * É uma FUNÇÃO PURA: não conhece React, Supabase nem navegação.
 */
import type { NavEntry, NavGroup } from '@/components/navigation/cell-navigation-model';
import type { Permission } from '@/types/auth';
import { buildCandidatoNavigation, type CandidatoNavGroupKey, type CandidatoNavRoute } from './buildCandidatoNavigation';

/**
 * Mapeamento grupo editorial -> grupo estrutural da sidebar.
 *
 * `Visão Geral` é a única seção de visão geral; todo o restante é navegação de
 * recurso. Não há grupo `action`: as rotas da célula são destinos de tela, não
 * operações destrutivas isoladas.
 */
const GRUPO_ESTRUTURAL: Readonly<Record<CandidatoNavGroupKey, NavGroup>> = {
  'visao-geral': 'overview',
  oportunidades: 'resource',
  carreira: 'resource',
  documentos: 'resource',
  conta: 'resource',
};

/**
 * Converte as rotas do contrato Candidato em entradas navegáveis da sidebar.
 *
 * @param routes      rotas do contrato (`CandidatoRoutes` / `cellContract.routes`).
 * @param permissions permissões efetivas da identidade autenticada.
 * @returns entradas já filtradas por autorização; grupos vazios não geram seção.
 */
export function toCandidatoSidebarEntries(
  routes: readonly CandidatoNavRoute[],
  permissions: readonly Permission[],
): NavEntry[] {
  const grupos = buildCandidatoNavigation(routes, permissions);

  return grupos.flatMap((grupo) =>
    grupo.items.map((item) => ({
      path: item.href,
      label: item.label,
      icon: item.icon,
      group: GRUPO_ESTRUTURAL[grupo.key],
      permissionKeys: item.requiredPermissions,
      // Rótulo editorial do grupo: é o que a sidebar exibe como título da seção.
      section: grupo.label,
    })),
  );
}