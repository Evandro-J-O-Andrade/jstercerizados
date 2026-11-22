/**
 * Área de conteúdo da célula Funcionários.
 *
 * Dona do padding e da rolagem do miolo da célula. O header e a sidebar ficam
 * em `FuncionariosContainer`, para que este componente possa ser usado também
 * em rotas sem sidebar.
 */

import type { ReactNode } from 'react';
import { cn } from '@/utils';

interface FuncionariosContentProps {
  children: ReactNode;
  className?: string;
}

export function FuncionariosContent({
  children,
  className,
}: FuncionariosContentProps) {
  return (
    <main
      className={cn(
        'min-h-0 flex-1 overflow-y-auto px-4 py-6 lg:px-6',
        className,
      )}
    >
      {children}
    </main>
  );
}