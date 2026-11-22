import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StrictMode, useState } from 'react';
import { render, screen, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';

/**
 * P0 Welcome recorrente — causa raiz no `AuthContext`.
 *
 * (1) A leitura de `first_login_state` não verificava o `error` do Supabase: um
 *     erro era tratado como "registro inexistente" e empurrava o usuário para a
 *     Welcome.
 * (2) `updateFirstLoginState` só atualizava o estado quando `prev` existia
 *     (`prev ? {...prev, ...updates} : null`): com o estado nulo, o upsert
 *     funcionava mas o AuthRoute continuava vendo `welcome_completed_at` ausente
 *     e devolvia o usuário para `/auth/welcome`.
 */

const mockAuthGetSession = vi.fn<
  () => Promise<{
    data: { session: { user: { id: string } } | null };
    error: null;
  }>
>(() => Promise.resolve({ data: { session: null }, error: null }));

const mockAuthOnAuthStateChange = vi.fn(() => ({
  data: { subscription: { unsubscribe: vi.fn() } },
}));

/**
 * O `updateFirstLoginState` usa `.upsert(...).select('person_id')` para confirmar
 * que a linha foi realmente gravada. Um UPSERT barrado pela RLS devolve 0 linhas
 * **sem erro** — por isso o mock reproduz os dois formatos de resposta.
 */
function upsertResultado({
  data = [{ person_id: 'person-1' }],
  error = null,
}: {
  data?: Array<{ person_id: string }> | null;
  error?: { message: string } | null;
} = {}) {
  return {
    select: vi.fn().mockResolvedValue({ data, error }),
  };
}

const createChain = () => ({
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockReturnThis(),
  maybeSingle: vi.fn().mockReturnThis(),
  order: vi.fn().mockReturnThis(),
  in: vi.fn().mockReturnThis(),
  single: vi.fn().mockReturnThis(),
  upsert: vi.fn(() => upsertResultado()),
});

const mockFrom = vi.fn((_table: string) => createChain());

const mockSupabase = {
  auth: {
    getSession: mockAuthGetSession,
    onAuthStateChange: mockAuthOnAuthStateChange,
    signInWithPassword: vi.fn(),
    signOut: vi.fn(),
  },
  from: mockFrom,
};

vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: vi.fn(() => mockSupabase),
}));

function Probe() {
  const {
    isLoading,
    person,
    firstLoginState,
    firstLoginStateError,
    updateFirstLoginState,
  } = useAuth();

  const [retorno, setRetorno] = useState<string>('sem-chamada');

  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="person">{person?.id ?? 'sem-person'}</span>
      <span data-testid="state">
        {firstLoginState ? JSON.stringify(firstLoginState) : 'null'}
      </span>
      <span data-testid="erro">{firstLoginStateError ?? 'sem-erro'}</span>
      <span data-testid="retorno">{retorno}</span>
      <button
        type="button"
        onClick={() => {
          setRetorno('pendente');
          void updateFirstLoginState({
            welcome_completed_at: '2026-11-14T12:00:00.000Z',
            first_login_completed: true,
          }).then((r) => {
            setRetorno(r.error ? `erro:${r.error}` : 'ok');
          });
        }}
      >
        concluir welcome
      </button>
    </div>
  );
}

