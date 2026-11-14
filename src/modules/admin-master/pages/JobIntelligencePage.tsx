/**
 * Página de Inteligência de Vagas — Admin Master.
 *
 * Painel de leitura para análise e recomendação de vagas.
 * Não altera o banco remoto nem a ordem de publicação.
 */

import { Suspense, lazy } from 'react';
import { RouteLoadingFallback } from '@/components/ui/RouteLoadingFallback';

const JobIntelligenceDashboard = lazy(() =>
  import('./JobIntelligenceDashboard').then((m) => ({ default: m.JobIntelligenceDashboard })),
);

export default function JobIntelligencePage() {
  return (
    <Suspense fallback={<RouteLoadingFallback />}>
      <JobIntelligenceDashboard />
    </Suspense>
  );
}