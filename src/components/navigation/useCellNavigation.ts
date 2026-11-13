import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { useAccount } from '@/contexts/AccountContext';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import { getPermissionKey } from '@/utils/rbac-normalize';
import { MODULE_PERMISSION_MAP } from '@/core/permissions/modulePermissionMap';
import { toCandidatoSidebarEntries } from '@/modules/candidato/navigation/candidatoSidebarEntries';
import { CANDIDATO_CELL_BASE } from '@/modules/candidato/navigation/buildCandidatoNavigation';
import {
  getCellNavigation,
  getCellSidebarEntries,
  isPathInside,
  resolveNavigationCell,
  type NavCell,
  type NavEntry,
} from './cell-navigation-model';

export interface CellNavigationSnapshot {
  cells: NavCell[];
  activeCell: NavCell | null;
  entries: NavEntry[];
  isMaster: boolean;
  masterHome: string;
}

/** Célula Candidato no registro do CORE (contrato canônico). */
const CANDIDATO_CELL_ID = 'candidato';

export function useCellNavigation(): CellNavigationSnapshot {
  const { activePermissions, identity, effectiveScopes, activeTenantId } = useAccount();
  const { pathname } = useLocation();
  return useMemo(() => {
    // Contexto de conta pode estar em hidratação parcial (ex.: testes e
    // primeiras renderizações). Normalizamos para arrays/booleanos seguros para
    // que a navegação nunca quebre por campo ausente.
    const permissions = activePermissions ?? [];
    const scopes = effectiveScopes ?? [];
    const isAdminMaster = Boolean(identity?.isAdminMaster);
    const grants = new Set(permissions.map(getPermissionKey).filter(Boolean));
    const registeredCells = cellRegistry.getEnabled().map((entry) => entry.cell);
    const cells = getCellNavigation(
      registeredCells,
      scopes,
      grants,
      isAdminMaster,
      Boolean(activeTenantId),
    );

    /**
     * CÉLULA CANDIDATO — navegação pessoal.
     *
     * O Candidato é célula de primeira classe do SaaS e NÃO entra no catálogo
     * global como destino administrativo (esse destino, para o Admin Master,
     * continua sendo `/dashboard/admin-master/candidatos`, resolvido por
     * `MASTER_ADMIN_DESTINATIONS`). Por isso a resolução da célula ativa acontece
     * aqui, direto do registro, somente quando a URL está dentro da base pessoal
     * `/dashboard/candidato`.
     *
     * A autorização continua no porteiro (`ProtectedRoute`/guards) e no banco
     * (RBAC/RLS); a sidebar apenas reflete o contrato, exigindo TODAS as
     * permissões declaradas por rota (`isCandidatoRouteAuthorized`).
     */
    const candidatoCell =
      isPathInside(pathname, CANDIDATO_CELL_BASE)
        ? registeredCells.find((cell) => cell.id === CANDIDATO_CELL_ID) ?? null
        : null;

    if (candidatoCell) {
      const personalGate = MODULE_PERMISSION_MAP[CANDIDATO_CELL_ID];
      const hasPersonalAccess = !personalGate || grants.has(personalGate);
      return {
        cells,
        activeCell: candidatoCell,
        entries: hasPersonalAccess
          ? toCandidatoSidebarEntries(candidatoCell.routes, permissions)
          : [],
        isMaster: isAdminMaster,
        masterHome: isAdminMaster ? '/dashboard/admin-master' : '/dashboard/modulos',
      };
    }

    const activeCell = resolveNavigationCell(pathname, cells);
    return {
      cells,
      activeCell,
      entries: activeCell ? getCellSidebarEntries(activeCell, grants) : [],
      isMaster: isAdminMaster,
      masterHome: isAdminMaster ? '/dashboard/admin-master' : '/dashboard/modulos',
    };
  }, [activePermissions, identity?.isAdminMaster, effectiveScopes, activeTenantId, pathname]);
}