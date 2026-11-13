import { SupabaseRepository } from './supabase.repository';
import type {
  Employee,
  EmployeeCreateInput,
  EmployeePersonOption,
  EmployeeUpdateInput,
  EmployeePosition,
  EmployeePositionCreateInput,
  EmployeeContract,
  EmployeeContractCreateInput,
  EmployeeContractUpdateInput,
  EmployeeDocument,
  EmployeeDocumentCreateInput,
  EmployeeStatusHistory,
  EmployeeStatusHistoryCreateInput,
} from '@/types/domain/employee';
import type { Database } from '@/types/database';
import { mapEmployee } from '@/types/domain/mappers';
import { toEmployeePersonOption } from '@/repositories/people.repository';

type EmployeeRow = Database['public']['Tables']['employees']['Row'];

export interface EmployeesPageResult {
  data: Employee[];
  count: number;
  error: Error | null;
}

export class EmployeesRepository extends SupabaseRepository {
  /**
   * Pessoas elegíveis a virar funcionário.
   *
   * Mantido aqui (e não delegado ao `PeopleRepository`) porque este
   * repositório recebe o próprio cliente Supabase injetado; a versão anterior
   * selecionava `cpf` no embed — coluna inexistente no banco, o que derrubava a
   * query inteira e devolvia lista vazia no wizard de admissão.
   */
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

  private buildListQuery(
    tenantId: string,
    filters?: { status?: string; search?: string },
    options?: { count?: 'exact' },
  ) {
    if (!this.supabase) return null;

    let query = this.supabase
      .from('employees')
      .select(
        `
        *,
        person:people!employees_id_fkey!inner(*),
        documents:employee_documents(*),
        positions:employee_positions(*),
        contracts:employee_contracts(*),
        status_history:employee_status_history(*)
      `,
        options?.count ? { count: options.count } : undefined,
      )
      .eq('tenant_id', tenantId)
      .order('hire_date', { ascending: false });

    if (filters?.status) query = query.eq('status', filters.status);
    if (filters?.search) {
      const term = filters.search.replace(/,/g, ' ');
      // `!inner` no embed é obrigatório para que o filtro em `person.full_name`
      // afete a linha de `employees`; sem ele o PostgREST filtra apenas o embed
      // e devolve todos os funcionários (busca por nome aparentemente ignorada).
      query = query.or(
        `employee_code.ilike.%${term}%,person.full_name.ilike.%${term}%`,
      );
    }
    return query;
  }

