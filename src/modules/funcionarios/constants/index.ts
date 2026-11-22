/**
 * Constantes da célula Funcionários (autoatendimento do colaborador).
 *
 * Aqui ficam apenas as regras de apresentação que são PROTEÍDO desta célula:
 * rótulos de situação funcional, classificação de validade de documento e
 * limiares de alerta. Catálogos genéricos (tipos de documento, tipos de
 * contrato, opções de status) NÃO são recriados aqui: são importados de
 * `@/types/domain/employee`, que é a fonte única do domínio de RH.
 */

import {
  CONTRACT_TYPE_OPTIONS,
  DOCUMENT_TYPE_OPTIONS,
  EMPLOYEE_STATUS_OPTIONS,
} from '@/types/domain/employee';

/** Base de montagem da célula no App.tsx (`path="funcionarios/*"`). */
export const FUNCIONARIOS_BASE_ROUTE = '/dashboard/funcionarios';

/**
 * Home da célula.
 *
 * É a sub-rota `painel` — e não a raiz — porque `/dashboard/funcionarios` já é
 * a página administrativa legada `src/pages/dashboard/Funcionarios.tsx`
 * (CRUD de RH) e `/dashboard/funcionarios/:id` é a `FuncionarioDetalhe`; ambas
 * são referenciadas por `ModuleRegistry.ts` e `DashboardRh.tsx`.
 */
export const FUNCIONARIOS_HOME_ROUTE = `${FUNCIONARIOS_BASE_ROUTE}/painel`;

/** Chaves de rota da célula, usadas pela navegação e pelos redirecionamentos. */
export const FUNCIONARIOS_ROUTE_KEYS = {
  painel: 'painel',
  dados: 'dados',
  documentos: 'documentos',
  contrato: 'contrato',
  historico: 'historico',
} as const;

export type FuncionariosRouteKey =
  (typeof FUNCIONARIOS_ROUTE_KEYS)[keyof typeof FUNCIONARIOS_ROUTE_KEYS];

/**
 * Quantos dias antes do vencimento um documento passa a ser considerado
 * "a vencer". É um limiar de alerta operacional, não uma regra legal.
 */
export const DIAS_ALERTA_DOCUMENTO = 90;

/** Situação de validade de um documento, derivada de `expiry_date`. */
export type DocumentoSituacao = 'valid' | 'expiring' | 'expired' | 'undated';

export const DOCUMENTO_SITUACAO_LABEL: Record<DocumentoSituacao, string> = {
  valid: 'Válido',
  expiring: 'A vencer',
  expired: 'Vencido',
  undated: 'Sem data de validade',
};

/** Cor de apoio para gráficos (hex), usada no donut de documentos. */
export const DOCUMENTO_SITUACAO_COLOR: Record<DocumentoSituacao, string> = {
  valid: '#0d9488',
  expiring: '#f59e0b',
  expired: '#e11d48',
  undated: '#94a3b8',
};

/** Ordem estável de exibição das situações. */
export const DOCUMENTO_SITUACAO_ORDER: DocumentoSituacao[] = [
  'valid',
  'expiring',
  'expired',
  'undated',
];

/**
 * Classifica a validade de um documento.
 *
 * `undated` é um estado próprio (não é "inválido"): o banco aceita
 * `expiry_date = NULL` e documentos sem validade não são vencidos, apenas
 * não verificáveis por data.
 *
 * @param expiryDate Data de vencimento em ISO-8601, ou nula.
 * @param reference Data de referência do cálculo (injetável para teste).
 */
export function classificarDocumento(
  expiryDate: string | null | undefined,
  reference: Date = new Date(),
): DocumentoSituacao {
  if (!expiryDate) return 'undated';
  const date = new Date(expiryDate);
  if (Number.isNaN(date.getTime())) return 'undated';

  const diffMs = date.getTime() - reference.getTime();
  if (diffMs < 0) return 'expired';

  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return diffDays <= DIAS_ALERTA_DOCUMENTO ? 'expiring' : 'valid';
}

/** Rótulo legível do tipo de documento, com fallback explícito. */
export function nomeDocumento(tipo: string | null | undefined): string {
  if (!tipo) return 'Documento';
  return (
    DOCUMENT_TYPE_OPTIONS.find((option) => option.value === tipo)?.label ??
    tipo
  );
}

/** Rótulo legível do tipo de contrato. */
export function nomeContrato(tipo: string | null | undefined): string {
  if (!tipo) return 'Contrato';
  return (
    CONTRACT_TYPE_OPTIONS.find((option) => option.value === tipo)?.label ??
    tipo
  );
}

/** Rótulo legível da situação funcional. */
export function nomeStatus(status: string | null | undefined): string {
  if (!status) return 'Sem situação registrada';
  return (
    EMPLOYEE_STATUS_OPTIONS.find((option) => option.value === status)?.label ??
    status
  );
}

export type StatusTone = 'success' | 'danger' | 'warning' | 'secondary';

/**
 * Tom semântico da situação funcional.
 * `suspended` é tratado como atenção (não como sucesso nem como desligamento).
 */
export function statusTone(status: string | null | undefined): StatusTone {
  switch (status) {
    case 'active':
      return 'success';
    case 'terminated':
      return 'danger';
    case 'on_leave':
    case 'suspended':
    case 'inactive':
      return 'warning';
    default:
      return 'secondary';
  }
}

/** Cor de apoio (hex) por situação funcional, para gráficos. */
export const STATUS_COLOR: Record<string, string> = {
  active: '#0d9488',
  on_leave: '#f59e0b',
  suspended: '#f97316',
  inactive: '#94a3b8',
  terminated: '#e11d48',
};

/**
 * Etapas do checklist de completude do cadastro funcional.
 *
 * A ordem é a jornada real de admissão: vínculo → cargo → contrato →
 * documentos. Cada etapa é derivada de dado real; nada é presumido.
 */
export const COMPLETUDE_ETAPAS = [
  { key: 'vinculo', label: 'Vínculo funcional' },
  { key: 'cargo', label: 'Cargo e lotação' },
  { key: 'contrato', label: 'Contrato de trabalho' },
  { key: 'documentos', label: 'Documentos' },
] as const;

export type CompletudeEtapaKey = (typeof COMPLETUDE_ETAPAS)[number]['key'];