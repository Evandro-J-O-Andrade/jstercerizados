/**
 * Testes do contexto da célula Funcionários.
 *
 * O ponto central é a DISTINÇÃO DE ESTADOS: erro de consulta nunca é exibido
 * como "sem vínculo", e "sem permissão" nunca aparece como carregamento. Se
 * essa distinção se perder, o colaborador recebe informação falsa sobre o próprio
 * cadastro.
 */

import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { FuncionariosProvider, useFuncionarios } from './FuncionariosContext';
import { useAuth } from '@/contexts/AuthContext';
import { meuCadastroRepository } from '@/modules/funcionarios/repositories';
import type { MeuVinculo } from '../types';

vi.mock('@/contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('@/modules/funcionarios/repositories', () => ({
  meuCadastroRepository: {
    findMeuCadastro: vi.fn(),
  },
}));

const mockUseAuth = vi.mocked(useAuth);
const mockFindMeuCadastro = vi.mocked(meuCadastroRepository.findMeuCadastro);

function wrapper({ children }: { children: ReactNode }) {
  return <FuncionariosProvider>{children}</FuncionariosProvider>;
}

function autenticar(overrides: Record<string, unknown> = {}) {
  const permissoes = new Set<string>(['employees.read', 'account.read']);
  mockUseAuth.mockReturnValue({
    person: { id: 'person-1', full_name: 'Maria Souza' },
    currentTenantId: 'tenant-1',
    hasPermission: (codigo: string) => permissoes.has(codigo),
    ...overrides,
  } as unknown as ReturnType<typeof useAuth>);
}

const VINCULO: MeuVinculo = {
  id: 'person-1',
  employee_code: 'JS-0001',
  hire_date: '2025-11-14T00:00:00.000Z',
  termination_date: null,
  status: 'active',
  person: {
    id: 'person-1',
    auth_user_id: null,
    full_name: 'Maria Souza',
    email: 'maria@example.com',
    phone: null,
    status: 'active',
    metadata: {},
    avatar_url: null,
    created_at: '2025-11-14T00:00:00.000Z',
    updated_at: '2025-11-14T00:00:00.000Z',
  },
  documents: [],
  positions: [],
  contracts: [],
  statusHistory: [],
};

beforeEach(() => {
  vi.clearAllMocks();
  mockUseAuth.mockReturnValue({} as ReturnType<typeof useAuth>);
  mockFindMeuCadastro.mockResolvedValue({ vinculo: null, titulosCargo: {} });
});

describe('FuncionariosContext', () => {
  it('expõe estado no-tenant quando não há tenant ativo', async () => {
    autenticar({ currentTenantId: null });
    const { result } = renderHook(() => useFuncionarios(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe('no-tenant'));
    expect(mockFindMeuCadastro).not.toHaveBeenCalled();
  });

  it('expõe estado forbidden quando falta a permissão de entrada', async () => {
    autenticar({ hasPermission: () => false });
    const { result } = renderHook(() => useFuncionarios(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe('forbidden'));
    expect(mockFindMeuCadastro).not.toHaveBeenCalled();
  });

  it('expõe estado error com a mensagem real quando a consulta falha', async () => {
    autenticar();
    mockFindMeuCadastro.mockRejectedValue(new Error('RLS negou a leitura'));
    const { result } = renderHook(() => useFuncionarios(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe('error'));
    expect(result.current.error).toBe('RLS negou a leitura');
    expect(result.current.vinculo).toBeNull();
    expect(result.current.stats).toBeNull();
  });

  it('expõe estado empty (e não error) quando o usuário não tem vínculo', async () => {
    autenticar();
    mockFindMeuCadastro.mockResolvedValue({ vinculo: null, titulosCargo: {} });
    const { result } = renderHook(() => useFuncionarios(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe('empty'));
    expect(result.current.error).toBeNull();
    expect(result.current.stats).toBeNull();
  });

  it('expõe estado ready e deriva os indicadores quando há vínculo', async () => {
    autenticar();
    mockFindMeuCadastro.mockResolvedValue({ vinculo: VINCULO, titulosCargo: {} });
    const { result } = renderHook(() => useFuncionarios(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    expect(result.current.vinculo?.employee_code).toBe('JS-0001');
    expect(result.current.stats?.completude.total).toBe(4);
    expect(result.current.nome).toBe('Maria Souza');
    expect(mockFindMeuCadastro).toHaveBeenCalledWith('tenant-1', 'person-1');
  });

  it('lê sempre o vínculo do próprio usuário (tenant ativo + person.id)', async () => {
    autenticar({ person: { id: 'person-42', full_name: 'Outra Pessoa' } });
    mockFindMeuCadastro.mockResolvedValue({ vinculo: VINCULO, titulosCargo: {} });

    const { result } = renderHook(() => useFuncionarios(), { wrapper });
    await waitFor(() => expect(result.current.state).toBe('ready'));

    expect(mockFindMeuCadastro).toHaveBeenCalledWith('tenant-1', 'person-42');
  });

  it('recarrega os dados sob demanda sem trocar de estado indevidamente', async () => {
    autenticar();
    mockFindMeuCadastro.mockResolvedValue({ vinculo: VINCULO, titulosCargo: {} });
    const { result } = renderHook(() => useFuncionarios(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe('ready'));
    await result.current.refetch();

    expect(mockFindMeuCadastro).toHaveBeenCalledTimes(2);
  });
});