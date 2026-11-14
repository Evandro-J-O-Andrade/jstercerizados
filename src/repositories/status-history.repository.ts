import { SupabaseRepository } from './supabase.repository';
import type {
  EmployeeStatusHistory,
  EmployeeStatusHistoryCreateInput,
} from '@/types/domain/employee';
import type { Database } from '@/types/database';

type StatusHistoryRow = Database['public']['Tables']['employee_status_history']['Row'];

export interface StatusHistoryPageResult {
  data: EmployeeStatusHistory[];
  count: number;
  error: Error | null;
}

export class StatusHistoryRepository extends SupabaseRepository {
  private mapRow(row: StatusHistoryRow): EmployeeStatusHistory {
    return row as EmployeeStatusHistory;
  }

  async findByEmployee(employeeId: string): Promise<EmployeeStatusHistory[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('employee_status_history')
      .select('*')
      .eq('employee_id', employeeId)
      .order('start_date', { ascending: false });

    if (error) throw error;
    return (data || []).map((row) => this.mapRow(row as StatusHistoryRow));
  }

  async findPage(
    tenantId: string,
    filters?: { employeeId?: string; status?: string },
    pagination?: { limit?: number; offset?: number },
  ): Promise<StatusHistoryPageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };

    try {
      let query = this.supabase
        .from('employee_status_history')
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
      if (filters?.status) {
        query = query.eq('status', filters.status);
      }

      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);

      if (error) return { data: [], count: 0, error: error as Error };

      return {
        data: (data || []).map((row) => this.mapRow(row as StatusHistoryRow)),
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

  async findById(id: string): Promise<EmployeeStatusHistory | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('employee_status_history')
      .select(
        `
*`,
      )
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data as StatusHistoryRow) : null;
  }

  async create(input: EmployeeStatusHistoryCreateInput): Promise<EmployeeStatusHistory | null> {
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
      .select(
        `
*`,
      )
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as StatusHistoryRow) : null;
  }

  async remove(id: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('employee_status_history')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}

export const statusHistoryRepository = new StatusHistoryRepository();