/**
 * Repositório administrativo de vagas — Admin Master.
 *
 * Contrato de leitura para análise de inteligência de vagas.
 * A autorização real é aplicada por RBAC na UI/rotas e por RLS no Supabase.
 * Este repositório NÃO escreve no banco: ésomente leitura.
 */

import { getSupabaseClient } from '@/lib/supabase';
import type { Database } from '@/types/database';

type JobRow = Database['public']['Tables']['jobs']['Row'];

export interface AdminJobCompanyRef {
  id: string | null;
  name: string | null;
  trading_name: string | null;
  logo_url: string | null;
}

export interface AdminJobListItem extends JobRow {
  company: AdminJobCompanyRef | null;
  applications_count: number;
  matches_count: number;
}

export interface AdminJobFilters {
  search?: string;
  status?: string | string[];
  company_id?: string;
  contract_type?: string | string[];
  work_mode?: string | string[];
  seniority?: string | string[];
  city?: string;
  state?: string;
  tenant_id?: string;
  limit?: number;
  offset?: number;
}

export interface AdminJobRepository {
  list(filters?: AdminJobFilters): Promise<AdminJobListItem[]>;
  getById(id: string): Promise<AdminJobListItem | null>;
}

export function createAdminJobRepository(): AdminJobRepository {
  return {
    async list(filters?: AdminJobFilters): Promise<AdminJobListItem[]> {
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error('Supabase não configurado.');
      }

      let query = supabase
        .from('jobs')
        .select(
          `
          *,
          companies (
            id,
            name,
            trading_name,
            logo_url
          )
        `,
        )
        .order('created_at', { ascending: false });

      if (filters?.tenant_id) {
        query = query.eq('tenant_id', filters.tenant_id);
      }
      if (filters?.status) {
        const statuses = Array.isArray(filters.status)
          ? filters.status
          : [filters.status];
        query = query.in('status', statuses);
      }
      if (filters?.company_id) {
        query = query.eq('company_id', filters.company_id);
      }
      if (filters?.contract_type) {
        const types = Array.isArray(filters.contract_type)
          ? filters.contract_type
          : [filters.contract_type];
        query = query.in('contract_type', types);
      }
      if (filters?.work_mode) {
        const modes = Array.isArray(filters.work_mode)
          ? filters.work_mode
          : [filters.work_mode];
        query = query.in('work_mode', modes);
      }
      if (filters?.seniority) {
        const seniorities = Array.isArray(filters.seniority)
          ? filters.seniority
          : [filters.seniority];
        query = query.in('seniority', seniorities);
      }
      if (filters?.city) {
        query = query.ilike('city', `%${filters.city}%`);
      }
      if (filters?.state) {
        query = query.eq('state', filters.state);
      }
      if (filters?.search) {
        query = query.or(
          `title.ilike.%${filters.search}%,description.ilike.%${filters.search}%,requirements.ilike.%${filters.search}%,city.ilike.%${filters.search}%`,
        );
      }

      const limit = filters?.limit ?? 200;
      const offset = filters?.offset ?? 0;
      query = query.range(offset, offset + limit - 1);

      const { data, error } = await query;
      if (error) throw error;

      const rows = (data ?? []) as Array<
        JobRow & {
          companies?: AdminJobCompanyRef | null;
        }
      >;

      // Contagens separadas para applications_count e matches_count.
      // Fazemos uma segunda consulta para obter contagens de matches por vaga.
      const jobIds = rows.map((r) => r.id);
      const matchCounts = new Map<string, number>();
      if (jobIds.length > 0) {
        const { data: matchData, error: matchError } = await supabase
          .from('job_matches')
          .select('job_id')
          .in('job_id', jobIds);
        if (!matchError && matchData) {
          for (const m of matchData) {
            matchCounts.set(m.job_id, (matchCounts.get(m.job_id) ?? 0) + 1);
          }
        }
      }

      return rows.map((row) => {
        const { companies, ...rest } = row;
        return {
          ...rest,
          company: companies ?? null,
          matches_count: matchCounts.get(row.id) ?? 0,
        };
      });
    },

    async getById(id: string): Promise<AdminJobListItem | null> {
      const supabase = getSupabaseClient();
      if (!supabase) {
        throw new Error('Supabase não configurado.');
      }

      const { data, error } = await supabase
        .from('jobs')
        .select(
          `
          *,
          companies (
            id,
            name,
            trading_name,
            logo_url
          )
        `,
        )
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      const row = data as JobRow & { companies?: AdminJobCompanyRef | null };
      const { companies, ...rest } = row;

      // Contagem de matches para esta vaga.
      const { count: matchCount } = await supabase
        .from('job_matches')
        .select('*', { count: 'exact', head: true })
        .eq('job_id', id);

      return {
        ...rest,
        company: companies ?? null,
        matches_count: matchCount ?? 0,
      };
    },
  };
}