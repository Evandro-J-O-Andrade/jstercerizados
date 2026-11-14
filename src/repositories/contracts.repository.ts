import { SupabaseRepository } from './supabase.repository';
import type {
  EmployeeContract,
  EmployeeContractCreateInput,
  EmployeeContractUpdateInput,
} from '@/types/domain/employee';
import type { Database } from '@/types/database';

type ContractRow = Database['public']['Tables']['employee_contracts']['Row'];

export interface ContractsPageResult {
  data: EmployeeContract[];
  count: number;
  error: Error | null;
}

export class ContractsRepository extends SupabaseRepository {
  private mapRow(row: ContractRow): EmployeeContract {
    return row as EmployeeContract;
  }

  async findByEmployee(employeeId: string): Promise<EmployeeContract[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_contracts')
      .select('*')
      .eq('employee_id', employeeId)
      .order('start_date', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => this.mapRow(row as ContractRow));
  }

  async findPage(
    tenantId: string,
    filters?: { employeeId?: string; contractType?: string },
    pagination?: { limit?: number; offset?: number },
  ): Promise<ContractsPageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };

    try {
      let query = this.supabase
        .from('employee_contracts')
        .select(
          `
          *,
          employee:employees!inner(tenant_id)
        `,
          { count: 'exact' },
        )
        .eq('employee.tenant_id', tenantId)
        .order('start_date', { ascending: false });

      if (filters?.employeeId) {
        query = query.eq('employee_id', filters.employeeId);
      }
      if (filters?.contractType) {
        query = query.eq('contract_type', filters.contractType);
      }

      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);

      if (error) return { data: [], count: 0, error: error as Error };

      return {
        data: (data || []).map((row) => this.mapRow(row as ContractRow)),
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

  async findById(id: string): Promise<EmployeeContract | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_contracts')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data as ContractRow) : null;
  }

  /**
   * Cria contrato de trabalho.
   *
   * `employee_contracts` NÃO possui `salary_currency` nem `salary_frequency` no
   * banco remoto; enviá-los causava PGRST204 e falhava a admissão inteira.
   */
  async create(input: EmployeeContractCreateInput): Promise<EmployeeContract | null> {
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
    return data ? this.mapRow(data as ContractRow) : null;
  }

  async update(id: string, input: EmployeeContractUpdateInput): Promise<EmployeeContract | null> {
    if (!this.supabase) return null;

    const payload: Record<string, unknown> = {};
    if (input.contract_type !== undefined) payload.contract_type = input.contract_type;
    if (input.start_date !== undefined) payload.start_date = input.start_date;
    if (input.end_date !== undefined) payload.end_date = input.end_date;
    if (input.salary !== undefined) payload.salary = input.salary;
    if (input.file_url !== undefined) payload.file_url = input.file_url;

    if (Object.keys(payload).length === 0) {
      return this.findById(id);
    }

    const { data, error } = await this.supabase
      .from('employee_contracts')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as ContractRow) : null;
  }

  async remove(id: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('employee_contracts')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async getActiveContract(employeeId: string): Promise<EmployeeContract | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_contracts')
      .select('*')
      .eq('employee_id', employeeId)
      .or('end_date.is.null,end_date.gte.' + new Date().toISOString().split('T')[0])
      .order('start_date', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data as ContractRow) : null;
  }
}

export const contractsRepository = new ContractsRepository();