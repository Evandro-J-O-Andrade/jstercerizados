import { SupabaseRepository } from './supabase.repository';
import type { Database } from '@/types/database';
import type {
  PersonCreateInput,
  PersonUpdateInput,
  EmployeePersonOption,
} from '@/types/domain/employee';

type PeopleRow = Database['public']['Tables']['people']['Row'];

/**
 * Campos de pessoa que ainda NÃO são coluna no banco remoto.
 *
 * O schema real de `public.people` (verificado em information_schema) é:
 * id, auth_user_id, full_name, email, phone, status, metadata (jsonb, NOT NULL),
 * avatar_url, created_at, updated_at.
 *
 * CPF, data de nascimento, gênero e nome social NÃO existem como coluna. Para
 * não bloquear a admissão (e não inventar coluna), eles são persistidos em
 * `metadata`, que já é jsonb. A migration local
 * `supabase/migrations/<versao>_people_cadastro_completo.sql` promove esses
 * campos a coluna própria com backfill de `metadata`; quando aplicada, basta
 * trocar `PERSON_EXTRA_COLUMNS` por colunas reais.
 */
interface PersonExtraFields {
  cpf?: string | null;
  birth_date?: string | null;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say' | null;
  social_name?: string | null;
}

const PERSON_EXTRA_KEYS = ['cpf', 'birth_date', 'gender', 'social_name'] as const;

/** Separa os extras (que vão para `metadata`) das colunas reais. */
function splitPersonInput(input: PersonCreateInput | PersonUpdateInput): {
  columns: Record<string, unknown>;
  extras: PersonExtraFields;
} {
  const { cpf, birth_date, gender, social_name, ...rest } = input as PersonCreateInput &
    PersonUpdateInput;
  const extras: PersonExtraFields = {};
  if (cpf !== undefined) extras.cpf = cpf;
  if (birth_date !== undefined) extras.birth_date = birth_date;
  if (gender !== undefined) extras.gender = gender;
  if (social_name !== undefined) extras.social_name = social_name;
  return { columns: rest as Record<string, unknown>, extras };
}

/** Lê os extras de uma linha real de `people`. */
function readExtras(row: PeopleRow): PersonExtraFields {
  const metadata = (row.metadata ?? {}) as Record<string, unknown>;
  const asString = (value: unknown): string | null =>
    typeof value === 'string' && value.length > 0 ? value : null;

  const extras: PersonExtraFields = {
    cpf: asString(metadata.cpf),
    birth_date: asString(metadata.birth_date),
    social_name: asString(metadata.social_name),
    gender:
      metadata.gender === 'male' ||
      metadata.gender === 'female' ||
      metadata.gender === 'other' ||
      metadata.gender === 'prefer_not_to_say'
        ? metadata.gender
        : null,
  };

  // Linha já migrada: se a coluna existir, ela tem precedência sobre o metadata.
  for (const key of PERSON_EXTRA_KEYS) {
    const value = (row as unknown as Record<string, unknown>)[key];
    if (typeof value === 'string' && value.length > 0) {
      (extras as Record<string, unknown>)[key] = value;
    }
  }

  return extras;
}

/** Mescla extras existentes com as alterações recebidas. */
function mergeExtras(
  current: PersonExtraFields,
  incoming: PersonExtraFields,
): PersonExtraFields {
  const merged: PersonExtraFields = { ...current };
  for (const key of PERSON_EXTRA_KEYS) {
    const value = incoming[key];
    if (value !== undefined) {
      (merged as Record<string, unknown>)[key] = value;
    }
  }
  return merged;
}

/**
 * Converte uma linha de pessoa (com `metadata`) na opção usada pelos
 * formulários de RH.
 *
 * Exportado porque `EmployeesRepository.findEligiblePeople` monta a própria
 * query (para funcionar com o cliente injetado nele) mas precisa expor o CPF,
 * que hoje vive em `metadata`.
 */
export function toEmployeePersonOption(row: Record<string, unknown>): EmployeePersonOption {
  const metadata = (row.metadata ?? {}) as Record<string, unknown>;
  const cpf = typeof metadata.cpf === 'string' && metadata.cpf.length > 0 ? metadata.cpf : null;
  return { ...row, cpf } as EmployeePersonOption;
}

