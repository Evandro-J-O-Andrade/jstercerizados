import { describe, it, expect, vi, beforeEach } from 'vitest';
import { IntegrationsRepository } from './integrations.repository';

interface QueryResult {
  data: unknown;
  error: unknown;
  count?: number | null;
}

function createBuilder(result: QueryResult) {
  const builder: Record<string, unknown> = () => builder;
  for (const method of [
    'select',
    'eq',
    'neq',
    'in',
    'is',
    'not',
    'ilike',
    'order',
    'limit',
    'single',
    'maybeSingle',
  ]) {
    builder[method] = () => builder;
  }
  builder.then = (
    resolve: (value: QueryResult) => unknown,
    reject: (reason: unknown) => unknown,
  ) => Promise.resolve(result).then(resolve, reject);
  return builder;
}

function createClient(tableResults: Record<string, QueryResult>) {
  const from = vi.fn((table: string) => {
    const result = tableResults[table] ?? { data: [], error: null, count: 0 };
    return createBuilder(result);
  });
  return { from, client: { from } as never };
}

const connection = {
  id: 'c1',
  tenant_id: 't1',
  provider_code: 'n8n',
  display_name: 'Automação principal',
  status: 'active',
  external_account_id: null,
  config: {},
  last_synced_at: null,
  last_error_at: null,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
};

describe('IntegrationsRepository', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lista conexões do tenant', async () => {
    const { from, client } = createClient({
      integration_connections: { data: [connection], error: null, count: 1 },
    });
    const repository = new IntegrationsRepository(client);

    const rows = await repository.listConnections('t1', {
      status: 'active',
      search: 'principal',
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].provider_code).toBe('n8n');
    expect(from).toHaveBeenCalledWith('integration_connections');
  });

  it('retorna null quando a conexão não pertence ao tenant', async () => {
    const { client } = createClient({
      integration_connections: { data: null, error: null, count: 0 },
    });
    const repository = new IntegrationsRepository(client);

    const result = await repository.getConnection('t1', 'c1');
    expect(result).toBeNull();
  });

  it('nega eventos de conexão de outro tenant', async () => {
    const { from, client } = createClient({
      // getConnection não encontra a conexão no tenant → acesso negado.
      integration_connections: { data: null, error: null, count: 0 },
    });
    const repository = new IntegrationsRepository(client);

    const page = await repository.listEvents('t1', { connectionId: 'outro-tenant' });

    expect(page).toEqual({ rows: [], total: 0 });
    expect(from).not.toHaveBeenCalledWith('integration_events');
  });

  it('filtra eventos de domínio por tenant', async () => {
    const { client } = createClient({
      domain_events: {
        data: [
          {
            id: 'e1',
            tenant_id: 't1',
            event_name: 'application.created',
            event_version: '1.0',
            aggregate_type: 'application',
            aggregate_id: null,
            actor_person_id: null,
            correlation_id: null,
            causation_id: null,
            payload: {},
            metadata: {},
            occurred_at: '2026-01-01T00:00:00Z',
            created_at: '2026-01-01T00:00:00Z',
            published_at: null,
            delivery_attempts: 0,
            last_error: null,
            idempotency_key: null,
          },
        ],
        error: null,
        count: 1,
      },
    });
    const repository = new IntegrationsRepository(client);

    const page = await repository.listDomainEvents('t1', { pendingOnly: true });

    expect(page.total).toBe(1);
    expect(page.rows[0].event_name).toBe('application.created');
  });

  it('agrega o dashboard sem consultar integration_credentials', async () => {
    const { from, client } = createClient({
      integration_connections: {
        data: [{ id: 'c1' }],
        error: null,
        count: 1,
      },
      integration_events: { data: [], error: null, count: 0 },
      integration_webhooks: { data: [], error: null, count: 0 },
      integration_sync_runs: { data: [], error: null, count: 0 },
      integration_errors: { data: null, error: null, count: 0 },
      domain_events: { data: [], error: null, count: 0 },
    });
    const repository = new IntegrationsRepository(client);

    const summary = await repository.getDashboardSummary('t1');

    expect(summary.connections.total).toBe(1);
    expect(summary.collectedAt).toBeTruthy();

    const tables = from.mock.calls.map((call) => call[0]);
    expect(tables).not.toContain('integration_credentials');
    expect(new Set(tables)).toEqual(
      new Set([
        'integration_connections',
        'integration_events',
        'integration_webhooks',
        'integration_sync_runs',
        'integration_errors',
        'domain_events',
      ]),
    );
  });

  it('propaga erro do banco em vez de inventar zero', async () => {
    const { client } = createClient({
      integration_connections: {
        data: null,
        error: { message: 'permission denied' },
        count: null,
      },
    });
    const repository = new IntegrationsRepository(client);

    await expect(repository.listConnections('t1')).rejects.toThrow(
      'permission denied',
    );
  });
});