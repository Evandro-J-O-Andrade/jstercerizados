/**
 * Formatação de dados da célula Integrações.
 * Mantém pt-BR e trata valores nulos sem inventar conteúdo.
 */

const DATE_TIME = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
});

const NUMBER = new Intl.NumberFormat('pt-BR');

/** Data/hora legível; retorna "—" quando ausente. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return DATE_TIME.format(date);
}

/** Número com separador pt-BR; retorna "—" quando nulo. */
export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—';
  return NUMBER.format(value);
}

/** Percentual de sucesso de uma execução de sincronização. */
export function formatSuccessRate(
  ok: number | null,
  failed: number | null,
): string {
  const total = (ok ?? 0) + (failed ?? 0);
  if (total === 0) return '—';
  const rate = Math.round(((ok ?? 0) / total) * 100);
  return `${rate}%`;
}

/** Label pt-BR para status de conexão. */
export function connectionStatusLabel(status: string): string {
  switch (status) {
    case 'active':
      return 'Ativa';
    case 'paused':
      return 'Pausada';
    case 'error':
      return 'Com erro';
    case 'revoked':
      return 'Revogada';
    default:
      return status;
  }
}

/** Label pt-BR para status de evento de integração. */
export function integrationEventStatusLabel(status: string): string {
  switch (status) {
    case 'pending':
      return 'Pendente';
    case 'sent':
      return 'Enviado';
    case 'delivered':
      return 'Entregue';
    case 'failed':
      return 'Falhou';
    case 'retrying':
      return 'Retentando';
    default:
      return status;
  }
}