  async findPage(
    tenantId: string,
    filters?: { status?: string; search?: string },
    pagination?: { limit?: number; offset?: number },
  ): Promise<EmployeesPageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };
    try {
      const query = this.buildListQuery(tenantId, filters, { count: 'exact' });
      if (!query) return { data: [], count: 0, error: null };
      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);
      if (error) return { data: [], count: 0, error: error as Error };
      return {
        data: (data || []).map((row) =>
          mapEmployee(row as EmployeeRow, {
            person: row.person,
            documents: row.documents,
            positions: row.positions,
            contracts: row.contracts,
            status_history: row.status_history,
          }),
        ),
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

  async findAll(
    tenantId: string,
    filters?: {
      status?: string;
      search?: string;
    },
  ): Promise<Employee[]> {
    if (!this.supabase) return [];
    const query = this.buildListQuery(tenantId, filters);
    if (!query) return [];
    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map((row) =>
      mapEmployee(row as EmployeeRow, {
        person: row.person,
        documents: row.documents,
        positions: row.positions,
        contracts: row.contracts,
        status_history: row.status_history,
      }),
    );
  }

  async findById(id: string, tenantId: string): Promise<Employee | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employees')
      .select(
        `
        *,
        person:people!employees_id_fkey(*),
        documents:employee_documents(*),
        positions:employee_positions(*),
        contracts:employee_contracts(*),
        status_history:employee_status_history(*)
      `,
      )
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;
    return mapEmployee(data as EmployeeRow, {
      person: data.person,
      documents: data.documents,
      positions: data.positions,
      contracts: data.contracts,
      status_history: data.status_history,
    });
  }

  async create(input: EmployeeCreateInput): Promise<Employee | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employees')
      .insert({
        id: input.id,
        tenant_id: input.tenant_id,
        employee_code: input.employee_code,
        hire_date: input.hire_date,
        termination_date: input.termination_date ?? null,
        salary: input.salary ?? null,
        status: input.status ?? 'active',
      })
      .select(
        `
        *,
        person:people!employees_id_fkey(*)
      `,
      )
      .single();

    if (error) throw error;
    if (!data) return null;
    return mapEmployee(data as EmployeeRow, {
      person: data.person,
    });
  }

  async update(
    id: string,
    tenantId: string,
    input: EmployeeUpdateInput,
  ): Promise<Employee | null> {
    if (!this.supabase) return null;

    const payload: Record<string, unknown> = {};
    if (input.employee_code !== undefined)
      payload.employee_code = input.employee_code;
    if (input.hire_date !== undefined) payload.hire_date = input.hire_date;
    if (input.termination_date !== undefined)
      payload.termination_date = input.termination_date;
    if (input.salary !== undefined) payload.salary = input.salary;
    if (input.status !== undefined) payload.status = input.status;

    const { data, error } = await this.supabase
      .from('employees')
      .update(payload)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select(
        `
        *,
        person:people!employees_id_fkey(*)
      `,
      )
      .single();

    if (error) throw error;
    if (!data) return null;
    return mapEmployee(data as EmployeeRow, {
      person: data.person,
    });
  }

  async remove(id: string, tenantId: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('employees')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);

    if (error) throw error;
  }

  // --- Novos métodos para employee_positions ---
  async createEmployeePosition(input: EmployeePositionCreateInput): Promise<EmployeePosition | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_positions')
      .insert({
        employee_id: input.employee_id,
        position_id: input.position_id,
        start_date: input.start_date,
        end_date: input.end_date ?? null,
      })
      .select(
        `
        *,
        position:positions(*, department:departments(*))
      `,
      )
      .single();

    if (error) throw error;
    return data as EmployeePosition | null;
  }

  async getEmployeePositions(employeeId: string): Promise<EmployeePosition[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_positions')
      .select(
        `
        *,
        position:positions(*, department:departments(*))
      `,
      )
      .eq('employee_id', employeeId)
      .order('start_date', { ascending: false });

    if (error) throw error;
    return (data || []) as EmployeePosition[];
  }

  async endCurrentPosition(employeeId: string, endDate: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('employee_positions')
      .update({ end_date: endDate })
      .eq('employee_id', employeeId)
      .is('end_date', null);
    if (error) throw error;
  }

  // --- Novos métodos para employee_contracts ---
  /**
   * Cria contrato de trabalho.
   *
   * O schema real de `employee_contracts` NÃO possui `salary_currency` nem
   * `salary_frequency` (eram enviados aqui e derrubavam o insert com
   * PGRST204 "column does not exist"). A moeda/frequência é exibida pela UI a
   * partir do campo `salary`; quando o banco ganhar as colunas, basta
   * reintroduzi-las com migration versionada.
   */
  async createEmployeeContract(input: EmployeeContractCreateInput): Promise<EmployeeContract | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_contracts')
      .insert({
        employee_id: input.employee_id,
        contract_type: input.contract_type,
        start_date: input.start_date,
        end_date: input.end_date ?? null,
        salary: input.salary ?? null,
        file_url: input.file_url ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return data as EmployeeContract | null;
  }

  async getEmployeeContracts(employeeId: string): Promise<EmployeeContract[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_contracts')
      .select('*')
      .eq('employee_id', employeeId)
      .order('start_date', { ascending: false });

    if (error) throw error;
    return (data || []) as EmployeeContract[];
  }

  async updateEmployeeContract(
    id: string,
    input: EmployeeContractUpdateInput,
  ): Promise<EmployeeContract | null> {
    if (!this.supabase) return null;

    const payload: Record<string, unknown> = {};
    if (input.contract_type !== undefined) payload.contract_type = input.contract_type;
    if (input.start_date !== undefined) payload.start_date = input.start_date;
    if (input.end_date !== undefined) payload.end_date = input.end_date;
    if (input.salary !== undefined) payload.salary = input.salary;
    // `salary_currency` / `salary_frequency` não existem no banco remoto.
    if (input.file_url !== undefined) payload.file_url = input.file_url;

    const { data, error } = await this.supabase
      .from('employee_contracts')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as EmployeeContract | null;
  }

  // --- Novos métodos para employee_documents ---
  /**
   * Cria documento do funcionário.
   *
   * Colunas reais de `employee_documents`: id, employee_id, document_type,
   * file_url, issue_date, expiry_date. Não existem `document_name`,
   * `document_url`, `is_verified` nem `notes`; enviá-los quebrava o insert.
   * O nome legível do arquivo passa a ser derivado de `file_url` na camada de
   * domínio.
   */
  async createEmployeeDocument(input: EmployeeDocumentCreateInput): Promise<EmployeeDocument | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_documents')
      .insert({
        employee_id: input.employee_id,
        document_type: input.document_type,
        file_url: input.document_url,
        issue_date: input.issue_date ?? null,
        expiry_date: input.expiry_date ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return data as EmployeeDocument | null;
  }

  async getEmployeeDocuments(employeeId: string): Promise<EmployeeDocument[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_documents')
      .select('*')
      .eq('employee_id', employeeId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []) as EmployeeDocument[];
  }

  // --- Novos métodos para employee_status_history ---
  /**
   * Registra transição de status.
   *
   * `employee_status_history` NÃO tem coluna `changed_by` e não existe a FK
   * `employee_status_history_changed_by_fkey` — portanto o insert com
   * `changed_by` e o embed `changed_by_person` falhavam. A autoria passa a ser
   * persistida em `notes` quando relevante (texto) e o histórico é lido sem o
   * join inexistente. Corrigir isso exigiria migration (coluna + FK), ainda não
   * autorizada.
   */
  async createEmployeeStatusHistory(input: EmployeeStatusHistoryCreateInput): Promise<EmployeeStatusHistory | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_status_history')
      .insert({
        employee_id: input.employee_id,
        status: input.status,
        start_date: input.start_date,
        end_date: input.end_date ?? null,
        notes: input.notes ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return data as EmployeeStatusHistory | null;
  }

  async getEmployeeStatusHistory(employeeId: string): Promise<EmployeeStatusHistory[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_status_history')
      .select('*')
      .eq('employee_id', employeeId)
      .order('start_date', { ascending: false });

    if (error) throw error;
    return (data || []) as EmployeeStatusHistory[];
  }

  // --- Validações ---
  /**
   * Verifica duplicidade de matrícula (`employee_code`).
   *
   * ATENÇÃO: a constraint de unicidade em `employees.employee_code` é GLOBAL
   * (não composta com `tenant_id`). Por isso a checagem ignora o tenant: se ela
   * filtrasse por tenant, a gravação passaria na validação e o banco rejeitaria
   * com erro cru. `tenantId` é mantido na assinatura por compatibilidade das
   * chamadas existentes.
   */
  async checkDuplicateEmployeeCode(
    _tenantId: string,
    employeeCode: string,
    excludeId?: string,
  ): Promise<boolean> {
    if (!this.supabase || !employeeCode) return false;
    let query = this.supabase.from('employees').select('id').eq('employee_code', employeeCode);
    if (excludeId) query = query.neq('id', excludeId);
    const { data, error } = await query.limit(1);
    if (error) throw error;
    return Boolean(data && data.length > 0);
  }
}

export const employeesRepository = new EmployeesRepository();