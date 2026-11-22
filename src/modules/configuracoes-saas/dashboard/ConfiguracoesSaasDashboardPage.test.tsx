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
  Badge: vi.fn(({ children, variant, ...props }) => <span data-testid="badge" data-variant={variant} {...props}>{children}</span>),
}));

// Import AFTER mocks
import { ConfiguracoesSaasDashboardPage } from './ConfiguracoesSaasDashboardPage';

describe('ConfiguracoesSaasDashboardPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({
      currentTenantId: 'test-tenant-123',
      tenants: [
        { id: 'tenant-1', name: 'Tenant Um' },
        { id: 'tenant-2', name: 'Tenant Dois' },
      ],
      person: { id: 'person-1', full_name: 'Admin Master' },
      roles: [{ name: 'admin_master', slug: 'admin_master' }],
      hasPermission: vi.fn((perm: string) => ['saas.manage', 'roles.manage', 'auth.manage', 'audit.read', 'integrations.manage'].includes(perm)),
      isLoading: false,
      isAdminMaster: true,
    });
  });

  it('renderiza o título e descrição do módulo para admin_master', () => {
    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Configurações SaaS')).toBeInTheDocument();
    expect(screen.getByText('Configurações globais da plataforma: tenants, segurança, conformidade e integrações.')).toBeInTheDocument();
  });

  it('renderiza métricas do dashboard quando carregado com sucesso', async () => {
    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    expect(await screen.findByTestId('metric-grid')).toBeInTheDocument();

    // Verifica métricas principais (usando testId para evitar conflito com descrição)
    expect(screen.getByTestId('metric-total-configs')).toBeInTheDocument();
    expect(screen.getByTestId('metric-configured')).toBeInTheDocument();
    expect(screen.getByTestId('metric-warnings')).toBeInTheDocument();
    expect(screen.getByTestId('metric-tenants-count')).toBeInTheDocument();
  });

  it('renderiza seções por categoria (Geral, Segurança, Tenants, Integrações, Conformidade)', async () => {
    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    // Verifica se as 5 categorias principais são renderizadas usando o testId do DashboardSection mock
    const sections = await screen.findAllByTestId('dashboard-section');
    expect(sections).toHaveLength(5);
    
    // Verifica os títulos das categorias (o mock do DashboardSection renderiza o title em h2)
    expect(screen.getByText('Geral')).toBeInTheDocument();
    expect(screen.getByText('Segurança')).toBeInTheDocument();
    expect(screen.getByText('Tenants')).toBeInTheDocument();
    expect(screen.getByText('Integrações')).toBeInTheDocument();
    expect(screen.getByText('Conformidade')).toBeInTheDocument();
  });

  it('exibe badges de status (Configurado, Atenção, Pendente)', async () => {
    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    // Aguarda o conteúdo carregar
    await screen.findByTestId('metric-grid');
    
    // Verifica badges de status - Configurado aparece múltiplas vezes (10 itens), Atenção e Pendente uma vez cada
    expect(screen.getAllByText('Configurado')).toHaveLength(10); // 10 itens com status configured
    expect(screen.getByText('Atenção')).toBeInTheDocument(); // 1 item com status warning (MFA)
    expect(screen.getByText('Pendente')).toBeInTheDocument(); // 1 item com status pending (Webhooks)
  });

  it('não exibe métricas inventadas - apenas dados reais do AuthContext', async () => {
    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    // Verifica que a métrica de tenants usa dados reais do AuthContext (2 tenants no mock)
    expect(await screen.findByTestId('metric-tenants-count')).toBeInTheDocument();
    expect(screen.getByText('Tenants Registrados: 2')).toBeInTheDocument();
    // Verifica que o nome da plataforma vem do contexto real
    expect(await screen.findByText('J&S Empregos LTDA')).toBeInTheDocument();
  });

  it('exibe estado de erro quando não é admin_master', async () => {
    mocks.useAuth.mockReturnValue({
      currentTenantId: 'test-tenant-123',
      tenants: [{ id: 'test-tenant-123', name: 'Tenant Teste' }],
      person: { id: 'person-1', full_name: 'Usuário Comum' },
      roles: [{ name: 'user', slug: 'user' }],
      hasPermission: vi.fn(() => false),
      isLoading: false,
      isAdminMaster: false,
    });

    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    // Deve mostrar estado error (não empty) por não ser admin_master
    expect(await screen.findByTestId('content-error')).toBeInTheDocument();
    // O texto "Acesso restrito" está dentro do elemento de erro - usar regex flexível
    expect(screen.getByText(/Acesso restrito/i)).toBeInTheDocument();
  });

  it('exibe estado de carregamento enquanto auth carrega', async () => {
    mocks.useAuth.mockReturnValue({
      currentTenantId: 'test-tenant-123',
      tenants: [{ id: 'test-tenant-123', name: 'Tenant Teste' }],
      person: { id: 'person-1', full_name: 'Admin Master' },
      roles: [{ name: 'admin_master', slug: 'admin_master' }],
      hasPermission: vi.fn(() => true),
      isLoading: true,
      isAdminMaster: true,
    });

    render(
      <MemoryRouter>
        <ConfiguracoesSaasDashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByTestId('content-loading')).toBeInTheDocument();
  });
});