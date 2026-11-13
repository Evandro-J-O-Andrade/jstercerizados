import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/contexts/AccountContext', () => ({
  AccountProvider: ({ children }: { children: React.ReactNode }) => children,
  useAccount: () => ({
    identity: { personId: 'person-1', isAdminMaster: true },
    activeTenantId: null,
    activePermissions: [{ name: 'tenants.read' }],
    availableModules: [],
  }),
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    resolvePostLoginDestination: () => '/dashboard/admin-master',
  }),
}));

vi.mock('@/contexts/ModuleContext', () => ({
  ModuleProvider: ({ children }: { children: React.ReactNode }) => children,
}));

vi.mock('./AdminSidebar', () => ({
  AdminSidebar: () => <aside data-testid="admin-sidebar" />,
}));

vi.mock('./AdminHeader', () => ({
  AdminHeader: () => <header data-testid="admin-header" />,
}));

/**
 * O painel de ajuda consome `useContextualHelp`, cujo provedor agora vive na
 * raiz da aplicação (`src/main.tsx`), acima do `AdminShell`. Aqui o foco é a
 * navegação inferior, então o painel é substituído por um stub — a integração
 * real do provedor é coberta em `AdminShell.providers.test.tsx`.
 */
vi.mock('@/components/help', () => ({
  ContextualHelpDrawer: () => null,
}));

import { AdminShell } from './AdminShell';

describe('AdminShell mobile navigation', () => {
  it('monta a barra inferior do sistema e reserva espaço para ela', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/global']}>
        <AdminShell>
          <p>Conteúdo administrativo</p>
        </AdminShell>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole('navigation', { name: /Navegação inferior do sistema/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Conteúdo administrativo').closest('div')).toHaveClass(
      'pb-24',
    );
    expect(screen.getByText(/Sistema de Administração/i)).toBeInTheDocument();
  });

  it('não duplica a barra inferior ao montar o shell', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/global']}>
        <AdminShell>
          <p>Conteúdo</p>
        </AdminShell>
      </MemoryRouter>,
    );

    expect(
      screen.getAllByRole('navigation', { name: /Navegação inferior do sistema/i }),
    ).toHaveLength(1);
  });
});