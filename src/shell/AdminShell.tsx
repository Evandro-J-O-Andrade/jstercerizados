import { type ReactNode, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AccountProvider } from '@/contexts/AccountContext';
import { ModuleProvider } from '@/contexts/ModuleContext';
import { AdminSidebar } from './AdminSidebar';
import { AdminHeader } from './AdminHeader';
import { PortalBottomNavigation } from '@/components/layout/PortalBottomNavigation';
import { COMPANY } from '@/config';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import {
  resolveNavigationCell,
  getModuleName,
} from '@/components/navigation/cell-navigation-model';
import { ContextualHelpDrawer } from '@/components/help';

interface AdminShellProps {
  moduleTitle?: string;
  children?: ReactNode;
}

/**
 * Identidade textual do rodapé do shell.
 *
 * O shell é único e compartilhado por todas as células. Nem toda célula é
 * administrativa: o Candidato opera a própria jornada dentro do SaaS, então o
 * rótulo "Sistema de Administração" não se aplica a ele.
 *
 * A variação é por CONTEXTO da célula ativa (não por duplicação do shell),
 * conforme exceção documentada no `AGENTS.md`. O layout, as cores, a tipografia
 * e a estrutura do rodapé permanecem idênticos; muda apenas o texto.
 */
interface ShellIdentity {
  label: string;
  hint: string;
}

const IDENTIDADE_PADRAO: ShellIdentity = {
  label: `${COMPANY.name} — Sistema de Administração`,
  hint: 'Área restrita · Tenant isolado',
};

/**
 * Identidades por célula. Apenas células que precisam de texto diferente do
 * padrão administrativo aparecem aqui; as demais 25 células mantêm exatamente o
 * comportamento e o texto atuais.
 */
const IDENTIDADE_POR_CELULA: Readonly<Record<string, ShellIdentity>> = {
  candidato: {
    label: `${COMPANY.name} — Área do Candidato`,
    hint: 'Seus dados · Acesso pessoal',
  },
};

function AdminShellInner({ moduleTitle, children }: AdminShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const activeCell = resolveNavigationCell(
    pathname,
    cellRegistry.getEnabled().map(({ cell }) => cell),
  );
  const currentModuleTitle =
    moduleTitle || (activeCell ? getModuleName(activeCell) : 'J&S Empregos');
  const content = children ?? <Outlet />;

  // Rodapé contextual: identidade da célula ativa quando houver, senão a
  // identidade administrativa padrão (idêntica à anterior).
  const identity =
    (activeCell ? IDENTIDADE_POR_CELULA[activeCell.id] : undefined) ??
    IDENTIDADE_PADRAO;

  return (
    <div className="bg-muted/30 flex h-dvh w-full flex-row overflow-hidden">
      <AdminSidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNavigate={() => setSidebarOpen(false)}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <AdminHeader
          onMenuClick={() => setSidebarOpen(true)}
          moduleTitle={currentModuleTitle}
          className="shrink-0"
        />

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="scrollbar-hide mx-auto flex min-h-0 w-full max-w-[1920px] flex-1 flex-col overflow-y-auto px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-6 xl:max-w-[2200px] xl:px-10">
              {content}
            </div>
          </main>

          <footer className="border-border/50 bg-background/50 border-t px-4 py-4 sm:px-6 lg:px-8 xl:px-10">
            <div className="text-muted-foreground flex items-center justify-between text-xs">
              <span>{identity.label}</span>
              <span>{identity.hint}</span>
            </div>
          </footer>
        </div>

        {/*
          O provedor de ajuda (`ContextualHelpProvider`) foi movido para
          `src/main.tsx`: ele precisa ser ancestral também do `AdminHeader` e das
          páginas públicas (FormField/ModulePage). Aqui permanece apenas o painel,
          que consome o contexto já disponível na raiz.
        */}
        <ContextualHelpDrawer />
      </div>
      <PortalBottomNavigation onMore={() => setSidebarOpen(true)} />
    </div>
  );
}

export function AdminShell({ moduleTitle, children }: AdminShellProps) {
  return (
    <AccountProvider>
      <ModuleProvider>
        <AdminShellInner moduleTitle={moduleTitle} children={children} />
      </ModuleProvider>
    </AccountProvider>
  );
}
