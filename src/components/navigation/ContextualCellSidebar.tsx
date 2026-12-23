/**
 * CHECK BOULER 24H — ÚNICA sidebar do AppShell.
 * Home Master/Central: seletor global. Dentro da célula: apenas sua navegação.
 * Sem menu legado, sem páginas do domínio vizinho e sem segundo shell.
 */
import { useState, type ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Grid2X2,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useAccount } from '@/contexts/AccountContext';
import { resolveIcon } from '@/utils/navigation-icons';
import { cn } from '@/utils';
import {
  DEFAULT_NAV_SECTION_LABEL,
  getModuleName,
  type NavEntry,
} from './cell-navigation-model';
import { useCellNavigation } from './useCellNavigation';

interface SidebarProps {
  isOpen?: boolean;
  onClose?: () => void;
  onNavigate?: () => void;
  className?: string;
}

const NAV_LINK_STYLE =
  'group flex min-h-10 items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

function SidebarLink({
  href,
  label,
  icon,
  collapsed,
  onNavigate,
  end,
}: {
  href: string;
  label: string;
  icon: ReactNode;
  collapsed: boolean;
  onNavigate(): void;
  end?: boolean;
}) {
  return (
    <NavLink
      to={href}
      end={end}
      title={collapsed ? label : undefined}
      aria-label={collapsed ? label : undefined}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          NAV_LINK_STYLE,
          collapsed && 'justify-center px-2',
          isActive
            ? 'bg-primary/10 text-primary ring-primary/20 font-semibold ring-1'
            : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground',
        )
      }
    >
      <span className="flex size-[18px] shrink-0 items-center justify-center [&>svg]:size-[18px]">
        {icon}
      </span>
      {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {!collapsed && (
        <ChevronRight
          aria-hidden="true"
          className="size-3.5 shrink-0 opacity-40 group-hover:opacity-70"
        />
      )}
    </NavLink>
  );
}

function SideSection({
  title,
  collapsed,
  children,
}: {
  title: string;
  collapsed: boolean;
  children: ReactNode;
}) {
  return (
    <section className="mt-5" aria-label={title}>
      {!collapsed && (
        <h3 className="text-muted-foreground mb-2 px-3 text-[10px] font-bold tracking-[.18em] uppercase">
          {title}
        </h3>
      )}
      <div className="space-y-1">{children}</div>
    </section>
  );
}

/**
 * Agrupa as entradas por seção, preservando a ordem de declaração do contrato.
 *
 * Células sem `section` própria continuam usando os rótulos padrão por `group`
 * ("Visão geral", "Gestão e processos", "Ações autorizadas"), de modo que o
 * comportamento das demais células permanece idêntico.
 */
function groupEntriesBySection(
  entries: readonly NavEntry[],
): Array<{ key: string; items: NavEntry[] }> {
  const order: string[] = [];
  const bySection = new Map<string, NavEntry[]>();
  for (const entry of entries) {
    const key = entry.section ?? DEFAULT_NAV_SECTION_LABEL[entry.group];
    const bucket = bySection.get(key);
    if (bucket) {
      bucket.push(entry);
      continue;
    }
    bySection.set(key, [entry]);
    order.push(key);
  }
  return order.map((key) => ({ key, items: bySection.get(key) ?? [] }));
}

