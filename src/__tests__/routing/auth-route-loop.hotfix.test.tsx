/**
 * HOTFIX P0 — Loop do Admin Master.
 *
 * Contrato de navegação que este arquivo protege:
 * 1. Admin Master com membership ativa, sem tenant e em rota tenant-scoped é
 *    encaminhado para a seleção explícita de tenant preservando o destino
 *    original (`location.state.from`), nunca para `/dashboard/admin-master`.
 * 2. Admin Master sem membership e sem tenant recebe estado explícito (403 de
 *    contexto), não um redirect silencioso.
 * 3. Rotas globais (`/dashboard/global`, `/dashboard/modulos`, ...) continuam
 *    acessíveis sem tenant.
 * 4. Negação de acesso renderiza 403 real, sem redirect para `/dashboard` e
 *    sem reabrir o guard (loop).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';

const mockAuth = vi.hoisted(() => ({
  isAuthenticated: true,
  isLoading: false,
  person: { id: 'person-1' },
  firstLoginState: { must_change_password: false, welcome_completed_at: 'done' },
  legalAcceptances: [{ document_type: 'terms' }],
  recoveryMode: false,
  tenantMemberships: [] as Array<{ id: string; tenant_id: string; status: string }>,
  currentTenantId: null as string | null,
  isAdminMaster: false,
  isCandidate: false,
  isEmpresa: false,
  roles: [] as Array<{ id: string; name: string; scope: string }>,
  permissions: [] as Array<{ name: string }>,
  authError: null as string | null,
}));

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
}));

import { AuthRoute } from '@/components/auth/AuthRoute';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

function LocationProbe() {
  const location = useLocation();
  return (
    <output data-testid="location-probe">
      {`${location.pathname}|${(location.state as { from?: { pathname?: string } } | null)?.from?.pathname ?? ''}`}
    </output>
  );
}

function renderDashboardTree(initialPath: string) {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <LocationProbe />
      <Routes>
        <Route
          path="/dashboard/*"
          element={
            <AuthRoute>
              <p data-testid="tenant-scoped-content">Conteúdo tenant-scoped</p>
            </AuthRoute>
          }
        />
        <Route
          path="/dashboard/global"
          element={
            <AuthRoute>
              <p data-testid="global-content">Administração global</p>
            </AuthRoute>
          }
        />
        <Route
          path="/dashboard/modulos"
          element={
            <AuthRoute>
              <p data-testid="modules-content">Catálogo de módulos</p>
            </AuthRoute>
          }
        />
        <Route
          path="/selecionar-tenant"
          element={<p data-testid="tenant-selection">Seleção de tenant</p>}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe('HOTFIX P0 — AuthRoute sem redirecionamento silencioso', () => {
  beforeEach(() => {
    mockAuth.isAuthenticated = true;
    mockAuth.isLoading = false;
    mockAuth.currentTenantId = null;
    mockAuth.isAdminMaster = false;
    mockAuth.isCandidate = false;
    mockAuth.tenantMemberships = [];
  });

  it('Admin Master com membership e sem tenant vai para seleção preservando o from', () => {
    mockAuth.isAdminMaster = true;
    mockAuth.tenantMemberships = [
      { id: 'm1', tenant_id: 'tenant-1', status: 'active' },
    ];

    renderDashboardTree('/dashboard/rh');

    expect(screen.getByTestId('tenant-selection')).toBeInTheDocument();
    expect(screen.queryByTestId('tenant-scoped-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('location-probe')).toHaveTextContent(
      '/selecionar-tenant|/dashboard/rh',
    );
  });

  it('Admin Master sem membership e sem tenant recebe estado explícito (não Admin Master)', () => {
    mockAuth.isAdminMaster = true;
    mockAuth.tenantMemberships = [];

    renderDashboardTree('/dashboard/rh');

    expect(screen.getByTestId('tenant-context-required')).toBeInTheDocument();
    expect(screen.queryByTestId('tenant-selection')).not.toBeInTheDocument();
    expect(screen.queryByTestId('tenant-scoped-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('location-probe')).toHaveTextContent(
      '/dashboard/rh|',
    );
  });

  it('Admin Master com tenant acessa rota tenant-scoped', () => {
    mockAuth.isAdminMaster = true;
    mockAuth.currentTenantId = 'tenant-1';
    mockAuth.tenantMemberships = [
      { id: 'm1', tenant_id: 'tenant-1', status: 'active' },
    ];

    renderDashboardTree('/dashboard/rh');

    expect(screen.getByTestId('tenant-scoped-content')).toBeInTheDocument();
  });

  it('rota global /dashboard/global dispensa tenant para Admin Master', () => {
    mockAuth.isAdminMaster = true;
    mockAuth.tenantMemberships = [];

    renderDashboardTree('/dashboard/global');
    expect(screen.getByTestId('global-content')).toBeInTheDocument();
  });

  it('rota global /dashboard/modulos dispensa tenant para Admin Master', () => {
    mockAuth.isAdminMaster = true;
    mockAuth.tenantMemberships = [];

    renderDashboardTree('/dashboard/modulos');
    expect(screen.getByTestId('modules-content')).toBeInTheDocument();
  });

  it('perfil tenant sem contexto selecionado vai para seleção preservando o from', () => {
    mockAuth.tenantMemberships = [
      { id: 'm1', tenant_id: 'tenant-1', status: 'active' },
    ];

    renderDashboardTree('/dashboard/empresas');

    expect(screen.getByTestId('tenant-selection')).toBeInTheDocument();
    expect(screen.getByTestId('location-probe')).toHaveTextContent(
      '/selecionar-tenant|/dashboard/empresas',
    );
  });
});

describe('HOTFIX P0 — ProtectedRoute devolve 403 real e não entra em loop', () => {
  beforeEach(() => {
    mockAuth.isAuthenticated = true;
    mockAuth.isLoading = false;
    mockAuth.person = { id: 'person-1' };
    mockAuth.roles = [];
    mockAuth.permissions = [];
    mockAuth.isAdminMaster = false;
    mockAuth.isCandidate = false;
    mockAuth.isEmpresa = false;
    mockAuth.authError = null;
    mockAuth.tenantMemberships = [];
  });

  it('requireAdminMaster negado em /dashboard renderiza 403 uma única vez', () => {
    let renderCount = 0;

    function Guarded() {
      renderCount += 1;
      return (
        <ProtectedRoute requireAdminMaster>
          <div data-testid="admin-shell">Shell Admin</div>
        </ProtectedRoute>
      );
    }

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<Guarded />} />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('access-denied')).toBeInTheDocument();
    expect(screen.getByText('403')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
    expect(renderCount).toBe(1);
  });

  it('permissão negada em rota tenant-scoped renderiza 403 sem sair da URL', () => {
    mockAuth.roles = [{ id: 'r1', name: 'rh_manager', scope: 'tenant' }];
    mockAuth.permissions = [{ name: 'people.read' }];

    render(
      <MemoryRouter initialEntries={['/dashboard/seguranca']}>
        <LocationProbe />
        <Routes>
          <Route
            path="/dashboard/*"
            element={
              <ProtectedRoute allowedPermissions={['security_events.read']}>
                <div data-testid="security-content">Segurança</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('access-denied')).toBeInTheDocument();
    expect(screen.queryByTestId('security-content')).not.toBeInTheDocument();
    expect(screen.getByTestId('location-probe')).toHaveTextContent(
      '/dashboard/seguranca|',
    );
  });

  it('papel não autorizado em /dashboard não é redirecionado para a própria rota', () => {
    mockAuth.roles = [{ id: 'r1', name: 'viewer', scope: 'tenant' }];

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={['admin_master']}>
                <div data-testid="admin-shell">Shell Admin</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByTestId('access-denied')).toBeInTheDocument();
    expect(screen.queryByTestId('admin-shell')).not.toBeInTheDocument();
  });
});
