import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

// Repositórios de dados reais (faturamento). Mockados para testar o fluxo da
// página sem depender do Supabase nem injetar dados fictícios na produção.
vi.mock('@/repositories/billing.repository', () => ({
  billingRepository: {
    findInvoices: vi.fn(),
    findSales: vi.fn(),
    findQuotes: vi.fn(),
  },
}));

vi.mock('@/repositories/invoice.repository', () => ({
  invoiceRepository: {
    findAll: vi.fn(),
  },
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/contexts/AccountContext', () => ({
  useAccount: vi.fn(),
}));

import FaturamentoDashboardPage from '@/modules/faturamento/pages/FaturamentoDashboardPage';
import { useAuth } from '@/contexts/AuthContext';
import { useAccount } from '@/contexts/AccountContext';
import { billingRepository } from '@/repositories/billing.repository';
import { invoiceRepository } from '@/repositories/invoice.repository';

const mockUseAuth = vi.mocked(useAuth);
const mockUseAccount = vi.mocked(useAccount);
const mockBillingRepository = vi.mocked(billingRepository);
const mockInvoiceRepository = vi.mocked(invoiceRepository);

const baseInvoice = {
  id: '11111111-1111-4111-8111-111111111111',
  tenant_id: 'tenant-1',
  company_id: null,
  number: 'NF-0001',
  series: '1',
  issue_date: '2026-01-10',
  due_date: '2026-02-10',
  amount: 1500,
  tax_amount: 0,
  status: 'issued' as const,
  created_at: '2026-01-10T00:00:00Z',
  updated_at: '2026-01-10T00:00:00Z',
};

const financePermissions = [
  {
    id: 'perm-1',
    name: 'finance.billing.read',
    module: 'finance',
    description: null,
    created_at: '2026-01-01T00:00:00Z',
  },
  {
    id: 'perm-2',
    name: 'finance.read',
    module: 'finance',
    description: null,
    created_at: '2026-01-01T00:00:00Z',
  },
];

function authState(overrides: Record<string, unknown> = {}) {
  return {
    isAuthenticated: true,
    isLoading: false,
    currentTenantId: 'tenant-1',
    person: {
      id: 'person-1',
      auth_user_id: 'auth-1',
      full_name: 'Maria Souza',
      email: 'maria@test.com',
    },
    permissions: financePermissions,
    authError: null,
    logout: vi.fn(),
    ...overrides,
  } as unknown as ReturnType<typeof useAuth>;
}

function accountState(overrides: Record<string, unknown> = {}) {
  return {
    activePermissions: financePermissions,
    ...overrides,
  } as unknown as ReturnType<typeof useAccount>;
}

describe('FaturamentoDashboardPage - dados reais via repositório', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue(authState());
    mockUseAccount.mockReturnValue(accountState());
    mockInvoiceRepository.findAll.mockResolvedValue([]);
  });

  it('renderiza com dados reais do repositório e consulta o tenant atual', async () => {
    mockBillingRepository.findInvoices.mockResolvedValue([baseInvoice]);
    mockBillingRepository.findSales.mockResolvedValue([]);
    mockBillingRepository.findQuotes.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <FaturamentoDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('NF-0001')).toBeInTheDocument();
    });
    await waitFor(() => {
      // `formatCurrency` produz "R$ 1.500,00" (com espaço não separável). O
      // valor aparece em mais de um lugar (métrica, tabela e totais), por isso
      // `getAllByText` em vez de `getByText`.
      expect(screen.getAllByText(/1\.500,00/).length).toBeGreaterThan(0);
    });
    expect(mockBillingRepository.findInvoices).toHaveBeenCalledWith('tenant-1');
    expect(mockBillingRepository.findSales).toHaveBeenCalledWith('tenant-1');
    expect(mockBillingRepository.findQuotes).toHaveBeenCalledWith('tenant-1');
    // Após o carregamento, o esqueleto não deve permanecer.
    expect(screen.queryByTestId('dashboard-skeleton-grid')).not.toBeInTheDocument();
  });

  it('exibe estado vazio por aba quando não há registros', async () => {
    mockBillingRepository.findInvoices.mockResolvedValue([]);
    mockBillingRepository.findSales.mockResolvedValue([]);
    mockBillingRepository.findQuotes.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <FaturamentoDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Nenhuma fatura cadastrada')).toBeInTheDocument();
    });
    // Lista vazia não deve exibir mensagem de erro.
    expect(screen.queryByTestId('error-state')).not.toBeInTheDocument();
  });

  it('expõe o erro real do repositório sem confundir com lista vazia', async () => {
    mockBillingRepository.findInvoices.mockRejectedValue(
      new Error('Falha ao consultar faturas: verifique sua permissão de leitura.'),
    );
    mockBillingRepository.findSales.mockResolvedValue([]);
    mockBillingRepository.findQuotes.mockResolvedValue([]);

    render(
      <MemoryRouter>
        <FaturamentoDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Falha ao consultar faturas/)).toBeInTheDocument();
    });
    // Erro real deve ser visível e não deve haver estado vazio de fatura.
    expect(screen.getByTestId('error-state')).toBeInTheDocument();
    expect(screen.queryByText('Nenhuma fatura cadastrada')).not.toBeInTheDocument();
  });

  it('exibe esqueleto de carregamento enquanto busca os dados', async () => {
    // Promessa nunca resolvida mantém loading=true de forma determinística.
    const pending = new Promise<never>(() => {});
    mockBillingRepository.findInvoices.mockReturnValue(pending);
    mockBillingRepository.findSales.mockReturnValue(pending);
    mockBillingRepository.findQuotes.mockReturnValue(pending);

    render(
      <MemoryRouter>
        <FaturamentoDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('dashboard-skeleton-grid')).toBeInTheDocument();
    expect(screen.queryByText('NF-0001')).not.toBeInTheDocument();
  });

  it('bloqueia o acesso quando não há permissão finance.billing.read', async () => {
    mockUseAuth.mockReturnValue(authState({ permissions: [] }));
    mockUseAccount.mockReturnValue(accountState({ activePermissions: [] }));

    render(
      <MemoryRouter>
        <FaturamentoDashboardPage />
      </MemoryRouter>,
    );

    await waitFor(() => {
      expect(screen.getByText('Acesso negado')).toBeInTheDocument();
    });
  });
});
