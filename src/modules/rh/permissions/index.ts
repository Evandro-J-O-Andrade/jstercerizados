export const RH_PERMISSIONS = {
  // People (Pessoas)
  peopleRead: 'people.read',
  peopleCreate: 'people.create',
  peopleUpdate: 'people.update',
  peopleDisable: 'people.disable',
  peopleExport: 'people.export',
  peopleDelete: 'people.delete',

  // Employees (Colaboradores)
  employeesRead: 'employees.read',
  employeesCreate: 'employees.create',
  employeesUpdate: 'employees.update',
  employeesManage: 'employees.manage',
  employeesTransfer: 'employees.transfer',
  employeesPromote: 'employees.promote',
  employeesLeave: 'employees.leave',
  employeesTerminate: 'employees.terminate',
  employeesRehire: 'employees.rehire',
  employeesExport: 'employees.export',

  // Positions (Cargos)
  positionsRead: 'positions.read',
  positionsCreate: 'positions.create',
  positionsUpdate: 'positions.update',
  positionsDelete: 'positions.delete',

  // Departments (Departamentos)
  departmentsRead: 'departments.read',
  departmentsCreate: 'departments.create',
  departmentsUpdate: 'departments.update',
  departmentsDelete: 'departments.delete',

  // Contracts (Contratos)
  contractsRead: 'contracts.read',
  contractsCreate: 'contracts.create',
  contractsUpdate: 'contracts.update',
  contractsDelete: 'contracts.delete',

  // Documents (Documentos)
  documentsRead: 'documents.read',
  documentsCreate: 'documents.create',
  documentsUpdate: 'documents.update',
  documentsDelete: 'documents.delete',
  documentsVerify: 'documents.verify',

  // Status History (Histórico de Status)
  statusHistoryRead: 'status_history.read',

  // Recruitment (Recrutamento - existentes)
  candidatesRead: 'candidates.read',
  jobsRead: 'jobs.read',
  applicationsRead: 'applications.read',
  recruitmentStageManage: 'recruitment.stage.manage',
  recruitmentRead: 'recruitment.read',

  // Admissão (Admissão Transacional)
  admissionExecute: 'admission.execute',
} as const;

export type RhPermission =
  (typeof RH_PERMISSIONS)[keyof typeof RH_PERMISSIONS];

/** Chaves de RH_PERMISSIONS (ex.: 'peopleRead'), usadas nos agrupamentos por papel. */
export type RhPermissionKey = keyof typeof RH_PERMISSIONS;

/**
 * Agrupa permissões por papel a partir das CHAVES de `RH_PERMISSIONS`.
 *
 * Antes o helper recebia chaves e a assinatura exigia valores, o que quebrava a
 * compilação. Aqui a conversão é explícita: chave -> código real de permissão
 * (`peopleRead` -> `people.read`), que é o que o RBAC do banco reconhece.
 */
const perm = <T extends RhPermissionKey>(...keys: T[]): RhPermission[] =>
  keys.map((key) => RH_PERMISSIONS[key]);

// Agrupamentos por papel
export const RH_ROLE_PERMISSIONS = {
  // RH Manager - acesso total ao módulo RH
  rh_manager: perm(
    'peopleRead',
    'peopleCreate',
    'peopleUpdate',
    'peopleDisable',
    'peopleExport',
    'peopleDelete',
    'employeesRead',
    'employeesCreate',
    'employeesUpdate',
    'employeesManage',
    'employeesTransfer',
    'employeesPromote',
    'employeesLeave',
    'employeesTerminate',
    'employeesRehire',
    'employeesExport',
    'positionsRead',
    'positionsCreate',
    'positionsUpdate',
    'positionsDelete',
    'departmentsRead',
    'departmentsCreate',
    'departmentsUpdate',
    'departmentsDelete',
    'contractsRead',
    'contractsCreate',
    'contractsUpdate',
    'contractsDelete',
    'documentsRead',
    'documentsCreate',
    'documentsUpdate',
    'documentsDelete',
    'documentsVerify',
    'statusHistoryRead',
    'candidatesRead',
    'jobsRead',
    'applicationsRead',
    'recruitmentStageManage',
    'recruitmentRead',
    'admissionExecute',
  ),

  // RH Analyst - operações de RH mas sem exclusão
  rh_analyst: perm(
    'peopleRead',
    'peopleCreate',
    'peopleUpdate',
    'peopleDisable',
    'peopleExport',
    'employeesRead',
    'employeesCreate',
    'employeesUpdate',
    'employeesTransfer',
    'employeesPromote',
    'employeesLeave',
    'employeesExport',
    'positionsRead',
    'positionsCreate',
    'positionsUpdate',
    'departmentsRead',
    'departmentsCreate',
    'departmentsUpdate',
    'contractsRead',
    'contractsCreate',
    'contractsUpdate',
    'documentsRead',
    'documentsCreate',
    'documentsUpdate',
    'documentsVerify',
    'statusHistoryRead',
    'candidatesRead',
    'jobsRead',
    'applicationsRead',
    'recruitmentRead',
    'admissionExecute',
  ),

  // Manager - gestão de equipe (apenas leitura e operações da equipe)
  manager: perm(
    'peopleRead',
    'employeesRead',
    'employeesTransfer',
    'employeesPromote',
    'employeesLeave',
    'positionsRead',
    'departmentsRead',
    'contractsRead',
    'documentsRead',
    'statusHistoryRead',
  ),

  // Employee - apenas leitura própria
  employee: perm(
    'peopleRead',
    'employeesRead',
    'positionsRead',
    'departmentsRead',
    'contractsRead',
    'documentsRead',
    'statusHistoryRead',
  ),
} as const;