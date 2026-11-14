import { Briefcase, Building2, TrendingUp, Users } from 'lucide-react';
import { Alert, SectionLoader } from '@/components/feedback';
import { useJobIntelligence } from '../hooks/useJobIntelligence';

function StatCard({ label, value, hint }: { label: string; value: string | number; hint: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-foreground">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

export function JobIntelligenceDashboard() {
  const { jobs, loading, error, reload } = useJobIntelligence();

  if (loading) {
    return (
      <div className="space-y-4 p-4 md:p-6" aria-busy="true" aria-live="polite">
        <SectionLoader message="Carregando inteligência de vagas..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="space-y-3 p-4 md:p-6">
        <Alert type="error" message={error} />
        <button
          type="button"
          className="rounded-md border border-border bg-background px-3 py-2 text-sm font-medium hover:bg-muted"
          onClick={() => void reload()}
        >
          Tentar novamente
        </button>
      </div>
    );
  }

  const total = jobs.length;
  const open = jobs.filter((j) => j.status === 'published').length;
  const closed = jobs.filter((j) => ['closed', 'archived', 'expired', 'draft', 'hired'].includes(j.status)).length;
  const withoutViews = jobs.filter((j) => (j.views_count ?? 0) === 0).length;
  const companies = new Set(jobs.map((j) => j.company?.id ?? j.company?.name).filter(Boolean)).size;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <header className="space-y-1">
        <h1 className="flex items-center gap-2 text-xl font-semibold text-foreground">
          <TrendingUp className="h-5 w-5 text-primary" aria-hidden="true" />
          Inteligência de Vagas
        </h1>
        <p className="text-sm text-muted-foreground">
          Análise e recomendações internas com base em dados disponíveis. Este painel não altera a ordem de publicação.
        </p>
      </header>

      <section aria-label="Indicadores principais" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Vagas analisadas" value={total} hint="Total retornado conforme permissões" />
        <StatCard label="Publicadas" value={open} hint="Status publicado" />
        <StatCard label="Encerradas/rascunhos" value={closed} hint="Fechadas, arquivadas, expiradas, contratadas ou rascunho" />
        <StatCard label="Sem visualizações" value={withoutViews} hint="views_count igual a zero ou ausente" />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Building2 className="h-4 w-4" aria-hidden="true" /> Empresas com vagas
          </h2>
          <p className="mt-2 text-2xl font-semibold">{companies}</p>
          <p className="text-xs text-muted-foreground">Empresas distintas vinculadas às vagas listadas.</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Users className="h-4 w-4" aria-hidden="true" /> Candidaturas e correspondências
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Indicadores por vaga dependem dos campos e contagens disponíveis (applications_count, matches). Ausência de dados indica informação indisponível.
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4" aria-label="Oportunidades de destaque">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Briefcase className="h-4 w-4" aria-hidden="true" /> Oportunidades de destaque (recomendações)
        </h2>
        {jobs.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Nenhuma vaga disponível para análise com os dados acessíveis.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {jobs.slice(0, 10).map((job) => {
              const views = job.views_count ?? 0;
              const apps = job.applications_count ?? 0;
              const reasons: string[] = [];
              if (views === 0) reasons.push('Sem visualizações registradas (possível baixa visibilidade).');
              if (views > 0 && apps === 0) reasons.push('Há visualizações sem candidaturas (hipótese analítica).');
              if (job.expires_at) reasons.push('Verificar prazo de publicação.');
              return (
                <li key={job.id} className="rounded-lg border border-border/60 p-3">
                  <p className="font-medium text-foreground">{job.title || 'Vaga sem título'}</p>
                  <p className="text-xs text-muted-foreground">
                    Status: {job.status ?? '—'} · Visualizações: {views} · Candidaturas: {apps}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {reasons.length > 0 ? reasons.join(' ') : 'Sem alertas automáticos com os dados atuais.'}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-3 text-xs text-muted-foreground">
          Recomendações são hipóteses analíticas baseadas em campos confirmados; não modificam automaticamente vagas públicas.
        </p>
      </section>
    </div>
  );
}
