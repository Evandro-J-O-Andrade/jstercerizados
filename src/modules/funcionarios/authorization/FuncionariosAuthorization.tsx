/**
 * Autorização da célula Funcionários (autoatendimento do colaborador).
 *
 * Esta camada responde "o usuário autenticado pode ver esta recurso?" usando
 * exclusivamente códigos de permissão que existem em `public.permissions`.
 * Ela NÃO concede privilégio e NÃO substitui a RLS: a permissão libera a
 * entrada na célula; a linha visível continua restrita ao próprio colaborador
 * pela política de banco.
 */

import { useMemo } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import {
  FUNCIONARIOS_PERMISSIONS,
  type FuncionariosPermissionKey,
} from '../permissions';

export interface FuncionariosFeatureAccess {
  /** Entrada na célula e leitura dos indicadores do painel. */
  painel: { read: boolean };
  /** Meus dados cadastrais. */
  dados: { read: boolean; update: boolean };
  /** Meus documentos. */
  documentos: { read: boolean };
  /** Meu contrato de trabalho. */
  contrato: { read: boolean };
  /** Minha jornada funcional (histórico de situação). */
  historico: { read: boolean };
}

/**
 * Mapa de acesso por recurso da célula.
 *
 * `painel.read` usa `employees.read` (a permissão de entrada da célula): sem ela
 * o colaborador não vê sequer o próprio vínculo.
 */
export function useFuncionariosAuthorization(): FuncionariosFeatureAccess {
  const { hasPermission } = useAuth();

  return useMemo(
    () => ({
      painel: {
        read: hasPermission(FUNCIONARIOS_PERMISSIONS.cellAccess),
      },
      dados: {
        read: hasPermission(FUNCIONARIOS_PERMISSIONS.accountRead),
        update: hasPermission(FUNCIONARIOS_PERMISSIONS.accountUpdate),
      },
      documentos: {
        read: hasPermission(FUNCIONARIOS_PERMISSIONS.documentsRead),
      },
      contrato: {
        read: hasPermission(FUNCIONARIOS_PERMISSIONS.contractsRead),
      },
      historico: {
        read: hasPermission(FUNCIONARIOS_PERMISSIONS.cellAccess),
      },
    }),
    [hasPermission],
  );
}

/** Verifica uma única permissão da célula pela CHAVE de FUNCIONARIOS_PERMISSIONS. */
export function useFuncionariosCan(permissionKey: FuncionariosPermissionKey): boolean {
  const { hasPermission } = useAuth();
  return hasPermission(FUNCIONARIOS_PERMISSIONS[permissionKey]);
}

/** `true` quando o usuário possui TODAS as permissões informadas. */
export function useFuncionariosCanAll(
  ...permissionKeys: FuncionariosPermissionKey[]
): boolean {
  const { hasPermission } = useAuth();
  return permissionKeys.every((key) => hasPermission(FUNCIONARIOS_PERMISSIONS[key]));
}

/** `true` quando o usuário possui PELO MENOS UMA das permissões informadas. */
export function useFuncionariosCanAny(
  ...permissionKeys: FuncionariosPermissionKey[]
): boolean {
  const { hasPermission } = useAuth();
  return permissionKeys.some((key) => hasPermission(FUNCIONARIOS_PERMISSIONS[key]));
}