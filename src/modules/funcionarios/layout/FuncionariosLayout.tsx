/**
 * Layout da célula Funcionários.
 *
 * É a fronteira de conteúdo da célula (mesmo papel de `recrutamento/layout`):
 * envolve as páginas com o `FuncionariosProvider` e a fronteira de conteúdo do
 * módulo. Header, sidebar global e footer do SaaS continuam sendo do
 * `AdminShell` — esta célula não monta um segundo shell.
 *
 * O provider é montado AQUI (e não em cada página) para que todas as telas da
 * célula compartilhem a mesma carga do vínculo funcional.
 */

import type { ReactNode } from 'react';
import { UserRound } from 'lucide-react';
import { ModuleLayout } from '@/shell/ModuleLayout';
import { FuncionariosProvider } from '@/modules/funcionarios/FuncionariosContext';
import { FUNCIONARIOS_HOME_ROUTE } from '@/modules/funcionarios/constants';

interface FuncionariosLayoutProps {
  children?: ReactNode;
}

export function FuncionariosLayout({ children }: FuncionariosLayoutProps) {
  return (
    <FuncionariosProvider>
      <ModuleLayout
        moduleId="funcionarios"
        title="Funcionários"
        description="Área do colaborador: seus dados, documentos e jornada."
        icon={<UserRound className="h-5 w-5" />}
        homeRoute={FUNCIONARIOS_HOME_ROUTE}
      >
        {children}
      </ModuleLayout>
    </FuncionariosProvider>
  );
}