/** Monta as cadeias do Supabase com `firstLogin` configurável. */
function configurarBanco({
  firstLoginData,
  firstLoginError = null,
}: {
  firstLoginData: Record<string, unknown> | null;
  firstLoginError: { message: string } | null;
}) {
  mockAuthGetSession.mockResolvedValue({
    data: { session: { user: { id: 'user-1' } } },
    error: null,
  });

  const people = createChain();
  people.maybeSingle.mockResolvedValue({
    data: {
      id: 'person-1',
      auth_user_id: 'user-1',
      full_name: 'Teste',
      email: 'teste@example.com',
      status: 'active',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    },
    error: null,
  });

  const memberships = createChain();
  memberships.order.mockResolvedValue({
    data: [
      {
        id: 'membership-1',
        tenant_id: 'tenant-1',
        person_id: 'person-1',
        membership_role: 'tenant_admin',
        status: 'active',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    ],
    error: null,
  });

  const tenants = createChain();
  tenants.in.mockResolvedValue({
    data: [{ id: 'tenant-1', name: 'Tenant 1' }],
    error: null,
  });

  const roleAssignments = createChain();
  roleAssignments.eq.mockResolvedValue({ data: [], error: null });

  const roles = createChain();
  roles.in.mockResolvedValue({ data: [], error: null });

  const rolePermissions = createChain();
  rolePermissions.in.mockResolvedValue({ data: [], error: null });

  const permissions = createChain();
  permissions.in.mockResolvedValue({ data: [], error: null });

  const firstLogin = createChain();
  firstLogin.maybeSingle.mockResolvedValue({
    data: firstLoginData,
    error: firstLoginError,
  });
  firstLogin.upsert.mockImplementation(() => upsertResultado());

  const legal = createChain();
  legal.order.mockResolvedValue({ data: [], error: null });

  mockFrom.mockImplementation((table: string) => {
    switch (table) {
      case 'people':
        return people;
      case 'tenant_memberships':
        return memberships;
      case 'tenants':
        return tenants;
      case 'role_assignments':
        return roleAssignments;
      case 'roles':
        return roles;
      case 'role_permissions':
        return rolePermissions;
      case 'permissions':
        return permissions;
      case 'first_login_state':
        return firstLogin;
      case 'legal_acceptances':
        return legal;
      default:
        return createChain();
    }
  });

  return { firstLogin };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockFrom.mockImplementation(() => createChain());
});

