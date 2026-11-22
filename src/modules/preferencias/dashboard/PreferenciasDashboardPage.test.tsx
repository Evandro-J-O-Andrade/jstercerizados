import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

vi.mock('@/contexts/AuthContext', () => ({ useAuth: mocks.useAuth }));

vi.mock('@/components/legacy/portal/ModuleWorkspace', () => ({
  ModuleWorkspace: vi.fn(({ children, title, description }) => (
    <div data-testid="module-workspace">
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </div>
  )),
}));

vi.mock('@/components/feedback/ContentBoundary', () => ({
  ContentBoundary: vi.fn(({ status, error, children, emptyTitle, emptyDescription }) => {
    if (status === 'loading') return <div data-testid="content-loading">Carregando...</div>;
    if (status === 'error') return <div data-testid="content-error" role="alert">{error}<button onClick={() => {}}>Tentar novamente</button></div>;
    if (status === 'empty') return <div data-testid="content-empty"><h2>{emptyTitle}</h2><p>{emptyDescription}</p></div>;
    return <div data-testid="content-success">{children}</div>;
  }),
}));

vi.mock('@/components/dashboard/DashboardMetricGrid', () => ({
  DashboardMetricGrid: vi.fn(({ children }) => <div data-testid="metric-grid">{children}</div>),
}));

vi.mock('@/components/dashboard/DashboardCard', () => ({
  DashboardCard: vi.fn(({ metric }) => <div data-testid={`metric-${metric.id}`}>{metric.label}: {metric.value}</div>),
}));

vi.mock('@/components/dashboard/DashboardSection', () => ({
  DashboardSection: vi.fn(({ title, description, children }) => (
    <section data-testid="dashboard-section">
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
    </section>
  )),
}));

vi.mock('@/components/ui/Button', () => ({
  Button: vi.fn(({ children, ...props }) => <button {...props}>{children}</button>),
}));

vi.mock('@/components/ui/Card', () => ({
  Card: vi.fn(({ children, ...props }) => <div {...props}>{children}</div>),
}));

vi.mock('@/components/ui/Badge', () => ({
  Badge: vi.fn(({ children, variant, ...props }) => <span data-variant={variant} {...props}>{children}</span>),
}));

// Import AFTER mocks
import { PreferenciasDashboardPage } from './PreferenciasDashboardPage';

describe('PreferenciasDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({
      currentTenantId: 'test-tenant-123',
      tenants: [{ id: 'test-tenant-123', name: 'Tenant Teste' }],
      person: { id: 'person-1', full_name: 'Usuário Teste' },
      roles: [{ name: 'admin', slug: 'admin' }],
      hasPermission: vi.fn((perm: string) => perm === 'tenant.manage'),
      isLoading: false,
    });
  });

  it('renderiza o título e descrição do módulo', () => {
    render(
      <MemoryRouter>
        <PreferenciasDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Preferências')).toBeInTheDocument();
    expect(screen.getByText('Gerencie configurações do tenant, notificações, aparência e localização.')).toBeInTheDocument();
  });

  it('renderiza métricas do dashboard quando carregado com sucesso', async () => {
    render(
      <MemoryRouter>
        <PreferenciasDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('metric-grid')).toBeInTheDocument();

    // Verifica métricas principais (usando regex porque o texto inclui o valor)
    expect(screen.getByText(/Preferências Configuradas/i)).toBeInTheDocument();
    expect(screen.getByText(/Editáveis por Você/i)).toBeInTheDocument();
    expect(screen.getByText(/Categorias/i)).toBeInTheDocument();
    expect(screen.getByText(/Tenant Ativo/i)).toBeInTheDocument();
  });

  it('renderiza seções por categoria (Segurança, Notificações, Aparência, Localização)', async () => {
    render(
      <MemoryRouter>
        <PreferenciasDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Segurança')).toBeInTheDocument();
    expect(await screen.findByText('Notificações')).toBeInTheDocument();
    expect(await screen.findByText('Aparência')).toBeInTheDocument();
    expect(await screen.findByText('Localização')).toBeInTheDocument();
  });

  it('não exibe métricas inventadas - apenas dados reais do AuthContext', async () => {
    render(
      <MemoryRouter>
        <PreferenciasDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Tenant Teste')).toBeInTheDocument();
    expect(screen.getByText(/admin/i)).toBeInTheDocument(); // role vem como 'admin'
  });

  it('exibe estado vazio quando não há tenant selecionado', async () => {
    mocks.useAuth.mockReturnValue({
      currentTenantId: null,
      tenants: [],
      person: null,
      roles: [],
      hasPermission: vi.fn(() => false),
      isLoading: false,
    });

    render(
      <MemoryRouter>
        <PreferenciasDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('content-empty')).toBeInTheDocument();
    expect(screen.getByText('Tenant não selecionado')).toBeInTheDocument();
    expect(screen.getByText('Selecione um tenant no seletor para gerenciar preferências.')).toBeInTheDocument();
  });

  it('exibe estado de carregamento enquanto auth carrega', async () => {
    mocks.useAuth.mockReturnValue({
      currentTenantId: 'test-tenant-123',
      tenants: [{ id: 'test-tenant-123', name: 'Tenant Teste' }],
      person: { id: 'person-1', full_name: 'Usuário Teste' },
      roles: [{ name: 'admin', slug: 'admin' }],
      hasPermission: vi.fn(() => true),
      isLoading: true,
    });

    render(
      <MemoryRouter>
        <PreferenciasDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('content-loading')).toBeInTheDocument();
  });
});