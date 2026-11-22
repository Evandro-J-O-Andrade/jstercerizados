/** Modelo ilustrativo. Integrar com rotas, permissions e repos atuais — NÃO adicionar outro Shell. */
import type { DashboardMetric } from '@/components/dashboard/dashboard-model';
import {
  DashboardCard,
  DashboardMetricGrid,
  DashboardSection,
  DashboardSkeleton,
  DashboardErrorState,
} from '@/components/dashboard';

type QueueItem = { id: string; title: string; slug: string; authorLabel: string; updatedAt: string };
type Column = { status: string; label: string; items: QueueItem[] };
type Props = {
  metrics: DashboardMetric[];
  columns: Column[]; // vieram do repository autorizado; não hardcodar métricas
  loading: boolean;
  error: string | null;
  onCreateArticle: () => void;
  onOpenArticle: (id: string) => void;
  onRefresh: () => void;
};

export function EditorialDashboardComposition({metrics,columns,loading,error,onCreateArticle,onOpenArticle,onRefresh}: Props) {
  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardErrorState message={error} />;
  return (
    <main className="min-w-0 space-y-6" aria-label="Gestão editorial J&S">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-medium uppercase tracking-wide text-primary">J&S • CMS</p>
          <h1 className="text-2xl font-semibold text-foreground">Central Editorial</h1>
          <p className="text-sm text-muted-foreground">Publique conteúdos confiáveis e acompanhe revisões.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={onRefresh} className="rounded-lg border border-border px-4 py-2 text-sm">Atualizar</button>
          <button type="button" onClick={onCreateArticle} className="js-editorial-action rounded-lg px-4 py-2 text-sm font-semibold">Novo artigo</button>
        </div>
      </header>
      <DashboardMetricGrid>{metrics.map(metric => <DashboardCard key={metric.id} metric={metric}/>)}</DashboardMetricGrid>
      <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <DashboardSection title="Fluxo editorial" description="Pautas e matérias por situação" className="min-w-0">
          {columns.length === 0 ? <p className="text-sm text-muted-foreground">Nenhuma pauta cadastrada.</p> : (
            <div className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 2xl:grid-cols-3">
              {columns.map(col => <section key={col.status} aria-label={col.label} className="min-w-0 rounded-xl border border-border bg-muted/30 p-3">
                <div className="mb-3 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{col.label}</h3><span className="text-xs text-muted-foreground">{col.items.length}</span></div>
                <div className="space-y-2">{col.items.map(item => <button key={item.id} type="button" onClick={() => onOpenArticle(item.id)} className="w-full rounded-lg border border-border bg-card p-3 text-left focus-visible:ring-2 focus-visible:ring-primary">
                  <span className="block text-sm font-semibold">{item.title}</span>
                  <span className="mt-1 block text-xs text-muted-foreground">{item.authorLabel} • {item.updatedAt}</span>
                </button>)}</div>
              </section>)}
            </div>
          )}
        </DashboardSection>
        <aside className="min-w-0 space-y-6" aria-label="Ações editoriais">
          <DashboardSection title="Próximas ações" description="Selecione uma matéria para revisar">
            <p className="text-sm text-muted-foreground">Use a fila real do CMS. Não simular matérias, autores ou métricas.</p>
          </DashboardSection>
          <DashboardSection title="Qualidade de publicação">
            <p className="text-sm text-muted-foreground">Checar fonte, revisão, autorização, imagem, canonical e HTML rastreável.</p>
          </DashboardSection>
        </aside>
      </div>
    </main>
  );
}
