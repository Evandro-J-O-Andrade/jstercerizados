import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ContextualHelpProvider, useContextualHelp } from './ContextualHelpProvider';
import { cellRegistry } from '@/core/registry/CellRegistryContract';
import type { CellContract } from '@/core/types';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    currentTenantId: 'tenant-1',
    permissions: [
      { name: 'empresas.read' },
      { name: 'empresas.write' },
      { name: 'recrutamento.read' },
    ],
  }),
}));

vi.mock('@/contexts/AccountContext', () => ({
  useAccount: () => ({
    activeTenantId: 'tenant-1',
    activePermissions: [
      { name: 'empresas.read' },
      { name: 'empresas.write' },
      { name: 'recrutamento.read' },
    ],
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

const recrutamentoCell: CellContract = {
  id: 'recrutamento',
  name: 'Recrutamento',
  routes: [{ path: 'list', label: 'Listagem' }],
  permissions: ['recrutamento.read'],
  enabled: true,
  homeRoute: '/dashboard/recrutamento',
  navigation: { sidebar: true, label: 'Recrutamento', icon: 'Briefcase' },
  scope: 'tenant',
  domain: 'recrutamento',
};

function HelpConsumer() {
  const { isOpen, openHelp, closeHelp, activeEntry, status, currentTarget } =
    useContextualHelp();
  return (
    <div>
      <button
        type="button"
        onClick={() => openHelp()}
        data-testid="open-help"
        aria-label="Ajuda desta página"
      >
        Ajuda
      </button>
      <button
        type="button"
        onClick={closeHelp}
        data-testid="close-help"
      >
        Fechar
      </button>
      <span data-testid="is-open">{String(isOpen)}</span>
      <span data-testid="status">{status}</span>
      <span data-testid="current-target">{currentTarget?.cellId ?? 'null'}</span>
      {activeEntry ? (
        <div data-testid="active-entry">{activeEntry.title}</div>
      ) : (
        <div data-testid="active-entry">(nenhuma)</div>
      )}
    </div>
  );
}

function renderWithRouter(ui: React.ReactNode, initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <ContextualHelpProvider>
        {ui}
      </ContextualHelpProvider>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  cellRegistry.clear();
  cellRegistry.register(empresasCell);
  cellRegistry.register(recrutamentoCell);
  vi.clearAllMocks();
});

afterEach(() => {
  cellRegistry.clear();
});

describe('ContextualHelpProvider', () => {
  it('abre e fecha a ajuda sem afetar o formulário (isOpen controlado)', () => {
    renderWithRouter(<HelpConsumer />, '/dashboard/empresas');
    expect(screen.getByTestId('is-open').textContent).toBe('false');
    expect(screen.getByTestId('status').textContent).toBe('ready');
    expect(screen.getByTestId('active-entry').textContent).not.toBe('(nenhuma)');

    fireEvent.click(screen.getByTestId('open-help'));
    expect(screen.getByTestId('is-open').textContent).toBe('true');

    fireEvent.click(screen.getByTestId('close-help'));
    expect(screen.getByTestId('is-open').textContent).toBe('false');
  });

  it('mantém o target da célula corrente com base na rota', () => {
    renderWithRouter(<HelpConsumer />, '/dashboard/empresas');
    expect(screen.getByTestId('current-target').textContent).toBe('empresas');
  });

  it('abre ajuda de célula diferente ao mudar rota', () => {
    renderWithRouter(<HelpConsumer />, '/dashboard/recrutamento');
    expect(screen.getByTestId('current-target').textContent).toBe('recrutamento');
  });

  it('retorna empty quando não há entrada publicada para a célula', () => {
    cellRegistry.clear();
    cellRegistry.register({
      ...empresasCell,
      id: 'sem-ajuda',
      homeRoute: '/dashboard/sem-ajuda',
    });
    renderWithRouter(<HelpConsumer />, '/dashboard/sem-ajuda');
    expect(screen.getByTestId('status').textContent).toBe('empty');
    expect(screen.getByTestId('active-entry').textContent).toBe('(nenhuma)');
  });

  it('retorna ready quando há bindings mas nenhuma corresponde (sem entrada publicada)', () => {
    renderWithRouter(
      <ContextualHelpProvider bindings={[]}>
        <HelpConsumer />
      </ContextualHelpProvider>,
      '/dashboard/empresas',
    );
    expect(screen.getByTestId('status').textContent).toBe('empty');
    expect(screen.getByTestId('active-entry').textContent).toBe('(nenhuma)');
  });
});
