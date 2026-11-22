/**
 * Container da célula Funcionários.
 *
 * Monta o shell PRÓPRIO da célula (header + sidebar + conteúdo), no mesmo
 * padrão de `recrutamento/RecrutamentoContainer`.
 *
 * USO: envolver as rotas da célula. Como as rotas da célula já são montadas pelo
 * `ModuleRouter` dentro do shell autenticado do SaaS, este container é usado
 * apenas quando a célula precisa do shell próprio; o `FuncionariosLayout`
 * (usado pelo `ModuleRouter`) mantém o shell compartilhado e NÃO monta este
 * container, para não duplicar header/sidebar.
 */

import { type ReactNode, useCallback, useState } from 'react';
import { FuncionariosHeader } from './FuncionariosHeader';
import { FuncionariosContent } from './FuncionariosContent';
import { FuncionariosSidebar } from '@/modules/funcionarios/FuncionariosSidebar';

interface FuncionariosContainerProps {
  children?: ReactNode;
}

export function FuncionariosContainer({ children }: FuncionariosContainerProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const closeSidebar = useCallback(() => setSidebarOpen(false), []);
  const handleNavigate = useCallback(() => setSidebarOpen(false), []);
  const handleMenuClick = useCallback(() => setSidebarOpen(true), []);

  return (
    <div className="bg-muted/30 flex h-dvh w-full flex-col overflow-hidden">
      <FuncionariosHeader onMenuClick={handleMenuClick} />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <FuncionariosSidebar
          isOpen={sidebarOpen}
          onClose={closeSidebar}
          onNavigate={handleNavigate}
        />

        {sidebarOpen && (
          <div
            className="bg-background/60 fixed inset-0 z-30 lg:hidden"
            onClick={closeSidebar}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          <FuncionariosContent>{children}</FuncionariosContent>
        </div>
      </div>
    </div>
  );
}