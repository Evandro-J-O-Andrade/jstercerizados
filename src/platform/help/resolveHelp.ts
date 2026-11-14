/**
 * Resolve determinístico da ajuda contextual.
 *
 * Ordem de resolução (mais específico primeiro):
 * fieldKey > actionKey > formKey > routePattern/viewKey > cellId > general
 *
 * É uma função pura: não consulta Supabase, não retorna mocks, não vazou
 * dados sensíveis. Aplica fail-closed por permissão e escopo de tenant.
 */

import type {
  HelpEntry,
  HelpEntryBinding,
  HelpSessionContext,
} from './contracts';

/**
 * Ordem de resolução (mais específico primeiro):
 * fieldKey > actionKey > formKey > routePattern/viewKey > cellId > general
 */
export function resolveHelpEntry(
  bindings: readonly HelpEntryBinding[],
  context: HelpSessionContext,
): HelpEntry | null {
  const { permissionKeys: grants } = context;

  const candidates = bindings.filter((b) => {
    if (!b.published) return false;
    if (b.scope === 'tenant' && b.tenantId && b.tenantId !== context.tenantId) {
      return false;
    }
    if (
      b.requiredPermissionKeys.length > 0 &&
      !b.requiredPermissionKeys.some((k) => grants.includes(k))
    ) {
      return false;
    }
    if (b.locale !== context.locale) return false;
    // Só considera binding de campo se o contexto tem fieldKey ativo
    if (b.target.fieldKey && !context.fieldKey) return false;
    // Só considera binding de ação se o contexto tem actionKey ativo
    if (b.target.actionKey && !context.actionKey) return false;
    // Só considera binding de formulário se o contexto tem formKey ativo
    if (b.target.formKey && !context.formKey) return false;
    return true;
  });

  const score = (b: HelpEntryBinding): number => {
    let s = 0;
    if (b.target.fieldKey && b.target.fieldKey === context.fieldKey) s += 5;
    if (b.target.actionKey && b.target.actionKey === context.actionKey) s += 4;
    if (b.target.formKey && b.target.formKey === context.formKey) s += 3;
    if (
      b.target.routePattern &&
      b.target.routePattern === context.routePattern
    ) {
      s += 2;
    }
    if (b.target.viewKey && b.target.viewKey === context.viewKey) s += 1;
    if (b.target.cellId && b.target.cellId === context.cellId) s += 1;
    return s;
  };

  const best = candidates
    .map((b) => ({ binding: b, score: score(b) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || b.binding.priority - a.binding.priority)[0];

  return best ? best.binding.entry : null;
}
