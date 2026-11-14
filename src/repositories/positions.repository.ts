import { SupabaseRepository } from './supabase.repository';
import type {
  Position,
  PositionCreateInput,
  PositionUpdateInput,
} from '@/types/domain/employee';
import type { Database } from '@/types/database';

type PositionRow = Database['public']['Tables']['positions']['Row'];

export interface PositionsPageResult {
  data: Position[];
  count: number;
  error: Error | null;
}

export class PositionsRepository extends SupabaseRepository {
  private mapRow(row: PositionRow): Position {
    return row as Position;
  }

  async findPage(
    tenantId: string,
    filters?: { search?: string; departmentId?: string | null },
    pagination?: { limit?: number; offset?: number },
  ): Promise<PositionsPageResult> {
    if (!this.supabase) return { data: [], count: 0, error: null };

    try {
      let query = this.supabase
        .from('positions')
        .select(
          `
          *,
          department:departments(*)
        `,
          { count: 'exact' },
        )
        .eq('tenant_id', tenantId)
        .order('title', { ascending: true });

      if (filters?.departmentId !== undefined) {
        if (filters.departmentId === null) {
          query = query.is('department_id', null);
        } else {
          query = query.eq('department_id', filters.departmentId);
        }
      }

      if (filters?.search) {
        const term = filters.search.trim();
        query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
      }

      const limit = Math.max(1, pagination?.limit ?? 20);
      const offset = Math.max(0, pagination?.offset ?? 0);
      const { data, error, count } = await query.range(offset, offset + limit - 1);

      if (error) return { data: [], count: 0, error: error as Error };

      return {
        data: (data || []).map((row) => this.mapRow(row as PositionRow)),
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

  async findAll(tenantId: string, departmentId?: string | null): Promise<Position[]> {
    if (!this.supabase) return [];

    try {
      let query = this.supabase
        .from('positions')
        .select(
          `
          *,
          department:departments(*)
        `,
        )
        .eq('tenant_id', tenantId)
        .order('title', { ascending: true });

      if (departmentId !== undefined) {
        if (departmentId === null) {
          query = query.is('department_id', null);
        } else {
          query = query.eq('department_id', departmentId);
        }
      }

      const { data, error } = await query;
      if (error) throw error;
      return (data || []).map((row) => this.mapRow(row as PositionRow));
    } catch {
      return [];
    }
  }

  async findById(id: string): Promise<Position | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('positions')
      .select(
        `
        *,
        department:departments(*)
      `,
      )
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data as PositionRow) : null;
  }

  async create(input: PositionCreateInput): Promise<Position | null> {
    if (!this.supabase) return null;
    const { data, error } = await this.supabase
      .from('positions')
      .insert({
        tenant_id: input.tenant_id,
        department_id: input.department_id ?? null,
        title: input.title,
        description: input.description ?? null,
        level: input.level ?? null,
      })
      .select(
        `
        *,
        department:departments(*)
      `,
      )
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as PositionRow) : null;
  }

  async update(id: string, input: PositionUpdateInput): Promise<Position | null> {
    if (!this.supabase) return null;

    const payload: Record<string, unknown> = {};
    if (input.department_id !== undefined) payload.department_id = input.department_id;
    if (input.title !== undefined) payload.title = input.title;
    if (input.description !== undefined) payload.description = input.description;
    if (input.level !== undefined) payload.level = input.level;

    if (Object.keys(payload).length === 0) {
      return this.findById(id);
    }

    const { data, error } = await this.supabase
      .from('positions')
      .update(payload)
      .eq('id', id)
      .select(
        `
        *,
        department:departments(*)
      `,
      )
      .single();

    if (error) throw error;
    return data ? this.mapRow(data as PositionRow) : null;
  }

  async remove(id: string): Promise<void> {
    if (!this.supabase) return;
    const { error } = await this.supabase
      .from('positions')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }
}

export const positionsRepository = new PositionsRepository();