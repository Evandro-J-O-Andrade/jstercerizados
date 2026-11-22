/**
 * Testes do dashboard analítico da célula Funcionários.
 *
 * Verifica que o painel deriva os indicadores do vínculo REAL (e não de
 * constantes), que os estados ausentes são declarados e que o painel não
 * renderiza números quando não há vínculo.
 */

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { DashboardFuncionarios } from './DashboardFuncionarios';
import { useFuncionarios } from '@/modules/funcionarios/FuncionariosContext';
import { buildFuncionariosStats } from '@/modules/funcionarios/services';
import type {
  EmployeeContractRow,
  EmployeeDocumentRow,
  MeuVinculo,
} from '@/modules/funcionarios/types';
import type { FuncionariosContextValue } from '@/modules/funcionarios/FuncionariosContext';

vi.mock('@/modules/funcionarios/FuncionariosContext', () => ({
  useFuncionarios: vi.fn(),
}));

const mockUseFuncionarios = vi.mocked(useFuncionarios);

const REF = new Date('2026-11-14T12:00:00Z');

function isoDias(offsetDias: number): string {
  const date = new Date(REF);
  date.setDate(date.getDate() + offsetDias);
  return date.toISOString();
}

const DOCUMENTO_VALIDO: EmployeeDocumentRow = {
  id: 'doc-1',
  employee_id: 'emp-1',
  document_type: 'cpf',
  file_url: 'documentos/doc-1.pdf',
  issue_date: isoDias(-500),
  expiry_date: isoDias(300),
  created_at: isoDias(-500),
  updated_at: isoDias(-500),
};

const DOCUMENTO_VENCIDO: EmployeeDocumentRow = {
  ...DOCUMENTO_VALIDO,
  id: 'doc-2',
  document_type: 'rg',
  expiry_date: isoDias(-5),
};

const CONTRATO: EmployeeContractRow = {
  id: 'ct-1',
  employee_id: 'emp-1',
  contract_type: 'clt',
  start_date: isoDias(-800),
  end_date: null,
  salary: 4500,
  file_url: null,
  created_at: isoDias(-800),
  updated_at: isoDias(-800),
};

function vinculo(overrides: Partial<MeuVinculo> = {}): MeuVinculo {
  return {
    id: 'emp-1',
    employee_code: 'JS-0001',
    hire_date: isoDias(-400),
    termination_date: null,
    status: 'active',
    person: {
      id: 'emp-1',
      auth_user_id: null,
      full_name: 'Maria Souza',
      email: 'maria@example.com',
      phone: null,
      status: 'active',
      metadata: {},
      avatar_url: null,
      created_at: isoDias(-800),
      updated_at: isoDias(-800),
    },
    documents: [DOCUMENTO_VALIDO, DOCUMENTO_VENCIDO],
    positions: [],
    contracts: [CONTRATO],
    statusHistory: [],
    ...overrides,
  };
}

function contexto(
  overrides: Partial<FuncionariosContextValue> = {},
): FuncionariosContextValue {
  const vinculoBase = vinculo();
  const stats = buildFuncionariosStats(vinculoBase, {}, REF);

  return {
    state: 'ready',
    error: null,
    vinculo: vinculoBase,
    stats,
    nome: 'Maria Souza',
    refetch: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function renderPainel(value: FuncionariosContextValue) {
  mockUseFuncionarios.mockReturnValue(value);
  return render(
    <MemoryRouter>
      <DashboardFuncionarios />
    </MemoryRouter>,
  );
}

describe('DashboardFuncionarios', () => {
  it('sauda o colaborador e mostra a situação derivada do vínculo', () => {
    renderPainel(contexto());

    expect(
      screen.getByRole('heading', { name: /Maria Souza/i }),
    ).toBeInTheDocument();
    // "Ativo" aparece no selo do cabeçalho e no indicador de situação.
    expect(screen.getAllByText('Ativo').length).toBeGreaterThan(0);
  });

  it('expõe os indicadores analíticos calculados do vínculo', () => {
    renderPainel(contexto());

    expect(screen.getByText('Documentos válidos')).toBeInTheDocument();
    expect(screen.getByText('1/2')).toBeInTheDocument();
    expect(screen.getByText('Contrato vigente')).toBeInTheDocument();
    // "CLT" aparece no indicador e no cartão de cargo/contrato.
    expect(screen.getAllByText('CLT').length).toBeGreaterThan(0);
    expect(screen.getByText('Tempo de casa')).toBeInTheDocument();
  });

  it('lista a pendência de documento vencido como alerta de perigo', () => {
    renderPainel(contexto());

    const alerta = screen.getByText(/documento vencido/i).closest('a');
    expect(alerta).not.toBeNull();
    expect(alerta?.getAttribute('href')).toBe('/dashboard/funcionarios/documentos');
  });

  it('declara ausência de pendências quando não há alerta', () => {
    const semPendencia = vinculo({
      documents: [DOCUMENTO_VALIDO],
      positions: [
        {
          id: 'ep-1',
          employee_id: 'emp-1',
          position_id: 'pos-1',
          start_date: isoDias(-400),
          end_date: null,
          created_at: isoDias(-400),
          updated_at: isoDias(-400),
        },
      ],
      contracts: [CONTRATO],
      statusHistory: [],
    });
    renderPainel(
      contexto({
        vinculo: semPendencia,
        stats: buildFuncionariosStats(
          semPendencia,
          { 'pos-1': { title: 'Auxiliar de Serviços Gerais', department: 'Operações' } },
          REF,
        ),
      }),
    );

    expect(screen.getByText(/seu cadastro está regular/i)).toBeInTheDocument();
  });

  it('não renderiza indicadores numéricos quando não há vínculo', () => {
    renderPainel(
      contexto({
        state: 'empty',
        vinculo: null,
        stats: null,
      }),
    );

    expect(screen.getByText(/ainda não está ativo/i)).toBeInTheDocument();
    expect(screen.queryByText('Documentos válidos')).not.toBeInTheDocument();
  });

  it('mostra o estado de erro com a mensagem real e permite nova tentativa', () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    renderPainel(
      contexto({
        state: 'error',
        error: 'RLS negou a leitura',
        vinculo: null,
        stats: null,
        refetch,
      }),
    );

    expect(screen.getByText('RLS negou a leitura')).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /tentar novamente/i }),
    ).toBeInTheDocument();
    expect(screen.queryByText('Documentos válidos')).not.toBeInTheDocument();
  });

  it('mostra o estado de carregamento sem exibir números provisórios', () => {
    const { container } = renderPainel(
      contexto({
        state: 'loading',
        vinculo: null,
        stats: null,
      }),
    );

    expect(screen.getByTestId('funcionarios-loading')).toBeInTheDocument();
    expect(screen.queryByText('Documentos válidos')).not.toBeInTheDocument();
    expect(container.textContent).not.toContain('0/0');
  });

  it('agrupa os atalhos da célula em rotas internas reais', () => {
    renderPainel(contexto());

    expect(screen.getByText('Meus atalhos')).toBeInTheDocument();

    const links = screen
      .getAllByRole('link')
      .map((link) => link.getAttribute('href'))
      .filter((href): href is string => Boolean(href));

    expect(links).toEqual(
      expect.arrayContaining([
        '/dashboard/funcionarios/dados',
        '/dashboard/funcionarios/documentos',
        '/dashboard/funcionarios/contrato',
        '/dashboard/funcionarios/historico',
      ]),
    );
  });
});