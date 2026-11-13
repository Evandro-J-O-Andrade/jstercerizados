/**
 * Central de ambientes — não altera o destino pós-login do DispatcherMaster.
 * É acessada pela sidebar; não confundir com /dashboard/global (Central 24H).
 * Usa os contratos de navegação de useCellNavigation() como única fonte de células.
 * Não hardcodeia 26 links; exibe o que a sessão realmente autoriza.
 */
import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, ChevronRight, Grid2X2, List, Search, ShieldCheck, X,
} from 'lucide-react';
import { useAccount } from '@/contexts/AccountContext';
import { resolveIcon } from '@/utils/navigation-icons';
import { getModuleName } from './cell-navigation-model';
import { useCellNavigation } from './useCellNavigation';

const CATEGORY_LABELS: Record<string, string> = {
  rh: 'Pessoas e RH',
  recrutamento: 'Recrutamento e talentos',
  financeiro: 'Financeiro',
  contabilidade: 'Contabilidade',
  governance: 'Governança',
  'governança': 'Governança',
  plataforma: 'Plataforma e integrações',
  admin: 'Administração',
  operacoes: 'Operações',
  conteudo: 'Conteúdo e comunicação',
  outros: 'Outras áreas',
};

function prettyCategory(category: string) {
  return CATEGORY_LABELS[category] ?? category.replace(/[-_]/g, ' ');
}

function Metric({
  value, label, hint, icon: Icon,
}: {
  value: string | number;
  label: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}) {
  return (
    <div className="group rounded-xl border border-border bg-card p-4 shadow-sm transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[.11em] text-muted-foreground">{label}</p>
          <p className="mt-2 text-3xl font-bold tabular-nums tracking-tight text-foreground">{value}</p>
        </div>
        <span className="flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary">
          <Icon className="size-5" aria-hidden="true" />
        </span>
      </div>
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
    </div>
  );
}

