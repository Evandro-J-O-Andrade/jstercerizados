/**
 * Permissões da célula Funcionários (autoatendimento do colaborador).
 *
 * REGRA: usar exclusivamente códigos que existem em `public.permissions`
 * (verificado em 2026-11-14 contra o projeto `okxqfyoqbhcmflpurfrw`).
 * Códigos inexistentes são negados silenciosamente por `user_has_permission`
 * e escondem a célula sem explicar o motivo.
 *
 * Códigos reais confirmados e usados aqui:
 *   - account.read / account.update ....... conta do próprio usuário
 *   - employees.read ...................... leitura de vínculo funcional
 *   - documents.read ...................... documentos
 *   - contracts.read ...................... contratos
 *   - notifications.read .................. notificações
 *
 * NÃO existem no banco (não usar): employees.self.read, employee_documents.*,
 * employee_contracts.*, calendar_events.*, employees.manage, admission.execute.
 *
 * O isolamento por titularidade NÃO vem destas permissões: vem da RLS
 * (`person_id = auth.uid()` / `auth_user_id = auth.uid()`). A permissão apenas
 * libera a entrada na célula; a linha visível continua restrita ao próprio
 * colaborador. Enquanto a RLS de auto-leitura não estiver convergida, a célula
 * não deve ser exposta a um papel amplo.
 */
export const FUNCIONARIOS_PERMISSIONS = {
  /** Entrada na célula: enxergar o próprio vínculo funcional. */
  cellAccess: 'employees.read',
  /** Meus dados cadastrais. */
  accountRead: 'account.read',
  /** Edição limitada dos próprios dados de contato. */
  accountUpdate: 'account.update',
  /** Meus documentos. */
  documentsRead: 'documents.read',
  /** Meus contratos. */
  contractsRead: 'contracts.read',
  /** Minhas notificações. */
  notificationsRead: 'notifications.read',
} as const;

export type FuncionariosPermission =
  (typeof FUNCIONARIOS_PERMISSIONS)[keyof typeof FUNCIONARIOS_PERMISSIONS];

export type FuncionariosPermissionKey = keyof typeof FUNCIONARIOS_PERMISSIONS;

/**
 * Agrupa permissões por papel a partir das CHAVES de FUNCIONARIOS_PERMISSIONS.
 * Converte chave -> código real (`cellAccess` -> `employees.read`), que é o que
 * o RBAC do banco reconhece.
 */
const perm = <T extends FuncionariosPermissionKey>(
  ...keys: T[]
): FuncionariosPermission[] => keys.map((key) => FUNCIONARIOS_PERMISSIONS[key]);

/**
 * Papel do colaborador (autoatendimento).
 *
 * Não concede nenhuma permissão administrativa de RH: sem `employees.create`,
 * `employees.update`, `employees.delete`, `people.*` ou `candidates.*`.
 */
export const FUNCIONARIO_ROLE_PERMISSIONS = {
  funcionario: perm(
    'cellAccess',
    'accountRead',
    'accountUpdate',
    'documentsRead',
    'contractsRead',
    'notificationsRead',
  ),
} as const;

/** Papel de RH que enxerga e convida colaboradores (reaproveita códigos reais). */
export const FUNCIONARIOS_ADMIN_ROLE_PERMISSIONS = {
  rh_manager: perm('cellAccess', 'accountRead', 'documentsRead', 'contractsRead'),
} as const;