/**
 * Testes do serviço de admissão (RH) contra um cliente Supabase falso.
 *
 * POR QUE ESTE TESTE EXISTE
 * -----------------------
 * A admissão falhava por divergência entre o código e o schema REAL do banco
 * (`public.people`, `employees`, `employee_documents`, `employee_contracts`,
 * `employee_status_history`). Os repositórios enviavam colunas inexistentes
 * (`people.cpf`, `employee_contracts.salary_currency`,
 * `employee_documents.document_name`, `employee_status_history.changed_by`) e
 * o PostgREST devolvia erro de coluna, abortando a criação do vínculo.
 *
 * COBERTURA
 * ---------
 * 1. Pessoa nova: cria `people` (CPF normalizado dentro de `metadata`) e o
 *    vínculo em `employees`.
 * 2. Pessoa existente: reutiliza o `personId` e não cria pessoa nova.
 * 3. Matrícula duplicada: rejeita antes de criar qualquer registro.
 * 4. Pessoa já vinculada no tenant: rejeita com mensagem explícita.
 * 5. Falha ao criar o vínculo: rollback da pessoa recém-criada.
 * 6. Nenhuma coluna inexistente é enviada em nenhum `insert`.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { AdmissaoServiceImpl } from './admissao.service';
import type { AdmissaoWizardData } from '@/types/domain/employee';

type Row = Record<string, any>;

interface FakeOptions {
  /** Tabelas que devem lançar erro no `insert` (simula falha de banco). */
  failInsertOn?: string[];
  /** Colunas NOT NULL por tabela, para simular 23502 quando vierem nulas. */
  notNullColumns?: Record<string, string[]>;
  /** Linhas iniciais por tabela. */
  initial?: Record<string, Row[]>;
}

interface FakeStore {
  client: any;
  inserts: Array<{ table: string; row: Row }>;
  updates: Array<{ table: string; id: string; row: Row }>;
  table: (name: string) => Row[];
}

/** Resolve `campo` ou caminho jsonb `metadata->>chave`. */
function resolvePath(row: Row, path: string): unknown {
  if (!path.includes('->>')) return row[path];
  const [column, key] = path.split('->>');
  const holder = row[column];
  return holder && typeof holder === 'object' ? holder[key] : undefined;
}

function createFakeSupabase(options: FakeOptions = {}): FakeStore {
  const tables = new Map<string, Row[]>(
    Object.entries(options.initial ?? {}).map(([name, rows]) => [
      name,
      rows.map((row) => ({ ...row })),
    ]),
  );
  const inserts: Array<{ table: string; row: Row }> = [];
  const updates: Array<{ table: string; id: string; row: Row }> = [];
  const failInsertOn = new Set(options.failInsertOn ?? []);
  let seq = 0;

  const rowsOf = (table: string): Row[] => {
    if (!tables.has(table)) tables.set(table, []);
    return tables.get(table)!;
  };

  /** Anexa o embed `person:people!employees_id_fkey` quando aplicável. */
  const withEmbeds = (table: string, row: Row): Row => {
    if (table !== 'employees') return row;
    const person = rowsOf('people').find((candidate) => candidate.id === row.id) ?? null;
    return { ...row, person };
  };

  const buildQuery = (table: string) => {
    type Filter = { op: 'eq' | 'neq'; key: string; value: unknown };
    const filters: Filter[] = [];
    let insertRow: Row | null = null;
    let updateRow: Row | null = null;
    let deleting = false;
    let single = false;
    let maybeSingle = false;

    const execute = () => {
      if (insertRow) {
        if (failInsertOn.has(table)) {
          return { data: null, error: { message: `insert falhou em ${table}` } };
        }
        const notNull = options.notNullColumns?.[table] ?? [];
        const missing = notNull.find((column) => {
          const value = insertRow![column];
          return value === null || value === undefined || value === '';
        });
        if (missing) {
          return {
            data: null,
            error: {
              code: '23502',
              message: `null value in column "${missing}" of relation "${table}" violates not-null constraint`,
            },
          };
        }
        seq += 1;
        const row: Row = { id: `${table}-row-${seq}`, ...insertRow };
        rowsOf(table).push(row);
        inserts.push({ table, row });
        return { data: withEmbeds(table, row), error: null };
      }

      if (updateRow) {
        const rows = rowsOf(table);
        // O `id` vem do filtro `.eq('id', ...)` do PostgREST, não do payload.
        const idFilter = filters.find((f) => f.op === 'eq' && f.key === 'id');
        const targetId = idFilter ? String(idFilter.value) : undefined;
        const index = rows.findIndex((row) => row.id === targetId);
        if (index >= 0) {
          rows[index] = { ...rows[index], ...updateRow };
          updates.push({ table, id: targetId ?? '', row: rows[index] });
        }
        return { data: index >= 0 ? withEmbeds(table, rows[index]) : null, error: null };
      }

      if (deleting) {
        const rows = rowsOf(table);
        const kept = rows.filter((row) =>
          filters.every(({ op, key, value }) => {
            const actual = resolvePath(row, key);
            return op === 'eq' ? actual === value : actual !== value;
          }),
        );
        tables.set(table, kept);
        return { data: kept, error: null };
      }

      const matched = rowsOf(table).filter((row) =>
        filters.every(({ op, key, value }) => {
          const actual = resolvePath(row, key);
          return op === 'eq' ? actual === value : actual !== value;
        }),
      );
      const projected = matched.map((row) => withEmbeds(table, row));

      if (single) {
        if (projected.length === 0) {
          return { data: null, error: { message: 'nenhuma linha', code: 'PGRST116' } };
        }
        return { data: projected[0], error: null };
      }
      if (maybeSingle) {
        return { data: projected[0] ?? null, error: null };
      }
      return { data: projected, error: null, count: projected.length };
    };

    const api: any = {
      select: () => api,
      insert: (row: Row) => {
        insertRow = row;
        return api;
      },
      update: (row: Row) => {
        updateRow = row;
        return api;
      },
      delete: () => {
        deleting = true;
        return api;
      },
      eq: (key: string, value: unknown) => {
        filters.push({ op: 'eq', key, value });
        return api;
      },
      neq: (key: string, value: unknown) => {
        filters.push({ op: 'neq', key, value });
        return api;
      },
      is: (key: string, value: unknown) => {
        filters.push({ op: 'eq', key, value });
        return api;
      },
      or: () => api,
      order: () => api,
      limit: () => api,
      range: () => api,
      single: () => {
        single = true;
        return api;
      },
      maybeSingle: () => {
        maybeSingle = true;
        return api;
      },
      then: (resolve: (value: unknown) => unknown) => resolve(execute()),
    };

    return api;
  };

  const client = {
    from: (table: string) => buildQuery(table),
  };

  return {
    client,
    inserts,
    updates,
    table: (name: string) => rowsOf(name),
  };
}