export default function ModuleHubPage() {
  const { cells, isMaster } = useCellNavigation();
  const { identity } = useAccount();
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('todos');
  const [view, setView] = useState<'grid' | 'list'>('grid');
  const searchRef = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cell of cells) {
      const key = cell.category || 'outros';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()].sort((a, b) =>
      prettyCategory(a[0]).localeCompare(prettyCategory(b[0]), 'pt-BR'),
    );
  }, [cells]);

  const visible = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR');
    return cells.filter((cell) => {
      if (selectedCategory !== 'todos' && cell.category !== selectedCategory) return false;
      const haystack = [getModuleName(cell), cell.description, cell.category, cell.domain]
        .filter(Boolean).join(' ').toLocaleLowerCase('pt-BR');
      return haystack.includes(normalized);
    }).sort((a, b) => getModuleName(a).localeCompare(getModuleName(b), 'pt-BR'));
  }, [cells, query, selectedCategory]);

  const grouped = useMemo(() => {
    const result = new Map<string, typeof visible>();
    for (const cell of visible) {
      const group = cell.category || 'outros';
      result.set(group, [...(result.get(group) ?? []), cell]);
    }
    return [...result.entries()].sort((a, b) =>
      prettyCategory(a[0]).localeCompare(prettyCategory(b[0]), 'pt-BR'),
    );
  }, [visible]);

  const operationsDeclared = cells.reduce((acc, cell) => acc + cell.routes.filter((route) =>
    route.implementationStatus !== 'disabled' &&
    route.implementationStatus !== 'deprecated' &&
    route.implementationStatus !== 'coming_soon',
  ).length, 0);
  const globalCells = cells.filter((cell) => cell.scope === 'global').length;

  return (
    <main data-testid="module-hub" className="min-w-0 space-y-5 text-foreground">
      <header className="relative overflow-hidden rounded-2xl border border-border bg-card">
        <div className="absolute inset-x-0 top-0 h-1 bg-primary" />
        <div className="grid gap-5 px-5 py-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:px-7">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[.15em] text-primary">
              <ShieldCheck aria-hidden="true" className="size-4" />
              CHECK BOULER 24H <ChevronRight aria-hidden="true" className="size-3 text-muted-foreground" /> Catálogo canônico
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              {isMaster ? 'Centro de comando das células' : 'Seus ambientes de gestão'}
            </h1>
            <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
              Navegue pelos sistemas do seu contexto. Cada célula preserva suas próprias rotas,
              dashboard, processos, ações e controles de acesso.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
              <span className="font-semibold text-foreground">{identity.displayName || 'Usuário autenticado'}</span>
              <span>{identity.tenantLabel || (isMaster ? 'Governança global' : 'Contexto não selecionado')}</span>
            </div>
          </div>
          <div className="flex flex-wrap content-start gap-2 lg:max-w-64 lg:flex-col">
            {isMaster && <Link to="/dashboard/admin-master" className="inline-flex min-h-10 items-center justify-between gap-3 rounded-xl border border-border bg-background px-4 text-xs font-semibold transition hover:border-primary/40 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <ShieldCheck aria-hidden="true" className="size-4" /> Governança ROOT <ArrowRight aria-hidden="true" className="size-4" />
            </Link>}
            {isMaster && <Link to="/dashboard/global" className="inline-flex min-h-10 items-center justify-between gap-3 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              <Activity aria-hidden="true" className="size-4" /> Central 24H <ArrowRight aria-hidden="true" className="size-4" />
            </Link>}
          </div>
        </div>
      </header>

      <section aria-label="Resumo do catálogo" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <Metric icon={Grid2X2} value={cells.length} label="Células autorizadas" hint="Visíveis pelo contrato de navegação e permissões da sessão." />
        <Metric icon={List} value={categories.length} label="Áreas de gestão" hint="Agrupadas por domínio registrado no CellRegistry." />
        <Metric icon={ShieldCheck} value={operationsDeclared} label="Rotas declaradas" hint="Contratos de navegação; não é prova de CRUD homologado." />
        <Metric icon={Activity} value={globalCells} label="Células globais" hint="Escopo declarado. As ações ainda exigem autorização no servidor." />
      </section>

      {isMaster && cells.length !== 26 && (
        <div role="status" className="flex items-start gap-3 rounded-xl border border-warning/40 bg-warning/10 p-4 text-sm">
          <span className="mt-0.5 shrink-0" aria-hidden="true">!</span>
          <p><strong>Verificar catálogo ROOT:</strong> esta sessão recebeu {cells.length} de 26 células esperadas.
            Inspecione identidade, grants, escopos e filtros em <code>useCellNavigation</code> antes de concluir que houve revogação.
          </p>
        </div>
      )}

      <section aria-label="Pesquisa e filtros" className="rounded-2xl border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">Explorar módulos</h2>
            <p className="text-xs text-muted-foreground">{visible.length} de {cells.length} encontrados · resultados do catálogo autorizado</p>
          </div>
          <div className="flex w-full gap-2 sm:w-auto">
            <label className="relative min-w-0 flex-1 sm:w-80">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <span className="sr-only">Pesquisar módulo</span>
              <input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                placeholder="Nome, domínio ou função..."
                className="h-11 w-full rounded-xl border border-input bg-background pl-10 pr-10 text-sm placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary" />
              {query && <button type="button" aria-label="Limpar pesquisa" onClick={() => { setQuery(''); searchRef.current?.focus(); }}
                className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-primary">
                <X aria-hidden="true" className="size-4" />
              </button>}
            </label>
            <div className="flex rounded-xl border border-border bg-background p-1" role="group" aria-label="Modo de exibição">
              <button type="button" aria-label="Ver em grade" aria-pressed={view === 'grid'} onClick={() => setView('grid')} className={`rounded-lg p-2 ${view === 'grid' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}><Grid2X2 className="size-5" /></button>
              <button type="button" aria-label="Ver em lista" aria-pressed={view === 'list'} onClick={() => setView('list')} className={`rounded-lg p-2 ${view === 'list' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}><List className="size-5" /></button>
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Filtrar por área">
          <button type="button" aria-pressed={selectedCategory === 'todos'} onClick={() => setSelectedCategory('todos')}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-primary ${selectedCategory === 'todos' ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}>
            Todos · {cells.length}
          </button>
          {categories.map(([key, count]) => <button type="button" key={key} aria-pressed={selectedCategory === key}
            onClick={() => setSelectedCategory(key)} className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-primary ${selectedCategory === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:border-primary/50 hover:text-foreground'}`}>
            {prettyCategory(key)} · {count}
          </button>)}
        </div>
      </section>

      {visible.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-border bg-card px-5 py-14 text-center" aria-live="polite">
          <Search aria-hidden="true" className="mx-auto size-8 text-muted-foreground" />
          <h2 className="mt-3 font-semibold">Nenhuma célula encontrada</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ajuste a pesquisa ou o filtro. Nenhum link será inventado.</p>
          <button type="button" onClick={() => { setQuery(''); setSelectedCategory('todos'); }} className="mt-4 rounded-lg border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">Limpar filtros</button>
        </section>
      ) : grouped.map(([category, modules]) => (
        <section key={category} aria-label={prettyCategory(category)} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2">
            <h2 className="flex items-center gap-2 text-sm font-bold tracking-tight"><span className="h-4 w-1 rounded-full bg-primary" />{prettyCategory(category)}</h2>
            <span className="text-xs tabular-nums text-muted-foreground">{modules.length} {modules.length === 1 ? 'célula' : 'células'}</span>
          </div>
          <div className={view === 'grid' ? 'grid gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4' : 'grid gap-2'}>
            {modules.map((cell) => {
              const Icon = resolveIcon(cell.navigation?.icon);
              return <Link to={cell.homeRoute!} key={cell.id}
                className={`group relative min-w-0 rounded-xl border border-border bg-card transition hover:border-primary/50 hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${view === 'grid' ? 'flex min-h-40 flex-col p-4' : 'flex items-center gap-3 px-4 py-3'}`}>
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/15 bg-primary/10 text-primary"><Icon aria-hidden="true" className="size-5" /></span>
                <div className={`min-w-0 ${view === 'grid' ? 'mt-3' : 'flex-1'}`}>
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="truncate text-sm font-bold group-hover:text-primary">{getModuleName(cell)}</h3>
                    {view === 'grid' && <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground group-hover:text-primary" />}
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{cell.description || 'Módulo registrado na plataforma'}</p>
                </div>
                <div className={view === 'grid' ? 'mt-auto flex items-center justify-between gap-2 pt-4' : 'hidden gap-2 sm:flex'}>
                  <span className="text-[10px] font-medium text-muted-foreground">{cell.scope === 'global' ? 'Global' : 'Tenant'}</span>
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-primary">Abrir <ArrowRight className="size-3" /></span>
                </div>
              </Link>;
            })}
          </div>
        </section>
      ))}

      <footer className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <strong className="text-foreground">Estado do catálogo:</strong> os totais mostram registros e rotas declaradas,
        não disponibilidade de serviços. Integridade operacional, probes e heartbeats pertencem à Central 24H;
        leitura e escrita continuam protegidas por RBAC/RLS/guards. <span className="inline-flex items-center gap-1">Não há CTAs simulados.</span>
      </footer>
    </main>
  );
}
