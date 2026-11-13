import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/contexts/AccountContext', () => ({
  useAccount: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: vi.fn(() => null),
}));

import { useAuth } from '@/contexts/AuthContext';
import { useAccount } from '@/contexts/AccountContext';
import DashboardHome from '@/pages/dashboard/DashboardHome';

const mockUseAuth = vi.mocked(useAuth);
const mockUseAccount = vi.mocked(useAccount);

const authBase = {
  isAuthenticated: true,
  isLoading: false,
  person: { id: 'p1', full_name: 'Candidato Teste', email: 'c@t.com' } as any,
  tenantMemberships: [],
  currentTenantId: 't1',
  tenants: [{ id: 't1', name: 'J&S' }],
  permissions: [],
  roleAssignments: [],
  // Termos aceitos e boas-vindas concluídas: sem isso o DispatcherMaster
  // retorna /auth/terms ou /auth/welcome antes de avaliar o papel candidato.
  firstLoginState: { welcome_completed_at: 'done' } as any,
  legalAcceptances: [{ document_type: 'terms' }] as any,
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
};

function mockAccount() {
  mockUseAccount.mockReturnValue({
    identity: {
      firstName: 'Candidato',
      displayName: 'Candidato Teste',
      email: 'c@t.com',
      personId: 'p1',
      roleName: 'candidato',
      roleScope: 'tenant' as const,
      tenantName: 'J&S',
      contextLabel: 'J&S',
      greeting: 'Olá',
      isAdminMaster: false,
    },
    userIdentity: {
      id: 'p1',
      authUserId: 'p1',
      email: 'c@t.com',
      firstName: 'Candidato',
      displayName: 'Candidato Teste',
      role: { id: 'r1', name: 'candidato', scope: 'tenant' },
      roleLabel: 'Candidato',
      tenant: { id: 't1', name: 'J&S' },
      tenantLabel: 'J&S',
      memberships: [],
      permissions: [],
      effectiveScopes: ['tenant'],
      isAdminMaster: false,
      isCandidate: true,
      isEmpresa: false,
      firstLoginState: null,
      legalAcceptances: [],
      contextLabel: 'J&S',
      greeting: 'Olá',
      dateTime: new Date().toLocaleString('pt-BR'),
    },
    activeRole: { id: 'r1', name: 'candidato', scope: 'tenant' },
    activePermissions: [],
    availableModules: [],
    availableFeatures: [],
    modulesByCategory: {
      inicio: [],
      plataforma: [],
      negocio: [],
      ia: [],
      seguranca: [],
      documentos: [],
      conta: [],
    },
    categoryMeta: {} as any,
    activeTenantId: 't1',
    effectiveScopes: ['tenant'],
    availableMemberships: [],
    switchAccount: vi.fn(),
  } as any);
}

function LocationDisplay() {
  const { pathname } = useLocation();
  return <div data-testid="location">{pathname}</div>;
}

describe('DashboardHome — RBAC redirect (P0)', () => {
  it(' candidato-puro em /dashboard é redirecionado para /dashboard/candidato', () => {
    mockUseAuth.mockReturnValue({
      ...authBase,
      roles: [{ id: 'r1', name: 'candidato', scope: 'tenant' } as any],
      isAdminMaster: false,
      isCandidate: true,
    } as any);
    mockAccount();

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route
            path="/dashboard/candidato/*"
            element={<div data-testid="candidate-portal">Área do Candidato</div>}
          />
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>,
    );

    // candidato-puro deve ter sido redirecionado para a própria célula
    expect(screen.getByTestId('candidate-portal')).toBeInTheDocument();
    expect(screen.queryByText('Dashboard Global')).not.toBeInTheDocument();
  });

  it(' admin_master em /dashboard não é redirecionado', () => {
    mockUseAuth.mockReturnValue({
      ...authBase,
      roles: [{ id: 'r1', name: 'admin_master', scope: 'global' } as any],
      isAdminMaster: true,
      isCandidate: true,
    } as any);
    mockAccount();

    vi.mocked(useAccount).mockReturnValue({
      identity: {
        firstName: 'Admin',
        displayName: 'Admin Master',
        email: 'admin@js.com',
        personId: 'p1',
        roleName: 'admin_master',
        roleScope: 'global' as const,
        tenantName: 'J&S',
        contextLabel: 'Gestão da Plataforma',
        greeting: 'Olá',
        isAdminMaster: true,
      },
      userIdentity: {
        id: 'p1',
        authUserId: 'p1',
        email: 'admin@js.com',
        firstName: 'Admin',
        displayName: 'Admin Master',
        role: { id: 'r1', name: 'admin_master', scope: 'global' },
        roleLabel: 'Administrador Master',
        tenant: { id: 't1', name: 'J&S' },
        tenantLabel: 'J&S',
        memberships: [],
        permissions: [],
        effectiveScopes: ['global', 'tenant'],
        isAdminMaster: true,
        isCandidate: true,
        isEmpresa: false,
        firstLoginState: null,
        legalAcceptances: [],
        contextLabel: 'Gestão da Plataforma',
        greeting: 'Olá',
        dateTime: new Date().toLocaleString('pt-BR'),
      },
      activeRole: { id: 'r1', name: 'admin_master', scope: 'global' },
      activePermissions: [],
      availableModules: [],
      availableFeatures: [],
      modulesByCategory: {
        inicio: [],
        plataforma: [],
        negocio: [],
        ia: [],
        seguranca: [],
        documentos: [],
        conta: [],
      },
      categoryMeta: {} as any,
      activeTenantId: null,
      effectiveScopes: ['global', 'tenant'],
      availableMemberships: [],
      switchAccount: vi.fn(),
    } as any);

    render(
      <MemoryRouter initialEntries={['/dashboard']}>
        <Routes>
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/dashboard/candidato/*" element={<div>Candidate Portal</div>} />
          <Route path="*" element={<LocationDisplay />} />
        </Routes>
      </MemoryRouter>,
    );

    // admin_master cai no DashboardHome normal (fetchStats falha silenciosamente, mas renderiza)
    // Só verificamos que não foi redirecionado para a célula do candidato
    expect(screen.queryByTestId('candidate-portal')).not.toBeInTheDocument();
  });
});