export function ContextualCellSidebar({
  isOpen = false,
  onClose,
  onNavigate,
  className,
}: SidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { identity } = useAccount();
  const { cells, activeCell, entries, isMaster, masterHome } =
    useCellNavigation();
  const close = () => {
    onNavigate?.();
    onClose?.();
  };
  const sections = groupEntriesBySection(entries);
  const overviewSection = sections.find(
    (section) => section.items[0]?.group === 'overview',
  );
  const operationalSections = sections.filter(
    (section) => section !== overviewSection,
  );
  const filteredCells = cells
    .filter((cell) =>
      `${getModuleName(cell)} ${cell.description || ''}`
        .toLocaleLowerCase('pt-BR')
        .includes(query.trim().toLocaleLowerCase('pt-BR')),
    )
    .sort((a, b) => getModuleName(a).localeCompare(getModuleName(b), 'pt-BR'));

  return (
    <>
      {isOpen && (
        <button
          type="button"
          aria-label="Fechar menu"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/55 backdrop-blur-[2px] lg:hidden"
        />
      )}
      <aside
        data-testid="check-bouler-contextual-sidebar"
        aria-label={
          activeCell
            ? `Menu do módulo ${getModuleName(activeCell)}`
            : 'Navegação global'
        }
        className={cn(
          'border-border bg-background text-foreground fixed inset-y-0 left-0 z-40 flex h-dvh shrink-0 flex-col overflow-hidden border-r shadow-xl transition-[width,transform] duration-200 lg:relative lg:translate-x-0 lg:shadow-none',
          collapsed ? 'w-[72px]' : 'w-[260px]',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          className,
        )}
      >
        <header className="border-border flex min-h-[74px] shrink-0 items-center justify-between gap-2 border-b px-3">
          {!collapsed && (
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                <ShieldCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <div className="text-foreground truncate text-[13px] font-bold tracking-wide">
                  CHECK BOULER 24H
                </div>
                <div className="text-muted-foreground truncate text-[10px]">
                  J&S Empregos LTDA
                </div>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((value) => !value)}
            aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
            title={collapsed ? 'Expandir menu' : 'Recolher menu'}
            className="text-muted-foreground hover:bg-accent hover:text-accent-foreground rounded-lg p-2"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-5" />
            ) : (
              <PanelLeftClose className="size-5" />
            )}
          </button>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="text-muted-foreground rounded-lg p-1 lg:hidden"
          >
            <X className="size-4" />
          </button>
        </header>

        <div className="scrollbar-hide min-h-0 flex-1 overflow-y-auto px-3 pb-5">
          {activeCell ? (
            <>
              <div className="mt-4 space-y-2">
                <Link
                  to="/dashboard/modulos"
                  onClick={close}
                  title="Trocar de módulo"
                  className={cn(
                    NAV_LINK_STYLE,
                    'bg-accent/50 text-primary hover:bg-accent',
                    collapsed && 'justify-center px-2',
                  )}
                >
                  <ArrowLeft className="size-[18px] shrink-0" />
                  {!collapsed && (
                    <span className="flex-1 truncate font-semibold">
                      Todos os módulos
                    </span>
                  )}
                </Link>
                <div
                  className={cn(
                    'border-border bg-background rounded-xl border p-3',
                    collapsed && 'p-2',
                  )}
                >
                  {(() => {
                    const Icon = resolveIcon(activeCell.navigation?.icon);
                    return (
                      <Icon
                        className="text-primary size-6"
                        aria-hidden="true"
                      />
                    );
                  })()}
                  {!collapsed && (
                    <>
                      <p className="text-primary mt-3 text-[10px] font-semibold tracking-[.18em] uppercase">
                        Ambiente ativo
                      </p>
                      <p className="text-foreground mt-1 text-base leading-tight font-bold">
                        {getModuleName(activeCell)}
                      </p>
                      <p className="text-muted-foreground mt-1.5 line-clamp-2 text-xs leading-relaxed">
                        {activeCell.description ||
                          'Gestão especializada da célula'}
                      </p>
                    </>
                  )}
                </div>
              </div>
              <nav aria-label={`Recursos do ${getModuleName(activeCell)}`}>
                {overviewSection && overviewSection.items.length > 0 && (
                  <SideSection
                    title={overviewSection.key}
                    collapsed={collapsed}
                  >
                    {overviewSection.items.map((entry) => {
                      const Icon = resolveIcon(entry.icon);
                      return (
                        <SidebarLink
                          key={entry.path}
                          href={entry.path}
                          label={entry.label}
                          end={true}
                          icon={<Icon />}
                          collapsed={collapsed}
                          onNavigate={close}
                        />
                      );
                    })}
                  </SideSection>
                )}
                {operationalSections.map((section) => (
                  <SideSection
                    key={section.key}
                    title={section.key}
                    collapsed={collapsed}
                  >
                    {section.items.map((entry) => {
                      const Icon = resolveIcon(entry.icon);
                      return (
                        <SidebarLink
                          key={entry.path}
                          href={entry.path}
                          label={entry.label}
                          icon={<Icon />}
                          collapsed={collapsed}
                          onNavigate={close}
                        />
                      );
                    })}
                  </SideSection>
                ))}
              </nav>
              {!collapsed && operationalSections.length === 0 && (
                <p className="border-border text-muted-foreground mt-6 rounded-lg border border-dashed p-3 text-xs">
                  Nenhuma outra operação foi liberada pelo contrato deste
                  módulo.
                </p>
              )}
            </>
          ) : (
            <>
              <div className="mt-4">
                {!collapsed && (
                  <p className="text-primary px-3 text-[10px] font-bold tracking-[.16em] uppercase">
                    Home e ambientes
                  </p>
                )}
                <nav aria-label="Navegação central" className="mt-2 space-y-1">
                  {isMaster ? (
                    <>
                      {/* ROOT/Admin Master: Central 24H é o primeiro item (destino canônico /dashboard/global). */}
                      <SidebarLink
                        href="/dashboard/global"
                        label="Central 24H"
                        icon={<Activity />}
                        collapsed={collapsed}
                        onNavigate={close}
                        end
                      />
                      <SidebarLink
                        href="/dashboard/admin-master"
                        label="Home Master"
                        icon={<ShieldCheck />}
                        collapsed={collapsed}
                        onNavigate={close}
                        end
                      />
                    </>
                  ) : (
                    /* Perfil de tenant: "Meu Usuário" é o primeiro item contextual. */
                    <SidebarLink
                      href="/minha-conta"
                      label="Meu Usuário"
                      icon={<UserRound />}
                      collapsed={collapsed}
                      onNavigate={close}
                      end
                    />
                  )}
                  <SidebarLink
                    href="/dashboard/modulos"
                    label="Todos os módulos"
                    icon={<Grid2X2 />}
                    collapsed={collapsed}
                    onNavigate={close}
                    end
                  />
                </nav>
                {!collapsed && (
                  <div className="relative mt-5">
                    <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2" />
                    <input
                      type="search"
                      value={query}
                      onChange={(event) => setQuery(event.target.value)}
                      placeholder="Buscar módulo..."
                      aria-label="Buscar módulo"
                      className="border-input bg-background text-foreground placeholder:text-muted-foreground focus:ring-primary h-10 w-full rounded-xl border pr-3 pl-9 text-xs focus:ring-2 focus:outline-none"
                    />
                  </div>
                )}
              </div>
              <nav aria-label="Módulos autorizados">
                <SideSection title="Módulos autorizados" collapsed={collapsed}>
                  {filteredCells.map((cell) => {
                    const Icon = resolveIcon(cell.navigation?.icon);
                    return (
                      <SidebarLink
                        key={cell.id}
                        href={cell.homeRoute!}
                        label={getModuleName(cell)}
                        icon={<Icon />}
                        collapsed={collapsed}
                        onNavigate={close}
                        end
                      />
                    );
                  })}
                  {filteredCells.length === 0 && !collapsed && (
                    <p className="text-muted-foreground px-3 py-4 text-xs">
                      Nenhum módulo encontrado neste contexto.
                    </p>
                  )}
                </SideSection>
              </nav>
            </>
          )}
        </div>

        <footer className="border-border shrink-0 border-t p-3">
          {activeCell && isMaster && (
            <Link
              to={masterHome}
              onClick={close}
              className={cn(
                'bg-primary/10 text-primary hover:bg-primary/20 mb-2 flex min-h-10 items-center gap-2 rounded-xl px-3 text-xs font-semibold',
                collapsed && 'justify-center px-2',
              )}
              title="Voltar à Home Master"
            >
              <ShieldCheck className="size-4 shrink-0" />
              {!collapsed && 'Home Master'}
              {!collapsed && <ArrowUpRight className="ml-auto size-3" />}
            </Link>
          )}
          <button
            type="button"
            onClick={() => {
              navigate('/minha-conta');
              close();
            }}
            title="Minha conta"
            aria-label={[
              identity?.displayName || 'Minha conta',
              identity?.roleLabel,
            ]
              .filter(Boolean)
              .join(', ')}
            className={cn(
              'hover:bg-accent flex min-h-11 w-full items-center gap-3 rounded-xl px-2 text-left',
              collapsed && 'justify-center',
            )}
          >
            <span className="bg-primary/15 text-primary flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold">
              {identity?.displayName?.charAt(0)?.toUpperCase() || 'U'}
            </span>
            {!collapsed && (
              <span className="min-w-0 flex-1">
                <span className="text-foreground block truncate text-xs font-bold">
                  {identity?.displayName || 'Minha conta'}
                </span>
                <span className="text-muted-foreground block truncate text-[11px]">
                  {identity?.roleLabel}
                </span>
              </span>
            )}
          </button>
        </footer>
      </aside>
    </>
  );
}

export default ContextualCellSidebar;
