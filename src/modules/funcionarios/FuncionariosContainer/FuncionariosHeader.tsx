/**
 * Cabeçalho próprio da célula Funcionários.
 *
 * Replica o padrão de `recrutamento/RecrutamentoContainer/RecrutamentoHeader`:
 * identidade da célula, nome do colaborador autenticado e saída. Não contém
 * links globais do SaaS — navegação entre células pertence ao shell.
 */

import { useNavigate } from 'react-router-dom';
import { LogOut, Menu, UserRound } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { COMPANY } from '@/config';

interface FuncionariosHeaderProps {
  onMenuClick: () => void;
}

export function FuncionariosHeader({ onMenuClick }: FuncionariosHeaderProps) {
  const { person, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    // Não existe rota `/entrar/colaborador`; a saída canônica do SaaS é `/login`.
    navigate('/login');
  };

  return (
    <header className="border-border bg-background/80 sticky top-0 z-40 border-b backdrop-blur-sm">
      <div className="flex h-16 items-center justify-between px-4 lg:px-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            onClick={onMenuClick}
            aria-label="Abrir menu"
            className="lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </Button>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-300">
              <UserRound className="h-5 w-5" />
            </div>
            <div className="hidden sm:block">
              <p className="text-foreground truncate text-sm font-semibold">
                {COMPANY.name}
              </p>
              <p className="text-muted-foreground truncate text-xs">
                Área do colaborador
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-muted/50 hidden items-center gap-3 rounded-lg px-3 py-1.5 md:flex">
            <span className="text-foreground text-sm font-medium">
              {person?.full_name ?? 'Colaborador'}
            </span>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleLogout}
            aria-label="Sair"
          >
            <LogOut className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}