describe('AuthContext — first_login_state', () => {
  it('erro de leitura vira estado de erro, não "Welcome pendente"', async () => {
    configurarBanco({
      firstLoginData: null,
      firstLoginError: { message: 'permission denied for table' },
    });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
      expect(screen.getByTestId('person').textContent).toBe('person-1');
    });

    expect(screen.getByTestId('state').textContent).toBe('null');
    // A mensagem é saneada por `normalizeError` (não vaza detalhe do banco),
    // mas o estado de erro precisa existir — é o que impede o redirect para a Welcome.
    expect(screen.getByTestId('erro').textContent).not.toBe('sem-erro');
    expect(screen.getByTestId('erro').textContent?.length).toBeGreaterThan(0);
  });

  it('upsert bem-sucedido preenche o estado mesmo quando estava nulo', async () => {
    configurarBanco({
      firstLoginData: null,
      firstLoginError: null,
    });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('person').textContent).toBe('person-1');
    });
    expect(screen.getByTestId('state').textContent).toBe('null');

    await act(async () => {
      screen.getByRole('button', { name: 'concluir welcome' }).click();
    });

    await waitFor(() => {
      const estado = JSON.parse(
        screen.getByTestId('state').textContent || '{}',
      ) as Record<string, unknown>;
      expect(estado.welcome_completed_at).toBe('2026-11-14T12:00:00.000Z');
      expect(estado.first_login_completed).toBe(true);
    });
  });

  it('leitura bem-sucedida hidrata o estado (Welcome não reaparece)', async () => {
    configurarBanco({
      firstLoginData: {
        person_id: 'person-1',
        welcome_completed_at: '2026-11-01T09:00:00.000Z',
        first_login_completed: true,
      },
      firstLoginError: null,
    });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => {
      const estado = JSON.parse(
        screen.getByTestId('state').textContent || '{}',
      ) as Record<string, unknown>;
      expect(estado.welcome_completed_at).toBe('2026-11-01T09:00:00.000Z');
    });
    expect(screen.getByTestId('erro').textContent).toBe('sem-erro');
  });

  it('falha no UPSERT não marca a Welcome como concluída', async () => {
    const { firstLogin } = configurarBanco({
      firstLoginData: null,
      firstLoginError: null,
    });
    firstLogin.upsert.mockImplementation(() =>
      upsertResultado({
        data: null,
        error: { message: 'duplicate key value violates unique constraint' },
      }),
    );

    const erroConsole = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('person').textContent).toBe('person-1');
    });

    await act(async () => {
      screen.getByRole('button', { name: 'concluir welcome' }).click();
    });

    // O estado local NÃO pode fingir sucesso: se finge, o AuthRoute libera o
    // acesso e a Welcome "volta" na próxima navegação.
    await waitFor(() => {
      expect(screen.getByTestId('retorno').textContent).toMatch(/^erro:/);
    });
    expect(screen.getByTestId('state').textContent).toBe('null');
    expect(screen.getByTestId('erro').textContent).toBe('sem-erro');

    erroConsole.mockRestore();
  });

  it('UPSERT sem erro mas sem linha gravada (RLS) não marca a Welcome', async () => {
    // Reproduz o caso real: a policy de `first_login_state` barra a escrita e o
    // PostgREST responde 200/204 com 0 linhas e `error = null`.
    const { firstLogin } = configurarBanco({
      firstLoginData: null,
      firstLoginError: null,
    });
    firstLogin.upsert.mockImplementation(() =>
      upsertResultado({ data: [], error: null }),
    );

    const erroConsole = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('person').textContent).toBe('person-1');
    });

    await act(async () => {
      screen.getByRole('button', { name: 'concluir welcome' }).click();
    });

    await waitFor(() => {
      expect(screen.getByTestId('retorno').textContent).toMatch(/^erro:/);
    });
    // Sem linha confirmada, o estado local continua nulo: o AuthRoute não libera.
    expect(screen.getByTestId('state').textContent).toBe('null');

    erroConsole.mockRestore();
  });

  it('sessão expirada não é confundida com erro de leitura', async () => {
    mockAuthGetSession.mockResolvedValue({
      data: { session: null },
      error: null,
    });

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    expect(screen.getByTestId('person').textContent).toBe('sem-person');
    expect(screen.getByTestId('state').textContent).toBe('null');
    // Sem sessão não há o que ler: é ausência de estado, não falha de consulta.
    expect(screen.getByTestId('erro').textContent).toBe('sem-erro');
    // E não há escrita possível contra o banco.
    expect(mockFrom).not.toHaveBeenCalledWith('first_login_state');
  });

  it('sobrevive a StrictMode (efeito duplicado não duplica leitura/estado)', async () => {
    configurarBanco({
      firstLoginData: {
        person_id: 'person-1',
        welcome_completed_at: '2026-11-02T09:00:00.000Z',
        first_login_completed: true,
      },
      firstLoginError: null,
    });

    render(
      <StrictMode>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </StrictMode>,
    );

    await waitFor(() => {
      expect(screen.getByTestId('person').textContent).toBe('person-1');
      const estado = JSON.parse(
        screen.getByTestId('state').textContent || '{}',
      ) as Record<string, unknown>;
      expect(estado.welcome_completed_at).toBe('2026-11-02T09:00:00.000Z');
    });
    expect(screen.getByTestId('erro').textContent).toBe('sem-erro');
  });

  it('remontagem repetida (F5) mantém o estado coerente', async () => {
    configurarBanco({
      firstLoginData: {
        person_id: 'person-1',
        welcome_completed_at: '2026-11-03T09:00:00.000Z',
        first_login_completed: true,
      },
      firstLoginError: null,
    });

    for (let i = 0; i < 3; i += 1) {
      const { unmount } = render(
        <AuthProvider>
          <Probe />
        </AuthProvider>,
      );

      await waitFor(() => {
        expect(screen.getByTestId('person').textContent).toBe('person-1');
      });

      const estado = JSON.parse(
        screen.getByTestId('state').textContent || '{}',
      ) as Record<string, unknown>;
      expect(estado.welcome_completed_at).toBe('2026-11-03T09:00:00.000Z');
      expect(estado.first_login_completed).toBe(true);
      expect(screen.getByTestId('erro').textContent).toBe('sem-erro');

      unmount();
    }
  });
});