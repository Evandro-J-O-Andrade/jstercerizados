import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { HelpTrigger } from './HelpTrigger';
import { ContextualHelpDrawer } from './ContextualHelpDrawer';
import { ContextualHelpProvider, useContextualHelp } from '@/platform/help';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import type { CellContract } from '@/core/types';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    currentTenantId: 'tenant-1',
    permissions: [{ name: 'empresas.read' }],
  }),
}));

vi.mock('@/contexts/AccountContext', () => ({
  useAccount: () => ({
    activeTenantId: 'tenant-1',
    activePermissions: [{ name: 'empresas.read' }],
  }),
}));

const empresasCell: CellContract = {
  id: 'empresas',
  name: 'Empresas',
  routes: [{ path: 'list', label: 'Listagem' }],
  permissions: ['empresas.read'],
  enabled: true,
  homeRoute: '/dashboard/empresas',
  navigation: { sidebar: true, label: 'Empresas', icon: 'Building2' },
  scope: 'tenant',
  domain: 'empresas',
};

function DrawerTestConsumer() {
  const { isOpen, openHelp, closeHelp, activeEntry, status } =
    useContextualHelp();
  return (
    <div>
      <button type="button" onClick={() => openHelp()} data-testid="open">
        Abrir ajuda
      </button>
      <button type="button" onClick={closeHelp} data-testid="close">
        Fechar ajuda
      </button>
      <span data-testid="isopen">{String(isOpen)}</span>
      <span data-testid="status">{status}</span>
      {activeEntry ? (
        <div data-testid="entry">{activeEntry.title}</div>
      ) : (
        <div data-testid="entry">(nenhuma)</div>
      )}
      <ContextualHelpDrawer />
    </div>
  );
}

beforeEach(() => {
  cellRegistry.clear();
  cellRegistry.register(empresasCell);
  vi.clearAllMocks();
});

afterEach(() => {
  cellRegistry.clear();
});

describe('HelpTrigger', () => {
  it('renderiza botão com ícone de ajuda e label acessível', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas']}>
        <ContextualHelpProvider>
          <HelpTrigger label="Ajuda desta página" />
        </ContextualHelpProvider>
      </MemoryRouter>,
    );
    const btn = screen.getByRole('button', { name: 'Ajuda desta página' });
    expect(btn).toBeInTheDocument();
    expect(btn.getAttribute('type')).toBe('button');
    expect(btn.getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('não é submit (type=button)', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas']}>
        <ContextualHelpProvider>
          <HelpTrigger />
        </ContextualHelpProvider>
      </MemoryRouter>,
    );
    expect(screen.getByRole('button').getAttribute('type')).toBe('button');
  });
});

describe('ContextualHelpDrawer', () => {
  it('não renderiza quando fechado', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas']}>
        <ContextualHelpProvider>
          <DrawerTestConsumer />
        </ContextualHelpProvider>
      </MemoryRouter>,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('abre drawer com foco e fecha com Escape', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas']}>
        <ContextualHelpProvider>
          <DrawerTestConsumer />
        </ContextualHelpProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId('open'));
    expect(screen.getByTestId('isopen').textContent).toBe('true');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByTestId('entry').textContent).not.toBe('(nenhuma)');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.getByTestId('isopen').textContent).toBe('false');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('fecha pelo botão X', () => {
    render(
      <MemoryRouter initialEntries={['/dashboard/empresas']}>
        <ContextualHelpProvider>
          <DrawerTestConsumer />
        </ContextualHelpProvider>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByTestId('open'));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('drawer-close'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
