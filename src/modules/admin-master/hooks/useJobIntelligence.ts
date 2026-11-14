/**
 * Hook para inteligência de vagas — Admin Master.
 *
 * Fornece dados analíticos de vagas para o painel de inteligência.
 * Apenas leitura. A autorização real é aplicada por RBAC na UI/rotas e por RLS no Supabase.
 */

import { useState, useEffect, useCallback } from 'react';
import {
  createJobIntelligenceService,
  type JobIntelligenceSnapshot,
} from '../services/jobs-intelligence.service';

export function useJobIntelligence() {
  const [state, setState] = useState<JobIntelligenceSnapshot>({
    jobs: [],
    loading: true,
    error: null,
  });

  const load = useCallback(async () => {
    setState((prev) => ({ ...prev, loading: true, error: null }));
    const service = createJobIntelligenceService();
    const snapshot = await service.listJobs();
    setState(snapshot);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}