function wizardData(overrides: Partial<AdmissaoWizardData> = {}): AdmissaoWizardData {
  return {
    personMode: 'new',
    employeeCode: 'COL001',
    hireDate: '2026-01-05',
    terminationDate: null,
    salary: '3500',
    status: 'active',
    positionId: null,
    departmentId: null,
    contractType: 'clt',
    contractEndDate: null,
    contractSalary: null,
    contractFileUrl: null,
    documents: [],
    ...overrides,
  };
}

const COLUNAS_PROIBIDAS = [
  'salary_currency',
  'salary_frequency',
  'changed_by',
  'document_name',
  'document_url',
  'is_verified',
] as const;

describe('AdmissaoServiceImpl — persistência real de pessoa e vínculo', () => {
  let service: AdmissaoServiceImpl;
  let store: FakeStore;

  beforeEach(() => {
    service = new AdmissaoServiceImpl();
  });

  it('1. pessoa nova cria people (CPF em metadata) e employees', async () => {
    store = createFakeSupabase();
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({
        personMode: 'new',
        personData: {
          full_name: 'João da Silva',
          email: 'joao@example.com',
          cpf: '123.456.789-01',
          phone: '(11) 99999-9999',
        },
      }),
      'actor-1',
    );

    expect(result.success).toBe(true);
    expect(result.personId).toBeTruthy();
    expect(result.employeeId).toBe(result.personId);

    const peopleRows = store.table('people');
    expect(peopleRows).toHaveLength(1);
    expect(peopleRows[0].full_name).toBe('João da Silva');
    expect(peopleRows[0].metadata).toMatchObject({ cpf: '12345678901' });

    const employees = store.table('employees');
    expect(employees).toHaveLength(1);
    expect(employees[0]).toMatchObject({
      id: result.personId,
      tenant_id: 'tenant-1',
      employee_code: 'COL001',
      hire_date: '2026-01-05',
      salary: 3500,
      status: 'active',
    });
  });

  it('2. pessoa existente reutiliza o personId e não cria people', async () => {
    store = createFakeSupabase({
      initial: {
        people: [
          {
            id: 'person-1',
            full_name: 'Maria Souza',
            email: 'maria@example.com',
            status: 'active',
            metadata: { cpf: '98765432100' },
          },
        ],
        tenant_memberships: [
          { person_id: 'person-1', tenant_id: 'tenant-1', status: 'active' },
        ],
      },
    });
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({ personMode: 'existing', personId: 'person-1', employeeCode: 'COL002' }),
      'actor-1',
    );

    expect(result.success).toBe(true);
    expect(store.table('people')).toHaveLength(1);
    expect(store.inserts.filter((row) => row.table === 'people')).toHaveLength(0);
    expect(store.table('employees')).toHaveLength(1);
    expect(store.table('employees')[0].id).toBe('person-1');
  });

  it('3. matrícula duplicada é rejeitada sem criar pessoa', async () => {
    store = createFakeSupabase({
      initial: {
        employees: [
          { id: 'person-outro', tenant_id: 'tenant-1', employee_code: 'COL001' },
        ],
      },
    });
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({
        personMode: 'new',
        personData: {
          full_name: 'Novo Candidato',
          email: 'novo@example.com',
          cpf: '111.222.333-44',
        },
      }),
      'actor-1',
    );

    expect(result.success).toBe(false);
    expect(result.error).toContain('já existe');
    expect(store.table('people')).toHaveLength(0);
  });

  it('4. pessoa já vinculada no tenant é rejeitada', async () => {
    store = createFakeSupabase({
      initial: {
        employees: [{ id: 'person-1', tenant_id: 'tenant-1', employee_code: 'COL900' }],
      },
    });
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({ personMode: 'existing', personId: 'person-1', employeeCode: 'COL003' }),
      'actor-1',
    );

    expect(result.success).toBe(false);
    expect(result.error).toContain('vínculo');
  });

  it('5. falha ao criar o vínculo faz rollback da pessoa nova', async () => {
    store = createFakeSupabase({ failInsertOn: ['employees'] });
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({
        personMode: 'new',
        personData: {
          full_name: 'Falha Total',
          email: 'falha@example.com',
          cpf: '222.333.444-55',
        },
      }),
      'actor-1',
    );

    expect(result.success).toBe(false);
    expect(store.updates.some((u) => u.table === 'people')).toBe(true);
    const pessoa = store.table('people')[0];
    expect(['archived', 'inactive']).toContain(pessoa.status);
  });

  it('6. nenhum insert envia coluna inexistente no schema real', async () => {
    store = createFakeSupabase();
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({
        personMode: 'new',
        personData: {
          full_name: 'Com Documento',
          email: 'doc@example.com',
          cpf: '333.444.555-66',
        },
        contractType: 'clt',
        contractFileUrl: 'https://storage/contrato.pdf',
        documents: [
          {
            document_type: 'rg',
            document_name: 'rg.pdf',
            file_url: 'https://storage/rg.pdf',
            issue_date: null,
            expiry_date: null,
          },
        ],
      }),
      'actor-1',
    );

    expect(result.success, JSON.stringify(result)).toBe(true);

    for (const { table, row } of store.inserts) {
      for (const coluna of COLUNAS_PROIBIDAS) {
        expect(Object.keys(row), `coluna ${coluna} não existe em ${table}`).not.toContain(
          coluna,
        );
      }
      if (table === 'employee_documents') {
        expect(row).toMatchObject({ file_url: 'https://storage/rg.pdf' });
      }
      if (table === 'people') {
        expect(Object.keys(row)).not.toContain('cpf');
      }
    }
  });

  it('7. e-mail é opcional no cadastro funcional e nunca vira e-mail fictício', async () => {
    store = createFakeSupabase();
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({
        personMode: 'new',
        personData: { full_name: 'Sem Email', email: undefined, cpf: '444.555.666-77' },
      }),
      'actor-1',
    );

    expect(result.success).toBe(true);
    const pessoa = store.table('people')[0];
    expect(pessoa.email ?? null).toBeNull();
    expect(Object.values(pessoa).some((valor) => typeof valor === 'string' && valor.includes('@'))).toBe(
      false,
    );
  });

  it('8. com people.email ainda NOT NULL, a falha vira mensagem acionável', async () => {
    store = createFakeSupabase({ notNullColumns: { people: ['email'] } });
    service.setClient(store.client as any);

    const result = await service.executeAdmissao(
      'tenant-1',
      wizardData({
        personMode: 'new',
        personData: { full_name: 'Sem Email 2', email: null, cpf: '555.666.777-88' },
      }),
      'actor-1',
    );

    expect(result.success).toBe(false);
    expect(`${result.error} ${result.details ?? ''}`).toMatch(/NOT NULL|migration/i);
    expect(store.table('employees')).toHaveLength(0);
  });
});