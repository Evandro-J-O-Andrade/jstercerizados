import { SupabaseRepository } from './supabase.repository';
import type {
  AiConversation,
  DomainEvent,
  IntegrationConnection,
  IntegrationError,
  IntegrationEvent,
  IntegrationListFilters,
  IntegrationPage,
  IntegrationsDashboardSummary,
  IntegrationSyncRun,
  IntegrationWebhook,
} from '@/modules/integracoes/types';

/**
 * Repository de leitura da célula Integrações.
 *
 * REGRAS:
 *  - Somente leitura. Escritas operacionais (conexões, retries, dispatch) exigem
 *    Edge Function com service_role; o cliente nunca escreve nestas tabelas.
 *  - `integration_credentials` NUNCA é consultada: a policy
 *    `integration_credentials_deny_all` bloqueia `authenticated` e o segredo
 *    (ciphertext/key_uri) é exclusivo do servidor.
 *  - Todo filtro inclui `tenant_id` explícito (defesa em profundidade sobre a
 *    RLS). Tabelas sem a coluna (events/webhooks/sync/errors) são isoladas pela
 *    lista de `connection_id` pertencentes ao tenant.
 */

const PAGE_SIZE_DEFAULT = 50;

/** Contrato mínimo de uma query de contagem (head + count exato). */
interface CountResult {
  count: number | null;
  error: { message: string } | null;
}

type TableName =
  | 'integration_connections'
  | 'integration_events'
  | 'integration_webhooks'
  | 'integration_sync_runs'
  | 'integration_errors'
  | 'domain_events';

/** Escopo de uma listagem de tabela isolada por connection_id. */
type ConnectionScope =
  | { kind: 'all'; ids: string[] }
  | { kind: 'single'; id: string };

export class IntegrationsRepository extends SupabaseRepository {
  /** Executa uma contagem `head:true` e normaliza o erro. */
  private async countRows(query: PromiseLike<CountResult>): Promise<number> {
    const { count, error } = await query;
    if (error) throw new Error(error.message);
    return count ?? 0;
  }

  /** Query base de contagem por tabela. */
  private countQuery(table: TableName) {
    return this.supabase!.from(table).select('id', {
      count: 'exact' as const,
      head: true,
    });
  }

  /** IDs das conexões pertencentes ao tenant (isolamento por FK). */
  private async ownedConnectionIds(tenantId: string): Promise<string[]> {
    const { data, error } = await this.supabase!
      .from('integration_connections')
      .select('id')
      .eq('tenant_id', tenantId);

    if (error) throw new Error(error.message);
    return ((data ?? []) as Array<{ id: string }>).map((row) => row.id);
  }

  /**
   * Valida o escopo de uma listagem:
   *  - 'all'    → sem connectionId; usa todas as conexões do tenant.
 *  - 'single' → connectionId informado e pertencente ao tenant.
 *  - nulo     → connectionId de outro tenant (ou inexistente): acesso negado.
   */
  private async resolveScope(
    tenantId: string,
    connectionId: string | undefined,
  ): Promise<ConnectionScope | null> {
    if (!connectionId) {
      return { kind: 'all', ids: await this.ownedConnectionIds(tenantId) };
    }
    const owned = await this.getConnection(tenantId, connectionId);
    return owned ? { kind: 'single', id: connectionId } : null;
  }

  /** Aplica o escopo de tenant a uma query de tabela isolada por FK. */
  private applyScope<T extends { in: (column: string, values: string[]) => T }>(
    query: T,
    scope: ConnectionScope,
  ): T {
    const ids = scope.kind === 'single' ? [scope.id] : scope.ids;
    return query.in('connection_id', ids);
  }

  // ---------------------------------------------------------------------------
  // Conexões
  // ---------------------------------------------------------------------------

  /** Conexões do tenant, com filtros de status/provedor/busca. */
  async listConnections(
    tenantId: string,
    filters: IntegrationListFilters = {},
  ): Promise<IntegrationConnection[]> {
    if (!this.supabase) return [];

    let query = this.supabase
      .from('integration_connections')
      .select('*')
      .eq('tenant_id', tenantId);

    if (filters.status) query = query.eq('status', filters.status);
    if (filters.providerCode) {
      query = query.eq('provider_code', filters.providerCode);
    }

    const search = filters.search?.trim();
    if (search) query = query.ilike('display_name', `%${search}%`);

    const { data, error } = await query.order('display_name', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as IntegrationConnection[];
  }

  /** Uma conexão do tenant (null quando não pertence ao tenant ou não existe). */
  async getConnection(
    tenantId: string,
    connectionId: string,
  ): Promise<IntegrationConnection | null> {
    if (!this.supabase) return null;

    const { data, error } = await this.supabase
      .from('integration_connections')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('id', connectionId)
      .maybeSingle();

    if (error) throw new Error(error.message);
    return (data as IntegrationConnection | null) ?? null;
  }

  // ---------------------------------------------------------------------------
  // Eventos de integração
  // ---------------------------------------------------------------------------

  /** Eventos de integração (pendentes, falhas, entregues). */
  async listEvents(
    tenantId: string,
    options: { status?: string; connectionId?: string; limit?: number } = {},
  ): Promise<IntegrationPage<IntegrationEvent>> {
    if (!this.supabase) return { rows: [], total: 0 };

    const limit = options.limit ?? PAGE_SIZE_DEFAULT;
    const scope = await this.resolveScope(tenantId, options.connectionId);
    if (!scope) return { rows: [], total: 0 };

    let query = this.supabase
      .from('integration_events')
      .select('*', { count: 'exact' });

    if (options.status) query = query.eq('status', options.status);
    query = this.applyScope(query, scope);

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as IntegrationEvent[], total: count ?? 0 };
  }