export interface PeoplePageResult {
  data: PeopleRow[];
  count: number;
  error: Error | null;
}

/** Normaliza CPF para dígitos, evitando duplicidade por pontuação. */
function normalizeCpf(value: string): string {
  return value.replace(/\D/g, '');
}

export class PeopleRepository extends SupabaseRepository {
  /**
   * Normaliza a linha real do banco, expondo os campos que hoje vivem em
   * `metadata` (cpf, birth_date, gender, social_name) como propriedades de
   * primeira classe para as camadas superiores.
   */
  private mapRow(row: PeopleRow): PeopleRow {
    return { ...row, ...readExtras(row) } as PeopleRow;
  }

  async findPage(
    tenantId: string,
    filters?: { search?: string; status?: string },
    pagination?: { limit?: number; offset?: number },
  ): Promise<PeoplePageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };

    try {
      let query = this.supabase
        .from('people')
        .select(
          `
          *,
          tenant_memberships!inner(tenant_id)
          `,
          { count: 'exact' },
        )
        .eq('tenant_memberships.tenant_id', tenantId)
        .eq('tenant_memberships.status', 'active')
        .order('full_name', { ascending: true });

      if (filters?.search) {
        const term = filters.search.trim();
        // `cpf` não é coluna: a busca por CPF usa o caminho jsonb de `metadata`.
        query = query.or(
          `full_name.ilike.%${term}%,email.ilike.%${term}%,metadata->>cpf.ilike.%${term}%`,
        );
      }
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);

      if (error) return { data: [], count: 0, error: error as Error };

      return {
        data: (data || []).map((row) => this.mapRow(row as PeopleRow)),
        count: count ?? 0,
        error: null,
      };
    } catch (error) {
      return {
        data: [],
        count: 0,
        error: error instanceof Error ? error : new Error(String(error)),
      };
    }
  }

  async findAll(tenantId: string, filters?: { search?: string; status?: string }): Promise<PeopleRow[]> {
    if (!this.supabase) return [];

    try {
      let query = this.supabase
        .from('people')
        .select(
          `
          *,
          tenant_memberships!inner(tenant_id)
          `,
        )
        .eq('tenant_memberships.tenant_id', tenantId)
        .eq('tenant_memberships.status', 'active')
        .order('full_name', { ascending: true });

      if (filters?.search) {
        const term = filters.search.trim();
        // `cpf` não é coluna: a busca por CPF usa o caminho jsonb de `metadata`.
        query = query.or(
          `full_name.ilike.%${term}%,email.ilike.%${term}%,metadata->>cpf.ilike.%${term}%`,
        );
      }
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map((row) => this.mapRow(row as PeopleRow));
    } catch {
      return [];
    }
  }

  async findById(id: string): Promise<PeopleRow | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('people')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return data ? this.mapRow(data as PeopleRow) : null;
  }

  async findEligiblePeople(tenantId: string): Promise<EmployeePersonOption[]> {
    if (!this.supabase) return [];

    const [
      { data: memberships, error: membershipsError },
      { data: employees, error: employeesError },
    ] = await Promise.all([
      this.supabase
        .from('tenant_memberships')
        .select('person:people!inner(id, full_name, email, status, phone, metadata)')
        .eq('tenant_id', tenantId)
        .eq('status', 'active'),
      this.supabase.from('employees').select('id').eq('tenant_id', tenantId),
    ]);

    if (membershipsError) throw membershipsError;
    if (employeesError) throw employeesError;

    const linkedIds = new Set((employees || []).map((employee) => employee.id));
    const mapped = (memberships || [])
      .map((membership) =>
        Array.isArray(membership.person)
          ? membership.person[0]
          : membership.person,
      )
      .filter((person): person is NonNullable<typeof person> =>
        Boolean(person && !linkedIds.has(person.id)),
      )
      .sort((a, b) => a.full_name.localeCompare(b.full_name, 'pt-BR'));

    // `cpf` não é coluna no banco atual: vem de `metadata`.
    return mapped.map((person) => toEmployeePersonOption(person as Record<string, unknown>));
  }

  async searchPeople(
    tenantId: string,
    query: string,
    limit = 10,
  ): Promise<EmployeePersonOption[]> {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('tenant_memberships')
      .select('person:people!inner(id, full_name, email, status, phone, metadata)')
      .eq('tenant_id', tenantId)
      .eq('status', 'active')
      .or(
        `person.full_name.ilike.%${query}%,person.email.ilike.%${query}%,person.metadata->>cpf.ilike.%${query}%`,
      )
      .limit(limit);

    if (error) throw error;

    const options = (data || [])
      .map((m) => (Array.isArray(m.person) ? m.person[0] : m.person))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    // `cpf` não é coluna no banco atual: vem de `metadata`.
    return options.map((person) => toEmployeePersonOption(person as Record<string, unknown>));
  }

  /**
   * Cria pessoa.
   *
   * REGRA DE NEGÓCIO (decisão do proprietário): o e-mail é OPCIONAL para o
   * cadastro funcional — uma pessoa pode trabalhar sem possuir conta de acesso.
   * Enquanto a migration que remove o `NOT NULL` de `people.email` não for
   * aplicada no remoto, o banco rejeita a gravação; o erro é traduzido abaixo
   * para uma mensagem acionável em vez de propagar o código cru do PostgREST.
   * Nunca preencha um e-mail fictício para contornar a restrição.
   */
  async create(input: PersonCreateInput): Promise<PeopleRow | null> {
    if (!this.supabase) return null;

    const email = typeof input.email === 'string' ? input.email.trim() : '';
    const { columns, extras } = splitPersonInput(input);
    if (extras.cpf) extras.cpf = normalizeCpf(extras.cpf);

    const metadata = {
      ...extras,
      ...((input.metadata ?? {}) as Record<string, unknown>),
    };

    const { data, error } = await this.supabase
      .from('people')
      .insert({
        ...columns,
        email: email.length > 0 ? email : null,
        phone: input.phone ?? null,
        status: input.status ?? 'active',
        metadata,
      })
      .select()
      .single();

    if (error) {
      // 23502 = not_null_violation. Acontece enquanto people.email for NOT NULL.
      if ((error as { code?: string }).code === '23502') {
        throw new Error(
          'E-mail é obrigatório neste momento: a coluna people.email ainda é NOT NULL no banco (migration pendente de aplicação).',
        );
      }
      throw error;
    }
    return data ? this.mapRow(data as PeopleRow) : null;
  }

  async update(id: string, input: PersonUpdateInput): Promise<PeopleRow | null> {
    if (!this.supabase) return null;

    const { columns, extras } = splitPersonInput(input);
    if (extras.cpf) extras.cpf = normalizeCpf(extras.cpf);

    const payload: Record<string, unknown> = { ...columns };
    if (typeof input.email === 'string') payload.email = input.email.trim();

    // Extras não são coluna: mesclamos ao `metadata` atual.
    if (Object.keys(extras).length > 0 || input.metadata !== undefined) {
      const current = await this.findById(id);
      const currentExtras = current ? readExtras(current) : {};
      const currentMetadata = ((current?.metadata ?? {}) as Record<string, unknown>) || {};

      payload.metadata = {
        ...currentMetadata,
        ...mergeExtras(currentExtras, extras),
        ...((input.metadata ?? {}) as Record<string, unknown>),
      };
    }

    if (Object.keys(payload).length === 0) {
      return this.findById(id);
    }

    const { data, error } = await this.supabase
      .from('people')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as PeopleRow) : null;
  }

  async checkDuplicateCpf(cpf: string, excludeId?: string): Promise<boolean> {
    if (!this.supabase || !cpf) return false;

    const normalized = normalizeCpf(cpf);
    if (!normalized) return false;

    // `cpf` não é coluna no banco atual: a checagem usa o caminho jsonb.
    let query = this.supabase.from('people').select('id').eq('metadata->>cpf', normalized);
    if (excludeId) query = query.neq('id', excludeId);
    const { data, error } = await query.limit(1);
    if (error) throw error;
    return Boolean(data && data.length > 0);
  }

  async checkDuplicateEmail(email: string, excludeId?: string): Promise<boolean> {
    if (!this.supabase || !email) return false;
    let query = this.supabase.from('people').select('id').eq('email', email);
    if (excludeId) query = query.neq('id', excludeId);
    const { data, error } = await query.maybeSingle();
    if (error) throw error;
    return Boolean(data);
  }
}

export const peopleRepository = new PeopleRepository();