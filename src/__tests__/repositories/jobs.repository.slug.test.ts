import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Caminho público de /vagas/:slug.
 *
 * Regressão do P0: a consulta pública usava `.single()`, que falha tanto quando
 * não há linha quanto quando o slug se repete entre tenants; o erro era tratado
 * como "vaga não encontrada" e a página mentia ao visitante (e ao Google).
 * Agora a consulta é `publishedOnly`, limitada a 1 e resolvida com `.maybeSingle()`.
 */

interface QueryResult {
  data: unknown;
  error: { message: string; code?: string } | null;
}

const maybeSingle = vi.fn();
const order = vi.fn(() => ({ limit: () => ({ maybeSingle }) }));
const limit = vi.fn();
const single = vi.fn();
const eq = vi.fn();
const select = vi.fn();
const from = vi.fn();

const supabaseClient = {
  from: (...args: unknown[]) => {
    from(...args);
    return { select: (...a: unknown[]) => (select(...a), chain) };
  },
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const chain: any = {
  eq: (...args: unknown[]) => {
    eq(...args);
    return chain;
  },
  order: (...args: unknown[]) => {
    order(...args);
    return { limit: (n: number) => (limit(n), { maybeSingle }) };
  },
  limit: (n: number) => {
    limit(n);
    return { maybeSingle };
  },
  maybeSingle,
  single: (...args: unknown[]) => (single(...args), Promise.resolve({ data: null, error: null })),
};

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => supabaseClient,
}));

const { jobsRepository } = await import(
  '@/modules/recrutamento/repositories/jobs.repository'
);

function jobRow(overrides: Record<string, unknown> = {}) {
  return {
    id: 'job-1',
    tenant_id: 'tenant-js',
    company_id: null,
    company_relationship_id: null,
    title: 'Auxiliar de Produção',
    slug: 'auxiliar-de-producao-oportunidade-1',
    description: 'Descrição da vaga',
    responsibilities: null,
    requirements: null,
    benefits: null,
    salary_min: null,
    salary_max: null,
    salary_type: 'negotiate',
    contract_type: 'clt',
    seniority: null,
    work_hours: null,
    work_mode: 'onsite',
    city: 'Arujá',
    state: 'SP',
    location_detail: null,
    status: 'published',
    published_at: '2026-10-07T12:00:00Z',
    closed_at: null,
    filled_at: null,
    views_count: 0,
    applications_count: 0,
    metadata: {},
    created_at: '2026-10-01T12:00:00Z',
    created_by: null,
    updated_at: '2026-10-07T12:00:00Z',
    updated_by: null,
    companies: { name: 'J&S Empregos LTDA', trading_name: null, logo_url: null },
    ...overrides,
  };
}

describe('jobsRepository.getBySlug (busca pública)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    maybeSingle.mockResolvedValue({ data: jobRow(), error: null });
  });

  it('retorna a vaga publicada pelo slug', async () => {
    const result = await jobsRepository.getBySlug('', 'auxiliar-de-producao-oportunidade-1', {
      publishedOnly: true,
    });

    expect(result.error).toBeNull();
    expect(result.data?.slug).toBe('auxiliar-de-producao-oportunidade-1');
    expect(result.data?.company_name).toBe('J&S Empregos LTDA');
  });

  it('filtra por status publicado e limita a 1 antes de maybeSingle', async () => {
    await jobsRepository.getBySlug('', 'vaga-x', { publishedOnly: true });

    const eqCalls = eq.mock.calls.map((c) => [c[0], c[1]]);
    expect(eqCalls).toEqual(
      expect.arrayContaining([
        ['slug', 'vaga-x'],
        ['status', 'published'],
      ]),
    );
    expect(limit).toHaveBeenCalledWith(1);
    expect(maybeSingle).toHaveBeenCalled();
    // `.single()` não pode ser usado na busca pública: ele transforma 0 ou N
    // linhas em erro e o visitante veria "vaga não encontrada".
    expect(single).not.toHaveBeenCalled();
  });

  it('ausência de linha vira data null SEM erro (não é falha de consulta)', async () => {
    maybeSingle.mockResolvedValue({ data: null, error: null });

    const result = await jobsRepository.getBySlug('', 'slug-inexistente', {
      publishedOnly: true,
    });

    expect(result.data).toBeNull();
    expect(result.error).toBeNull();
  });

  it('falha real (rede/RLS/PostgREST) continua sendo erro, não "não encontrada"', async () => {
    maybeSingle.mockResolvedValue({
      data: null,
      error: { message: 'permission denied for table jobs', code: '42501' },
    });

    const result = await jobsRepository.getBySlug('', 'vaga-x', { publishedOnly: true });

    expect(result.data).toBeNull();
    expect(result.error?.message).toMatch(/permission denied/i);
  });

  it('não aplica filtro de status quando publishedOnly não é pedido (uso administrativo)', async () => {
    await jobsRepository.getBySlug('tenant-js', 'vaga-rascunho');

    const eqCalls = eq.mock.calls.map((c) => [c[0], c[1]]);
    expect(eqCalls).toEqual(
      expect.arrayContaining([
        ['slug', 'vaga-rascunho'],
        ['tenant_id', 'tenant-js'],
      ]),
    );
    expect(eqCalls.some(([field]) => field === 'status')).toBe(false);
  });
});