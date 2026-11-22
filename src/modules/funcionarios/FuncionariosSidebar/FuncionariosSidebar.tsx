/**
 * Sidebar da célula Funcionários.
 *
 * Consome `useFuncionariosNavigation()`, portanto a visibilidade dos itens vem
 * da autorização da célula — não há lista de links fixa aqui.
 */

import { NavLink } from 'react-router-dom';
import {
  FileSignature,
  FolderCheck,
  IdCard,
  LayoutDashboard,
  Route,
  X,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import {
  useFuncionariosNavigation,
  type FuncionariosNavItem,
} from '@/modules/funcionarios/navigation';
import { FUNCIONARIOS_HOME_ROUTE } from '@/modules/funcionarios/constants';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  IdCard,
  FolderCheck,
  FileSignature,
  Route,
};

interface FuncionariosSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: () => void;
}

function itemClass(isActive: boolean) {
  return [
    'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
    isActive
      ? 'bg-teal-500/10 text-teal-700 dark:text-teal-300'
      : 'text-muted-foreground hover:bg-muted hover:text-foreground',
  ].join(' ');
}

function NavItem({
  item,
  onNavigate,
}: {
  item: FuncionariosNavItem;
  onNavigate: () => void;
}) {
  const Icon = ICON_MAP[item.icon] ?? LayoutDashboard;

  return (
    <NavLink to={item.href} end onClick={onNavigate} className={({ isActive }) => itemClass(isActive)}>
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      <span className="flex-1">{item.label}</span>
    </NavLink>
  );
}

export function FuncionariosSidebar({
  isOpen,
  onClose,
  onNavigate,
}: FuncionariosSidebarProps) {
  const items = useFuncionariosNavigation().filter((item) => item.visible);

  return (
    <aside
      aria-label="Navegação da área do colaborador"
      data-testid="funcionarios-sidebar"
      className={[
        'border-border bg-background flex w-64 shrink-0 flex-col border-r transition-transform',
        'max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40',
        isOpen ? 'translate-x-0' : 'max-lg:-translate-x-full',
        'max-lg:hidden lg:flex',
      ].join(' ')}
    >
      <div className="flex h-16 items-center justify-between px-4">
        <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
          Colaborador
        </p>
        <Button
          variant="ghost"
          size="sm"
          onClick={onClose}
          aria-label="Fechar menu"
          className="lg:hidden"
        >
          <X className="h-5 w-5" />
        </Button>
      </div>

      <nav className="flex-1 space-y-1 px-3 pb-4">
        {items.map((item) => (
          <NavItem key={item.key} item={item} onNavigate={onNavigate} />
        ))}
      </nav>

      <div className="border-border border-t px-4 py-3">
        <NavLink
          to={FUNCIONARIOS_HOME_ROUTE}
          onClick={onNavigate}
          className="text-muted-foreground hover:text-foreground text-xs"
        >
          Voltar ao início da área
        </NavLink>
      </div>
    </aside>
  );
}