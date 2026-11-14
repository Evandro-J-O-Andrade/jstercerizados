import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi, beforeEach, beforeAll } from 'vitest';

/**
 * Integração do provedor de ajuda contextual com o shell.
 *
 * CONTEXTO: `useContextualHelp` exige um `ContextualHelpProvider` ancestral.
 * O provedor foi movido para `src/main.tsx` (acima do `AdminShell`) para cobrir
 * também o `AdminHeader`/`HelpTrigger` e as páginas públicas (`FormField`,
 * `ModulePage`). Estes testes provam que, com o provedor presente, o shell
 * renderiza sem exceção e a ajuda abre/fecha.
 *
 * Os mocks abaixo reproduzem a forma REAL dos contextos consumidos pelo
 * `AdminHeader` (`identity`, `userIdentity`, `activeTenantId`,
 * `availableMemberships`, `switchAccount`) e pelo `ContextualHelpProvider`
 * (`currentTenantId`, `permissions`, `activePermissions`, `activeTenantId`).
 */

const authState = {
  currentTenantId: 'tenant-1',
  permissions: [{ name: 'candidates.self.read' }],
  isAuthenticated: true,
  isLoading: false,
  person: { id: 'p1', full_name: 'Candidato', email: 'c@t.com' },
  tenantMemberships: [],
  tenants: [],
  roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' }],
  isAdminMaster: false,
  isCandidate: true,
  isEmpresa: false,
  authError: null,
  user: null,
  tenantIds: [],
  logout: vi.fn(),
  resolvePostLoginDestination: vi.fn(() => '/dashboard/candidato'),
};

const identity = {
  personId: 'p1',
  displayName: 'Candidato',
  roleLabel: 'Candidato',
  roleName: 'candidato',
  contextLabel: 'Área do Candidato',
  isAdminMaster: false,
};

const userIdentity = {
  displayName: 'Candidato',
  roleLabel: 'Candidato',
  roleName: 'candidato',
  tenantLabel: 'J&S Empregos LTDA',
  isAdminMaster: false,
};

const accountState = {
  identity,
  userIdentity,
  activeTenantId: 'tenant-1',
  availableMemberships: [],
  switchAccount: vi.fn(),
  activePermissions: [{ name: 'candidates.self.read' }],
  availableModules: [],
};

vi.mock('@/contexts/AuthContext', () => ({
  AuthProvider: ({ children }: { children: React.ReactNode }) => children,
  useAuth: () => authState,
}));

vi.mock('@/contexts/AccountContext', () => ({
  AccountProvider: ({ children }: { children: React.ReactNode }) => children,
  useAccount: () => accountState,
}));

vi.mock('@/contexts/ModuleContext', () => ({
  ModuleProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('./AdminSidebar', () => ({
  AdminSidebar: () => <aside data-testid="admin-sidebar" />,
}));

import { ThemeProvider } from '@/contexts/ThemeContext';
import { registerAllCells } from '@/core/cells/register-cells';
import { ContextualHelpProvider, useContextualHelp } from '@/platform/help';
import { ContextualHelpDrawer, HelpTrigger } from '@/components/help';
import { AdminShell } from './AdminShell';

function montar(children: React.ReactNode, pathname = '/dashboard/candidato') {
  return render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[pathname]}>
        <ContextualHelpProvider>{children}</ContextualHelpProvider>
      </MemoryRouter>
    </ThemeProvider>,
  );
}

beforeAll(() => {
  // O registro de células é idempotente e é feito no App; sem ele o
  // provedor não resolve a célula ativa e a ajuda fecha imediatamente.
  registerAllCells();
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe('AdminShell + ContextualHelpProvider', () => {
  it('renderiza o shell com o provedor sem lançar exceção', () => {
    expect(() =>
      montar(
        <AdminShell>
          <p>Conteúdo da célula</p>
        </AdminShell>,
      ),
    ).not.toThrow();

    expect(screen.getByText('Conteúdo da célula')).toBeInTheDocument();
  });

  it('HelpTrigger alterna o estado da ajuda sem lançar exceção', () => {
    function SondaAjuda() {
      const { isOpen, toggleHelp } = useContextualHelp();
      return (
        <div>
          <span data-testid="estado-ajuda">{String(isOpen)}</span>
          <button type="button" onClick={toggleHelp}>
            alternar
          </button>
        </div>
      );
    }

    montar(
      <>
        <HelpTrigger label="Ajuda desta página" />
        <ContextualHelpDrawer />
        <SondaAjuda />
      </>,
    );

    expect(screen.getByTestId('estado-ajuda')).toHaveTextContent('false');

    fireEvent.click(screen.getByRole('button', { name: 'alternar' }));
    expect(screen.getByTestId('estado-ajuda')).toHaveTextContent('true');

    fireEvent.click(screen.getByRole('button', { name: 'alternar' }));
    expect(screen.getByTestId('estado-ajuda')).toHaveTextContent('false');
  });

  it('o shell renderiza os blocos estruturais uma única vez', () => {
    montar(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
    );

    expect(screen.getAllByTestId('admin-sidebar')).toHaveLength(1);
    expect(
      screen.getAllByRole('navigation', {
        name: /Navegação inferior do sistema/i,
      }),
    ).toHaveLength(1);
  });
});
describe('AdminShell — rodapé contextual por célula', () => {
  it('célula Candidato usa identidade própria no rodapé', () => {
    montar(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
      '/dashboard/candidato',
    );

    const rodape = document.querySelector('footer');
    expect(rodape).not.toBeNull();

    expect(within(rodape as HTMLElement).getByText(/Área do Candidato/i)).toBeInTheDocument();
    expect(
      within(rodape as HTMLElement).getByText(/Seus dados · Acesso pessoal/i),
    ).toBeInTheDocument();
    expect(
      within(rodape as HTMLElement).queryByText(/Sistema de Administração/i),
    ).not.toBeInTheDocument();
  });

  it('célula administrativa mantém o rodapé padrão intacto', () => {
    montar(
      <AdminShell>
        <p>Conteúdo</p>
      </AdminShell>,
      '/dashboard/admin-master',
    );

    const rodape = document.querySelector('footer');
    expect(rodape).not.toBeNull();

    expect(
      within(rodape as HTMLElement).getByText(/Sistema de Administração/i),
    ).toBeInTheDocument();
    expect(
      within(rodape as HTMLElement).getByText(/Área restrita · Tenant isolado/i),
    ).toBeInTheDocument();
    expect(
      within(rodape as HTMLElement).queryByText(/Área do Candidato/i),
    ).not.toBeInTheDocument();
  });
});