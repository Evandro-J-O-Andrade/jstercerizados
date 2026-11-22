/**
 * Contexto da célula Funcionários (autoatendimento do colaborador).
 *
 * Responsabilidades:
 * 1. Resolver quem é o usuário autenticado (`useAuth`) e qual o tenant ativo;
 * 2. Carregar APENAS o vínculo funcional do próprio usuário;
 * 3. Derivar os indicadores analíticos (serviço puro `buildFuncionariosStats`);
 * 4. Distinguir explicitamente carregando / erro / sem vínculo / sem tenant /
 *    sem permissão — nunca colapsar "erro" em "lista vazia".
 *
 * Não faz cache global nem polling: o painel é do próprio colaborador e recarrega
 * sob demanda (`refetch`).
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { FUNCIONARIOS_PERMISSIONS } from '../permissions';
import { meuCadastroRepository } from '../repositories';
import { buildFuncionariosStats } from '../services';
import type {
  FuncionariosDashboardStats,
  FuncionariosLoadState,
  MeuVinculo,
} from '../types';

export interface FuncionariosContextValue {
  /** Estado explícito da carga. */
  state: FuncionariosLoadState;
  /** Mensagem real do erro quando `state === 'error'`. */
  error: string | null;
  /** Vínculo funcional do próprio usuário, quando houver. */
  vinculo: MeuVinculo | null;
  /** Indicadores derivados, quando o vínculo existe. */
  stats: FuncionariosDashboardStats | null;
  /** Nome de exibição do colaborador (ou "Colaborador"). */
  nome: string;
  /** Recarrega os dados do vínculo. */
  refetch: () => Promise<void>;
}

const FuncionariosContext = createContext<FuncionariosContextValue | null>(null);

/** Mensagem estável para o caso de a consulta falhar. */
const ERRO_CARGA =
  'Não foi possível carregar seus dados funcionais. Tente novamente em instantes.';

export function FuncionariosProvider({ children }: { children: ReactNode }) {
  const { person, currentTenantId, hasPermission } = useAuth();

  const [state, setState] = useState<FuncionariosLoadState>('loading');
  const [error, setError] = useState<string | null>(null);
  const [vinculo, setVinculo] = useState<MeuVinculo | null>(null);
  const [titulosCargo, setTitulosCargo] = useState<
    Record<string, { title: string; department: string | null }>
  >({});

  const podeLerVinculo = hasPermission(FUNCIONARIOS_PERMISSIONS.cellAccess);

  const load = useCallback(async () => {
    if (!currentTenantId) {
      setVinculo(null);
      setError(null);
      setState('no-tenant');
      return;
    }

    if (!podeLerVinculo) {
      setVinculo(null);
      setError(null);
      setState('forbidden');
      return;
    }

    if (!person?.id) {
      setVinculo(null);
      setError(null);
      setState('empty');
      return;
    }

    setState('loading');
    setError(null);

    try {
      const resultado = await meuCadastroRepository.findMeuCadastro(
        currentTenantId,
        person.id,
      );
      setVinculo(resultado.vinculo);
      setTitulosCargo(resultado.titulosCargo);
      setState(resultado.vinculo ? 'ready' : 'empty');
    } catch (loadError) {
      setVinculo(null);
      setTitulosCargo({});
      setError(loadError instanceof Error ? loadError.message : ERRO_CARGA);
      setState('error');
    }
  }, [currentTenantId, person?.id, podeLerVinculo]);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(
    () => (vinculo ? buildFuncionariosStats(vinculo, titulosCargo) : null),
    [vinculo, titulosCargo],
  );

  const value = useMemo<FuncionariosContextValue>(
    () => ({
      state,
      error,
      vinculo,
      stats,
      nome: person?.full_name ?? 'Colaborador',
      refetch: load,
    }),
    [error, load, person?.full_name, state, stats, vinculo],
  );

  return (
    <FuncionariosContext.Provider value={value}>
      {children}
    </FuncionariosContext.Provider>
  );
}

/**
 * Acesso ao contexto da célula.
 *
 * @throws Lança se usado fora de `FuncionariosProvider` — falha de composição
 *   é erro de programação e deve aparecer, não virar estado vazio silencioso.
 */
export function useFuncionarios(): FuncionariosContextValue {
  const context = useContext(FuncionariosContext);
  if (!context) {
    throw new Error(
      'useFuncionarios deve ser usado dentro de <FuncionariosProvider>.',
    );
  }
  return context;
}