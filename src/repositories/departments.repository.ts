import { SupabaseRepository } from './supabase.repository';
import type {
  Department,
  DepartmentCreateInput,
  DepartmentUpdateInput,
} from '@/types/domain/employee';
import type { Database } from '@/types/database';

type DepartmentRow = Database['public']['Tables']['departments']['Row'];

export interface DepartmentsPageResult {
  data: Department[];
  count: number;
  error: Error | null;
}

export class DepartmentsRepository extends SupabaseRepository {
  private mapRow(row: DepartmentRow): Department {
    return row as Department;
  }

  async findPage(
    tenantId: string,
    filters?: { search?: string },
    pagination?: { limit?: number; offset?: number },
  ): Promise<DepartmentsPageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };

    try {
      let query = this.supabase
        .from('departments')
        .select('*', { count: 'exact' })
        .eq('tenant_id', tenantId)
        .order('name', { ascending: true });

      if (filters?.search) {
        const term = filters.search.trim();
        query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%`);
      }

      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);

      if (error) return { data: [], count: 0, error: error as Error };

      return {
        data: (data || []).map((row) => this.mapRow(row as DepartmentRow)),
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

  async findAll(tenantId: string): Promise<Department[]> {
    if (!this.supabase) return [];

    try {
      const { data, error } = await this.supabase
        .from('departments')
        .select('*')
        .eq('tenant_id', tenantId)
        .order('name', { ascending: true });

      if (error) throw error;
      return (data || []).map((row) => this.mapRow(row as DepartmentRow));
    } catch {
      return [];
    }
  }

  async findById(id: string): Promise<Department | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('departments')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data as DepartmentRow) : null;
  }

  async create(input: DepartmentCreateInput): Promise<Department | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('departments')
      .insert({
        tenant_id: input.tenant_id,
        name: input.name,
        description: input.description ?? null,
        parent_id: input.parent_id ?? null,
      })
      .select()
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as DepartmentRow) : null;
  }

  async update(id: string, input: DepartmentUpdateInput): Promise<Department | null> {
    if (!this.supabase) return null;

    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name;
    if (input.description !== undefined) payload.description = input.description;
    if (input.parent_id !== undefined) payload.parent_id = input.parent_id;

    if (Object.keys(payload).length === 0) {
      return this.findById(id);
    }

    const { data, error } = await this.supabase
      .from('departments')
      .update(payload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as DepartmentRow) : null;
  }

  async remove(id: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('departments')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async getDepartmentTree(tenantId: string): Promise<Department[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('departments')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('name', { ascending: true });

    if (error) throw error;
    return (data || []) as Department[];
  }
}

export const departmentsRepository = new DepartmentsRepository();