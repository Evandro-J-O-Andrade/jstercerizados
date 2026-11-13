/**
 * Tipos de domínio da célula Integrações.
 *
 * Fonte da verdade: migrations reais do Supabase do projeto js-empregos
 * (`okxqfyoqbhcmflpurfrw`). Os tipos abaixo espelham SOMENTE tabelas que
 * existem em `supabase/migrations/`:
 *
 *  - 20260902000004_04_integration_contracts.sql
 *      integration_connections, integration_credentials, integration_events,
 *      integration_webhooks, integration_sync_runs, integration_errors
 *  - 20260816000900_domain_events.sql
 *      domain_events + RPCs get_pending_domain_events / mark_event_published /
 *      mark_event_failed
 *  - supabase/schema.sql
 *      ai_conversations
 *
 * Tabelas citadas na especificação, mas SEM migration no repositório
 * (automation_jobs, automation_executions, automation_templates, event_outbox,
 * event_deliveries, webhook_deliveries, email_templates, email_messages,
 * ai_messages, ai_usage) NÃO são tipadas aqui: consultá-las seria inventar
 * contrato. As páginas correspondentes exibem estado honesto de estrutura
 * não provisionada.
 */

/** Status de uma conexão de integração (CHECK da migration 04). */
export type IntegrationConnectionStatus = 'active' | 'paused' | 'error' | 'revoked';

/**
 * Conexão de integração por tenant/provedor.
 * `config` é JSONB livre; nunca contém segredo (segredos ficam em
 * `integration_credentials`, acessível apenas por service_role).
 */
export interface IntegrationConnection {
  id: string;
  tenant_id: string;
  provider_code: string;
  display_name: string;
  status: IntegrationConnectionStatus;
  external_account_id: string | null;
  config: Record<string, unknown>;
  last_synced_at: string | null;
  last_error_at: string | null;
  created_at: string;
  updated_at: string;
}

/** Status de um evento de integração (CHECK da migration 04). */
export type IntegrationEventStatus =
  | 'pending'
  | 'sent'
  | 'delivered'
  | 'failed'
  | 'retrying';

/** Evento de saída para um provedor externo (rastreabilidade + idempotência). */
export interface IntegrationEvent {
  id: string;
  connection_id: string | null;
  domain_event_id: string | null;
  provider_code: string;
  event_type: string;
  idempotency_key: string;
  status: IntegrationEventStatus;
  attempts: number;
  last_error: string | null;
  sent_at: string | null;
  delivered_at: string | null;
  payload: Record<string, unknown>;
  response: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

/** Webhook recebido de um provedor (inbound). */
export interface IntegrationWebhook {
  id: string;
  connection_id: string | null;
  provider_code: string;
  external_id: string;
  event_type: string;
  payload: Record<string, unknown>;
  signature_valid: boolean | null;
  processed: boolean;
  received_at: string;
  processed_at: string | null;
}

/** Direção de uma sincronização (CHECK da migration 04). */
export type IntegrationSyncDirection = 'inbound' | 'outbound' | 'bidirectional';

/** Status de uma execução de sincronização (CHECK da migration 04). */
export type IntegrationSyncStatus = 'running' | 'success' | 'partial' | 'failed';

/** Histórico de sincronização de uma conexão. */
export interface IntegrationSyncRun {
  id: string;
  connection_id: string;
  direction: IntegrationSyncDirection;
  started_at: string;
  finished_at: string | null;
  status: IntegrationSyncStatus;
  records_total: number | null;
  records_ok: number | null;
  records_failed: number | null;
  error_summary: string | null;
  metadata: Record<string, unknown>;
}

/** Erro registrado de integração (log operacional). */
export interface IntegrationError {
  id: string;
  connection_id: string | null;
  provider_code: string;
  error_code: string | null;
  error_message: string;
  context: Record<string, unknown>;
  occurred_at: string;
  resolved_at: string | null;
}

/**
 * Evento de domínio (Transactional Outbox).
 * A tabela é append-only: apenas `published_at`, `delivery_attempts` e
 * `last_error` mudam (triggers `prevent_event_update` / `prevent_event_delete`).
 */
export interface DomainEvent {
  id: string;
  tenant_id: string;
  event_name: string;
  event_version: string;
  aggregate_type: string | null;
  aggregate_id: string | null;
  actor_person_id: string | null;
  correlation_id: string | null;
  causation_id: string | null;
  payload: Record<string, unknown>;
  metadata: Record<string, unknown>;
  occurred_at: string;
  created_at: string;
  published_at: string | null;
  delivery_attempts: number;
  last_error: string | null;
  idempotency_key: string | null;
}

/** Canal de uma conversa de IA (CHECK implícito em schema.sql). */
export type AiConversationChannel = 'chat' | 'whatsapp' | 'website';

/** Conversa registrada do assistente de IA (RLS por tenant). */
export interface AiConversation {
  id: string;
  tenant_id: string;
  session_id: string;
  channel: AiConversationChannel | null;
  company_id: string | null;
  user_id: string | null;
  user_message: string;
  assistant_reply: string | null;
  context: Record<string, unknown> | null;
  model: string | null;
  tokens_used: number;
  created_at: string;
}

/** Linha de domínio usada nas tabelas de eventos/sync (FK para connections). */
export interface IntegrationDomainRow {
  connection_id: string | null;
}

/** Filtro comum das listagens da célula. */
export interface IntegrationListFilters {
  status?: string;
  providerCode?: string;
  search?: string;
}

/** Resultado paginado simples usado pelas páginas da célula. */
export interface IntegrationPage<T> {
  rows: T[];
  total: number;
}

/** Agregados do dashboard de integrações (todos derivados do banco). */
export interface IntegrationsDashboardSummary {
  connections: {
    total: number;
    active: number;
    paused: number;
    error: number;
    revoked: number;
  };
  events: {
    pending: number;
    sent: number;
    delivered: number;
    failed: number;
    retrying: number;
  };
  webhooks: {
    total: number;
    unprocessed: number;
    invalidSignature: number;
  };
  syncRuns: {
    running: number;
    success: number;
    partial: number;
    failed: number;
  };
  errors: {
    unresolved: number;
    lastOccurredAt: string | null;
  };
  domainEvents: {
    pendingDelivery: number;
    total: number;
  };
  /** Momento da coleta (ISO) para exibir "atualizado em". */
  collectedAt: string;
}