  // ---------------------------------------------------------------------------
  // Webhooks
  // ---------------------------------------------------------------------------

  /** Webhooks recebidos (processados ou pendentes). */
  async listWebhooks(
    tenantId: string,
    options: { processed?: boolean; connectionId?: string; limit?: number } = {},
  ): Promise<IntegrationPage<IntegrationWebhook>> {
    if (!this.supabase) return { rows: [], total: 0 };

    const limit = options.limit ?? PAGE_SIZE_DEFAULT;
    const scope = await this.resolveScope(tenantId, options.connectionId);
    if (!scope) return { rows: [], total: 0 };

    let query = this.supabase
      .from('integration_webhooks')
      .select('*', { count: 'exact' });

    if (typeof options.processed === 'boolean') {
      query = query.eq('processed', options.processed);
    }
    query = this.applyScope(query, scope);

    const { data, error, count } = await query
      .order('received_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as IntegrationWebhook[], total: count ?? 0 };
  }

  // ---------------------------------------------------------------------------
  // Sincronizações e erros
  // ---------------------------------------------------------------------------

  /** Histórico de execuções de sincronização. */
  async listSyncRuns(
    tenantId: string,
    options: { connectionId?: string; status?: string; limit?: number } = {},
  ): Promise<IntegrationPage<IntegrationSyncRun>> {
    if (!this.supabase) return { rows: [], total: 0 };

    const limit = options.limit ?? PAGE_SIZE_DEFAULT;
    const scope = await this.resolveScope(tenantId, options.connectionId);
    if (!scope) return { rows: [], total: 0 };

    let query = this.supabase
      .from('integration_sync_runs')
      .select('*', { count: 'exact' });

    if (options.status) query = query.eq('status', options.status);
    query = this.applyScope(query, scope);

    const { data, error, count } = await query
      .order('started_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as IntegrationSyncRun[], total: count ?? 0 };
  }

  /** Erros de integração (resolvidos ou não). */
  async listErrors(
    tenantId: string,
    options: { resolved?: boolean; connectionId?: string; limit?: number } = {},
  ): Promise<IntegrationPage<IntegrationError>> {
    if (!this.supabase) return { rows: [], total: 0 };

    const limit = options.limit ?? PAGE_SIZE_DEFAULT;
    const scope = await this.resolveScope(tenantId, options.connectionId);
    if (!scope) return { rows: [], total: 0 };

    let query = this.supabase
      .from('integration_errors')
      .select('*', { count: 'exact' });

    if (typeof options.resolved === 'boolean') {
      query = options.resolved
        ? query.not('resolved_at', 'is', null)
        : query.is('resolved_at', null);
    }
    query = this.applyScope(query, scope);

    const { data, error, count } = await query
      .order('occurred_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as IntegrationError[], total: count ?? 0 };
  }

  // ---------------------------------------------------------------------------
  // Eventos de domínio (automações)
  // ---------------------------------------------------------------------------

  /**
   * Eventos de domínio do tenant.
   * `published_at IS NULL` identifica eventos ainda não entregues ao consumidor.
   */
  async listDomainEvents(
    tenantId: string,
    options: { eventName?: string; pendingOnly?: boolean; limit?: number } = {},
  ): Promise<IntegrationPage<DomainEvent>> {
    if (!this.supabase) return { rows: [], total: 0 };

    const limit = options.limit ?? PAGE_SIZE_DEFAULT;

    let query = this.supabase
      .from('domain_events')
      .select('*', { count: 'exact' })
      .eq('tenant_id', tenantId);

    if (options.eventName) query = query.eq('event_name', options.eventName);
    if (options.pendingOnly) query = query.is('published_at', null);

    const { data, error, count } = await query
      .order('occurred_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as DomainEvent[], total: count ?? 0 };
  }

  /** Catálogo de eventos de domínio distintos do tenant. */
  async listDomainEventNames(tenantId: string): Promise<string[]> {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('domain_events')
      .select('event_name')
      .eq('tenant_id', tenantId)
      .order('event_name', { ascending: true });

    if (error) throw new Error(error.message);

    const names = new Set<string>();
    for (const row of (data ?? []) as Array<{ event_name: string }>) {
      if (row.event_name) names.add(row.event_name);
    }
    return [...names].sort();
  }

  // ---------------------------------------------------------------------------
  // IA
  // ---------------------------------------------------------------------------

  /** Conversas de IA do tenant (histórico autorizado). */
  async listAiConversations(
    tenantId: string,
    options: { sessionId?: string; limit?: number } = {},
  ): Promise<IntegrationPage<AiConversation>> {
    if (!this.supabase) return { rows: [], total: 0 };

    const limit = options.limit ?? PAGE_SIZE_DEFAULT;

    let query = this.supabase
      .from('ai_conversations')
      .select('*', { count: 'exact' })
      .eq('tenant_id', tenantId);

    if (options.sessionId) query = query.eq('session_id', options.sessionId);

    const { data, error, count } = await query
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw new Error(error.message);
    return { rows: (data ?? []) as AiConversation[], total: count ?? 0 };
  }

  // ---------------------------------------------------------------------------
  // Dashboard
  // ---------------------------------------------------------------------------

  /**
   * Agregados do dashboard, todos derivados do banco.
   * Cada contagem usa `head:true` para não transferir linhas.
   */
  async getDashboardSummary(
    tenantId: string,
  ): Promise<IntegrationsDashboardSummary> {
    const empty: IntegrationsDashboardSummary = {
      connections: { total: 0, active: 0, paused: 0, error: 0, revoked: 0 },
      events: { pending: 0, sent: 0, delivered: 0, failed: 0, retrying: 0 },
      webhooks: { total: 0, unprocessed: 0, invalidSignature: 0 },
      syncRuns: { running: 0, success: 0, partial: 0, failed: 0 },
      errors: { unresolved: 0, lastOccurredAt: null },
      domainEvents: { pendingDelivery: 0, total: 0 },
      collectedAt: new Date().toISOString(),
    };

    if (!this.supabase) return empty;

    const connectionIds = await this.ownedConnectionIds(tenantId);
    const scoped = (query: ReturnType<IntegrationsRepository['countQuery']>) =>
      query.in('connection_id', connectionIds);

    const connectionsByStatus = (status: string) =>
      this.countRows(
        this.countQuery('integration_connections')
          .eq('tenant_id', tenantId)
          .eq('status', status),
      );

    const eventsByStatus = (status: string) =>
      this.countRows(
        scoped(this.countQuery('integration_events').eq('status', status)),
      );

    const syncByStatus = (status: string) =>
      this.countRows(
        scoped(this.countQuery('integration_sync_runs').eq('status', status)),
      );

    const lastErrorQuery = this.supabase
      .from('integration_errors')
      .select('occurred_at')
      .is('resolved_at', null)
      .order('occurred_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    const [
      totalConnections,
      active,
      paused,
      errorStatus,
      revoked,
      pending,
      sent,
      delivered,
      failedEvents,
      retrying,
      webhooksTotal,
      webhooksUnprocessed,
      webhooksInvalid,
      running,
      success,
      partial,
      syncFailed,
      unresolvedErrors,
      pendingDomain,
      domainTotal,
      lastError,
    ] = await Promise.all([
      this.countRows(
        this.countQuery('integration_connections').eq('tenant_id', tenantId),
      ),
      connectionsByStatus('active'),
      connectionsByStatus('paused'),
      connectionsByStatus('error'),
      connectionsByStatus('revoked'),
      eventsByStatus('pending'),
      eventsByStatus('sent'),
      eventsByStatus('delivered'),
      eventsByStatus('failed'),
      eventsByStatus('retrying'),
      this.countRows(scoped(this.countQuery('integration_webhooks'))),
      this.countRows(
        scoped(this.countQuery('integration_webhooks').eq('processed', false)),
      ),
      this.countRows(
        scoped(
          this.countQuery('integration_webhooks').eq('signature_valid', false),
        ),
      ),
      syncByStatus('running'),
      syncByStatus('success'),
      syncByStatus('partial'),
      syncByStatus('failed'),
      this.countRows(
        scoped(
          this.countQuery('integration_errors').is('resolved_at', null),
        ),
      ),
      this.countRows(
        this.countQuery('domain_events')
          .eq('tenant_id', tenantId)
          .is('published_at', null),
      ),
      this.countRows(
        this.countQuery('domain_events').eq('tenant_id', tenantId),
      ),
      lastErrorQuery,
    ]);

    if (lastError.error) throw new Error(lastError.error.message);

    return {
      connections: {
        total: totalConnections,
        active,
        paused,
        error: errorStatus,
        revoked,
      },
      events: { pending, sent, delivered, failed: failedEvents, retrying },
      webhooks: {
        total: webhooksTotal,
        unprocessed: webhooksUnprocessed,
        invalidSignature: webhooksInvalid,
      },
      syncRuns: { running, success, partial, failed: syncFailed },
      errors: {
        unresolved: unresolvedErrors,
        lastOccurredAt:
          (lastError.data as { occurred_at: string } | null)?.occurred_at ??
          null,
      },
      domainEvents: { pendingDelivery: pendingDomain, total: domainTotal },
      collectedAt: new Date().toISOString(),
    };
  }
}

export const integrationsRepository = new IntegrationsRepository();