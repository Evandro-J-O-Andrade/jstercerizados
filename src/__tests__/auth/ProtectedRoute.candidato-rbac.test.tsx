import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from '@/contexts/AuthContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

const mockUseAuth = vi.mocked(useAuth);

/**
 * Contrato de RBAC do Candidato (célula de primeira classe do SaaS).
 *
 * O antigo Portal do Candidato foi extinto: a home do candidato é
 * `/dashboard/candidato` e as sub-rotas ficam em `/dashboard/candidato/*`.
 * O hardlock continua impedindo o acesso ao restante de `/dashboard/*`.
 * O caminho `/candidato/*` existe apenas como redirecionamento de
 * compatibilidade e não recebe mais o container legado.
 */
function renderWithRoute(
  initialEntries: string[],
  authState: Partial<ReturnType<typeof useAuth>>,
) {
  mockUseAuth.mockReturnValue({
    isAuthenticated: true,
    isLoading: false,
    person: { id: 'p1', full_name: 'Teste', email: 't@t.com' } as any,
    tenantMemberships: [],
    currentTenantId: 't1',
    tenants: [{ id: 't1', name: 'J&S' }],
    roles: [],
    permissions: [],
    roleAssignments: [],
    firstLoginState: null,
    legalAcceptances: [],
    isAdminMaster: false,
    isCandidate: false,
    isEmpresa: false,
    authError: null,
    user: null,
    tenantIds: [],
    login: vi.fn(),
    loginWithProvider: vi.fn(),
    logout: vi.fn(),
    register: vi.fn(),
    resetPassword: vi.fn(),
    updateProfile: vi.fn(),
    changePassword: vi.fn(),
    acceptTerms: vi.fn(),
    switchTenant: vi.fn(),
    ...authState,
  } as any);

  return render(
    <MemoryRouter initialEntries={initialEntries}>
      <Routes>
        <Route
          path="/dashboard/*"
          element={
            <ProtectedRoute
              allowedRoles={[
                'admin_master',
                'tenant_admin',
                'rh_manager',
                'recruiter',
                'finance',
                'finance_manager',
                'commercial',
                'operations_operator',
                'operations_manager',
                'stock_manager',
                'security_manager',
                'facilities_manager',
                'lawyer',
                'it_operator',
                'support_agent',
                'viewer',
                // Célula Candidato: o candidato é dono da própria célula.
                // O hardlock de RBAC (isCandidatoCellPath) restringe o acesso
                // ao restante de /dashboard/*.
                'candidato',
              ]}
            >
              <div data-testid="dashboard-shell">Dashboard Admin</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/candidato/*"
          element={
            <div data-testid="candidate-dashboard">Área do Candidato</div>
          }
        />
        <Route
          path="/candidato/*"
          element={<div data-testid="candidate-legacy">Compatibilidade</div>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute — candidato RBAC (P0)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it(' candidato puro em /dashboard é redirecionado para /dashboard/candidato', () => {
    const { container } = renderWithRoute(['/dashboard'], {
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isCandidate: true,
      isAdminMaster: false,
    });

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' candidato puro em /dashboard/global é redirecionado para /dashboard/candidato', () => {
    const { container } = renderWithRoute(['/dashboard/global'], {
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isCandidate: true,
      isAdminMaster: false,
    });

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' candidato puro em /dashboard/recrutamento/candidatos é redirecionado para /dashboard/candidato', () => {
    const { container } = renderWithRoute(
      ['/dashboard/recrutamento/candidatos'],
      {
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isCandidate: true,
      isAdminMaster: false,
      },
    );

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' candidato puro em /dashboard/admin-master/candidatos é redirecionado para /dashboard/candidato', () => {
    // A gestão administrativa de candidatos (Admin Master) não é o escopo do
    // candidato: ele é dono apenas da própria célula.
    const { container } = renderWithRoute(
      ['/dashboard/admin-master/candidatos'],
      {
        roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
        isCandidate: true,
        isAdminMaster: false,
      },
    );

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' admin_master em /dashboard não é redirecionado (mantém acesso)', () => {
    renderWithRoute(['/dashboard'], {
      roles: [{ id: 'r1', name: 'admin_master', scope: 'global' } as any],
      isCandidate: true,
      isAdminMaster: true,
    });

    expect(screen.getByTestId('dashboard-shell')).toBeInTheDocument();
  });

  it(' rh_manager em /dashboard não é redirecionado (mantém acesso)', () => {
    renderWithRoute(['/dashboard'], {
      roles: [{ id: 'r1', name: 'rh_manager', scope: 'tenant' } as any],
      isCandidate: false,
      isAdminMaster: false,
    });

    expect(screen.getByTestId('dashboard-shell')).toBeInTheDocument();
  });

  it(' admin_master acessa a célula do candidato sem ser redirecionado', () => {
    const { container } = renderWithRoute(['/dashboard/candidato/vagas'], {
      roles: [{ id: 'r1', name: 'admin_master', scope: 'global' } as any],
      isCandidate: false,
      isAdminMaster: true,
    });

    expect(container.textContent).toContain('Área do Candidato');
  });
});

describe('ProtectedRoute — candidato RBAC (P1 — redirect contextual)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it(' TESTE 1: candidato acessa /dashboard/candidato e permanece na célula', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: { id: 'p1', full_name: 'Candidato', email: 'c@t.com' } as any,
      tenantMemberships: [],
      currentTenantId: 't1',
      tenants: [{ id: 't1', name: 'J&S' }],
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      permissions: [],
      roleAssignments: [],
      firstLoginState: null,
      legalAcceptances: [],
      isAdminMaster: false,
      isCandidate: true,
      authError: null,
      user: null,
      tenantIds: [],
      login: vi.fn(),
      loginWithProvider: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
      changePassword: vi.fn(),
      acceptTerms: vi.fn(),
      switchTenant: vi.fn(),
    } as any);

    render(
      <MemoryRouter initialEntries={['/dashboard/candidato']}>
        <Routes>
          <Route
            path="/dashboard/candidato/*"
            element={
              <ProtectedRoute>
                <div data-testid="candidato-cell">Célula Candidato</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('candidato-cell')).toBeInTheDocument();
  });

  it(' TESTE 2: candidato tentando /dashboard é redirecionado para /dashboard/candidato', () => {
    const { container } = renderWithRoute(['/dashboard'], {
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isCandidate: true,
      isAdminMaster: false,
    });

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' TESTE 3: candidato tentando /dashboard/global é redirecionado para /dashboard/candidato', () => {
    const { container } = renderWithRoute(['/dashboard/global'], {
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isCandidate: true,
      isAdminMaster: false,
    });

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' TESTE 4: candidato tentando sub-rota administrativa é redirecionado para /dashboard/candidato', () => {
    const { container } = renderWithRoute(
      ['/dashboard/recrutamento/candidatos'],
      {
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isCandidate: true,
      isAdminMaster: false,
      },
    );

    expect(container.textContent).not.toContain('Dashboard Admin');
    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
  });

  it(' TESTE 5: Admin Master acessa /dashboard permanece no dashboard', () => {
    renderWithRoute(['/dashboard'], {
      roles: [{ id: 'r1', name: 'admin_master', scope: 'global' } as any],
      isCandidate: false,
      isAdminMaster: true,
    });

    expect(screen.getByTestId('dashboard-shell')).toBeInTheDocument();
  });

  it(' TESTE 6: Admin Master acessa /dashboard/global não é redirecionado para a célula do candidato', () => {
    const { container } = renderWithRoute(['/dashboard/global'], {
      roles: [{ id: 'r1', name: 'admin_master', scope: 'global' } as any],
      isCandidate: false,
      isAdminMaster: true,
    });

    expect(container.textContent).toContain('Dashboard Admin');
    expect(container.textContent).not.toContain('Área do Candidato');
  });

  it(' TESTE 7: usuário não autenticado é redirecionado para /login (não para a célula)', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: false,
      isLoading: false,
      person: null,
      tenantMemberships: [],
      currentTenantId: null,
      tenants: [],
      roles: [],
      permissions: [],
      roleAssignments: [],
      firstLoginState: null,
      legalAcceptances: [],
      isAdminMaster: false,
      isCandidate: false,
      authError: null,
      user: null,
      tenantIds: [],
      login: vi.fn(),
      loginWithProvider: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
      changePassword: vi.fn(),
      acceptTerms: vi.fn(),
      switchTenant: vi.fn(),
    } as any);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin_master']}>
                <div data-testid="dashboard-shell">Dashboard Admin</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/login"
            element={<div data-testid="entrar-page">Entrar</div>}
          />
          <Route
            path="/dashboard/candidato/*"
            element={
              <div data-testid="candidate-dashboard">Área do Candidato</div>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('entrar-page')).toBeInTheDocument();
    expect(screen.queryByTestId('candidate-dashboard')).not.toBeInTheDocument();
    expect(screen.queryByTestId('dashboard-shell')).not.toBeInTheDocument();
  });

  it(' TESTE 8: redirect para /dashboard/candidato não causa loop (apenas uma navegação)', () => {
    const navigationCount = { value: 0 };

    function TrackingCandidate() {
      navigationCount.value += 1;
      return <div data-testid="candidate-dashboard">Área do Candidato</div>;
    }

    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: { id: 'p1', full_name: 'Candidato', email: 'c@t.com' } as any,
      tenantMemberships: [],
      currentTenantId: 't1',
      tenants: [{ id: 't1', name: 'J&S' }],
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      permissions: [],
      roleAssignments: [],
      firstLoginState: null,
      legalAcceptances: [],
      isAdminMaster: false,
      isCandidate: true,
      authError: null,
      user: null,
      tenantIds: [],
      login: vi.fn(),
      loginWithProvider: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
      changePassword: vi.fn(),
      acceptTerms: vi.fn(),
      switchTenant: vi.fn(),
    } as any);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute
                allowedRoles={[
                  'admin_master',
                  'tenant_admin',
                  'rh_manager',
                  'recruiter',
                  'finance',
                  'finance_manager',
                  'commercial',
                  'operations_operator',
                  'operations_manager',
                  'stock_manager',
                  'security_manager',
                  'facilities_manager',
                  'lawyer',
                  'it_operator',
                  'support_agent',
                  'viewer',
                ]}
              >
                <div data-testid="dashboard-shell">Dashboard Admin</div>
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard/candidato/*"
            element={<TrackingCandidate />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
    expect(navigationCount.value).toBe(1);
  });

  it(' TESTE 9: candidato SEM candidates.self.read não faz loop em /dashboard/candidato', () => {
    // Regressão: o fallback era `isCandidate ? '/candidato' : '/dashboard'`,
    // que redirecionava para a própria rota protegida e reentrava no guard.
    // Com a célula canônica, a negação deve cair em AccessDenied (não em loop).
    let renderCount = 0;

    function Guarded() {
      renderCount += 1;
      return (
        <ProtectedRoute
          allowedRoles={['candidato']}
          allowedPermissions={['candidates.self.read']}
        >
          <div data-testid="candidate-dashboard">Área do Candidato</div>
        </ProtectedRoute>
      );
    }

    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: { id: 'p1', full_name: 'Candidato', email: 'c@t.com' } as any,
      tenantMemberships: [],
      currentTenantId: 't1',
      tenants: [{ id: 't1', name: 'J&S' }],
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      permissions: [],
      roleAssignments: [],
      firstLoginState: null,
      legalAcceptances: [],
      isAdminMaster: false,
      isCandidate: true,
      authError: null,
      user: null,
      tenantIds: [],
      login: vi.fn(),
      loginWithProvider: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
      changePassword: vi.fn(),
      acceptTerms: vi.fn(),
      switchTenant: vi.fn(),
    } as any);

    render(
      <MemoryRouter initialEntries={['/dashboard/candidato']}>
        <Routes>
          <Route path="/dashboard/candidato/*" element={<Guarded />} />
          <Route path="/" element={<div data-testid="home">Home</div>} />
        </Routes>
      </MemoryRouter>,
    );

    // Estado explícito de acesso negado, sem navegação e sem repetição.
    expect(screen.getByTestId('access-denied')).toBeInTheDocument();
    expect(screen.queryByTestId('candidate-dashboard')).not.toBeInTheDocument();
    expect(renderCount).toBe(1);
  });

  it(' TESTE 10: candidato COM candidates.self.read acessa a célula', () => {
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: { id: 'p1', full_name: 'Candidato', email: 'c@t.com' } as any,
      tenantMemberships: [],
      currentTenantId: 't1',
      tenants: [{ id: 't1', name: 'J&S' }],
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      permissions: [
        {
          // Formato real do banco (migration 20260904000000): code + resource + action.
          id: 'perm-1',
          code: 'candidates.self.read',
          name: 'candidates.self.read',
          module: 'candidato',
          resource: 'candidates',
          action: 'self.read',
          description: null,
          created_at: '2026-01-01',
        },
      ] as any,
      roleAssignments: [],
      firstLoginState: null,
      legalAcceptances: [],
      isAdminMaster: false,
      isCandidate: true,
      authError: null,
      user: null,
      tenantIds: [],
      login: vi.fn(),
      loginWithProvider: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
      changePassword: vi.fn(),
      acceptTerms: vi.fn(),
      switchTenant: vi.fn(),
    } as any);

    render(
      <MemoryRouter initialEntries={['/dashboard/candidato']}>
        <Routes>
          <Route
            path="/dashboard/candidato/*"
            element={
              <ProtectedRoute
                allowedRoles={['candidato']}
                allowedPermissions={['candidates.self.read']}
              >
                <div data-testid="candidate-dashboard">Área do Candidato</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('candidate-dashboard')).toBeInTheDocument();
    expect(screen.queryByTestId('access-denied')).not.toBeInTheDocument();
  });

it(' TESTE 11: empresa é barrada na célula do candidato', () => {
    // A célula vive dentro do guard de /dashboard/* (como no App.tsx). O hardlock
    // de empresa deve devolver a empresa para /dashboard, nunca renderizar a
    // célula do candidato.
    mockUseAuth.mockReturnValue({
      isAuthenticated: true,
      isLoading: false,
      person: { id: 'p1', full_name: 'Empresa', email: 'e@t.com' } as any,
      tenantMemberships: [],
      currentTenantId: 't1',
      tenants: [{ id: 't1', name: 'J&S' }],
      roles: [
        { id: 'r1', name: 'company_representative', scope: 'tenant' } as any,
      ],
      permissions: [],
      roleAssignments: [],
      firstLoginState: null,
      legalAcceptances: [],
      isAdminMaster: false,
      isCandidate: false,
      isEmpresa: true,
      authError: null,
      user: null,
      tenantIds: [],
      login: vi.fn(),
      loginWithProvider: vi.fn(),
      logout: vi.fn(),
      register: vi.fn(),
      resetPassword: vi.fn(),
      updateProfile: vi.fn(),
      changePassword: vi.fn(),
      acceptTerms: vi.fn(),
      switchTenant: vi.fn(),
    } as any);

    const { container } = render(
      <MemoryRouter initialEntries={['/dashboard/candidato/vagas']}>
        <Routes>
          <Route
            path="/dashboard/*"
            element={
              <ProtectedRoute allowedRoles={['company_representative']}>
                <Routes>
                  <Route
                    path="candidato/*"
                    element={
                      <div data-testid="candidate-dashboard">
                        Área do Candidato
                      </div>
                    }
                  />
                  <Route
                    path="*"
                    element={
                      <div data-testid="dashboard-shell">Dashboard Admin</div>
                    }
                  />
                </Routes>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(container.textContent).not.toContain('Área do Candidato');
    expect(screen.getByTestId('dashboard-shell')).toBeInTheDocument();
  });
});