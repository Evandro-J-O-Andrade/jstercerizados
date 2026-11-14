/**
 * Serviço de inteligência de vagas — Admin Master.
 *
 * Camada de domínio para análise de vagas. Apenas leitura.
 * A autorização real é aplicada por RBAC na UI/rotas e por RLS no Supabase.
 */

import {
  createAdminJobRepository,
  type AdminJobListItem,
  type AdminJobRepository,
} from '../repositories/jobs.repository';

export interface JobIntelligenceSnapshot {
  jobs: AdminJobListItem[];
  loading: boolean;
  error: string | null;
}

export interface JobIntelligenceService {
  listJobs(): Promise<JobIntelligenceSnapshot>;
}

export function createJobIntelligenceService(): JobIntelligenceService {
  const repo: AdminJobRepository = createAdminJobRepository();

  return {
    async listJobs(): Promise<JobIntelligenceSnapshot> {
      try {
        const jobs = await repo.list();
        return { jobs, loading: false, error: null };
      } catch (error) {
        return {
          jobs: [],
          loading: false,
          error: error instanceof Error ? error.message : 'Erro ao listar vagas.',
        };
      }
    },
  };
}