import { describe, expect, it } from 'vitest';
import {
  DIAS_ALERTA_DOCUMENTO,
  classificarDocumento,
  nomeContrato,
  nomeDocumento,
  nomeStatus,
  statusTone,
} from '../constants';
import {
  agruparDocumentosPorSituacao,
  buildAlertas,
  buildCargos,
  buildCompletude,
  buildContratos,
  buildDocumentos,
  buildFuncionariosStats,
  buildHistorico,
  calcularTempoDeCasa,
  formatarData,
  selecionarCargoAtual,
  selecionarContratoAtivo,
} from './funcionarios-stats.service';
import type {
  EmployeeContractRow,
  EmployeeDocumentRow,
  EmployeePositionRow,
  EmployeeStatusHistoryRow,
  MeuVinculo,
  PeopleRow,
} from '../types';
import type { TituloCargo } from '../repositories';

/** Data de referência fixa para que os testes não dependam do relógio. */
const REF = new Date('2026-11-14T12:00:00Z');

function isoDias(offsetDias: number): string {
  const date = new Date(REF);
  date.setDate(date.getDate() + offsetDias);
  return date.toISOString();
}

function documento(overrides: Partial<EmployeeDocumentRow> = {}): EmployeeDocumentRow {
  return {
    id: 'doc-1',
    employee_id: 'emp-1',
    document_type: 'cpf',
    file_url: 'documentos/doc-1.pdf',
    issue_date: isoDias(-400),
    expiry_date: isoDias(200),
    created_at: isoDias(-400),
    updated_at: isoDias(-400),
    ...overrides,
  };
}

function contrato(overrides: Partial<EmployeeContractRow> = {}): EmployeeContractRow {
  return {
    id: 'ct-1',
    employee_id: 'emp-1',
    contract_type: 'clt',
    start_date: isoDias(-800),
    end_date: null,
    salary: 4500,
    file_url: null,
    created_at: isoDias(-800),
    updated_at: isoDias(-800),
    ...overrides,
  };
}

function vinculoCargo(
  overrides: Partial<EmployeePositionRow> = {},
): EmployeePositionRow {
  return {
    id: 'ep-1',
    employee_id: 'emp-1',
    position_id: 'pos-1',
    start_date: isoDias(-400),
    end_date: null,
    created_at: isoDias(-400),
    updated_at: isoDias(-400),
    ...overrides,
  };
}

function historicoStatus(
  overrides: Partial<EmployeeStatusHistoryRow> = {},
): EmployeeStatusHistoryRow {
  return {
    id: 'hs-1',
    employee_id: 'emp-1',
    status: 'active',
    start_date: isoDias(-400),
    end_date: null,
    notes: null,
    created_at: isoDias(-400),
    updated_at: isoDias(-400),
    ...overrides,
  };
}

function vinculo(overrides: Partial<MeuVinculo> = {}): MeuVinculo {
  const person: PeopleRow = {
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
  };

  return {
    id: 'emp-1',
    employee_code: 'JS-0001',
    hire_date: isoDias(-400),
    termination_date: null,
    status: 'active',
    person,
    documents: [],
    positions: [],
    contracts: [],
    statusHistory: [],
    ...overrides,
  };
}

describe('classificarDocumento', () => {
  it('classifica documento sem data como undated (não como vencido)', () => {
    expect(classificarDocumento(null, REF)).toBe('undated');
    expect(classificarDocumento(undefined, REF)).toBe('undated');
    expect(classificarDocumento('nao-e-data', REF)).toBe('undated');
  });

  it('separa vencido, a vencer e válido pelo limiar configurado', () => {
    expect(classificarDocumento(isoDias(-1), REF)).toBe('expired');
    expect(classificarDocumento(isoDias(0), REF)).toBe('expiring');
    expect(classificarDocumento(isoDias(DIAS_ALERTA_DOCUMENTO), REF)).toBe('expiring');
    expect(classificarDocumento(isoDias(DIAS_ALERTA_DOCUMENTO + 1), REF)).toBe('valid');
  });
});

describe('calcularTempoDeCasa', () => {
  it('devolve null quando não há data de admissão', () => {
    expect(calcularTempoDeCasa(null, REF)).toBeNull();
    expect(calcularTempoDeCasa('', REF)).toBeNull();
    expect(calcularTempoDeCasa('invalida', REF)).toBeNull();
  });

  it('descreve dias, meses e anos sem inventar período', () => {
    expect(calcularTempoDeCasa(isoDias(0), REF)?.rotulo).toBe('0 dias');
    expect(calcularTempoDeCasa(isoDias(-1), REF)?.rotulo).toBe('1 dia');
    expect(calcularTempoDeCasa(isoDias(-45), REF)?.rotulo).toBe('1 mês');
    expect(calcularTempoDeCasa(isoDias(-800), REF)?.rotulo).toBe('2 anos e 2 meses');
  });
});

describe('buildDocumentos', () => {
  it('ordena do mais urgente para o menos urgente e deriva rótulos', () => {
    const documentos = buildDocumentos(
      [
        documento({ id: 'a', document_type: 'rg', expiry_date: isoDias(500) }),
        documento({ id: 'b', document_type: 'cpf', expiry_date: isoDias(-10) }),
        documento({ id: 'c', document_type: 'ctps', expiry_date: isoDias(10) }),
        documento({ id: 'd', document_type: 'pis', expiry_date: null }),
      ],
      REF,
    );

    expect(documentos.map((item) => item.id)).toEqual(['b', 'c', 'a', 'd']);
    expect(documentos[0].situacao).toBe('expired');
    expect(documentos[0].diasParaVencer).toBe(-10);
    expect(documentos[3].situacao).toBe('undated');
    expect(documentos[3].diasParaVencer).toBeNull();
    expect(documentos[0].tipoRotulo).toBe('CPF');
  });

  it('agrupa por situação preservando as quatro chaves', () => {
    const agrupado = agruparDocumentosPorSituacao(
      buildDocumentos(
        [
          documento({ id: 'a', expiry_date: isoDias(500) }),
          documento({ id: 'b', expiry_date: isoDias(-10) }),
          documento({ id: 'c', expiry_date: null }),
        ],
        REF,
      ),
    );

    expect(agrupado).toEqual({ valid: 1, expiring: 0, expired: 1, undated: 1 });
  });
});

describe('buildContratos', () => {
  it('marca vigência e dias para o término', () => {
    const contratos = buildContratos(
      [
        contrato({ id: 'ct-encerrado', end_date: isoDias(-5) }),
        contrato({ id: 'ct-aberto' }),
        contrato({ id: 'ct-30', end_date: isoDias(30) }),
      ],
      REF,
    );

    expect(contratos.find((item) => item.id === 'ct-aberto')?.vigente).toBe(true);
    expect(
      contratos.find((item) => item.id === 'ct-aberto')?.diasParaTermino,
    ).toBeNull();
    expect(
      contratos.find((item) => item.id === 'ct-30')?.diasParaTermino,
    ).toBe(30);
    expect(
      contratos.find((item) => item.id === 'ct-encerrado')?.vigente,
    ).toBe(false);
  });

  it('seleciona o contrato vigente mais recente como ativo', () => {
    const contratos = buildContratos(
      [
        contrato({ id: 'antigo', start_date: isoDias(-900), end_date: isoDias(-10) }),
        contrato({ id: 'atual', start_date: isoDias(-200) }),
      ],
      REF,
    );

    expect(selecionarContratoAtivo(contratos)?.id).toBe('atual');
  });

  it('devolve null quando não há contrato vigente', () => {
    const contratos = buildContratos([contrato({ end_date: isoDias(-1) })], REF);
    expect(selecionarContratoAtivo(contratos)).toBeNull();
  });
});

describe('buildCargos', () => {
  it('usa o título resolvido e marca o cargo em curso', () => {
    const cargos = buildCargos(
      [vinculoCargo({ id: 'ep-atual' }), vinculoCargo({ id: 'ep-antigo', end_date: isoDias(-30) })],
      { 'pos-1': { title: 'Auxiliar de Limpeza', department: 'Operações' } },
      REF,
    );

    expect(cargos[0].id).toBe('ep-atual');
    expect(cargos[0].cargo).toBe('Auxiliar de Limpeza');
    expect(cargos[0].departamento).toBe('Operações');
    expect(cargos[0].atual).toBe(true);
    expect(selecionarCargoAtual(cargos)?.id).toBe('ep-atual');
  });

  it('declara cargo indisponível quando o título não pôde ser resolvido', () => {
    const cargos = buildCargos([vinculoCargo()], {}, REF);
    expect(cargos[0].cargo).toBeNull();
    expect(cargos[0].departamento).toBeNull();
    expect(cargos[0].atual).toBe(true);
  });
});

describe('buildHistorico', () => {
  it('coloca o registro em curso primeiro e deriva o rótulo', () => {
    const historico = buildHistorico([
      historicoStatus({ id: 'hs-antigo', status: 'inactive', start_date: isoDias(-800), end_date: isoDias(-400) }),
      historicoStatus({ id: 'hs-atual', status: 'on_leave' }),
    ]);

    expect(historico[0].id).toBe('hs-atual');
    expect(historico[0].atual).toBe(true);
    expect(historico[0].statusRotulo).toBe('Afastado');
    expect(historico[1].atual).toBe(false);
  });
});

describe('buildCompletude', () => {
  it('conta apenas etapas com dado real', () => {
    const base = vinculo();
    const incompleto = buildCompletude(base, [], [], []);

    expect(incompleto.total).toBe(4);
    expect(incompleto.concluidas).toBe(1);
    expect(incompleto.percentual).toBe(25);

    const completo = buildCompletude(
      base,
      buildCargos([vinculoCargo()], { 'pos-1': { title: 'Cargo', department: null } }, REF),
      buildContratos([contrato()], REF),
      buildDocumentos([documento()], REF),
    );

    expect(completo.concluidas).toBe(4);
    expect(completo.percentual).toBe(100);
  });
});

describe('buildAlertas', () => {
  it('não cria alerta quando não há pendência', () => {
    const documentos = buildDocumentos([documento({ expiry_date: isoDias(300) })], REF);
    const contratos = buildContratos([contrato()], REF);
    const completude = buildCompletude(
      vinculo(),
      buildCargos([vinculoCargo()], { 'pos-1': { title: 'Cargo', department: null } }, REF),
      contratos,
      documentos,
    );

    expect(buildAlertas(documentos, contratos, completude)).toEqual([]);
  });

  it('emite alerta de perigo para documento vencido', () => {
    const documentos = buildDocumentos([documento({ expiry_date: isoDias(-3) })], REF);
    const completude = buildCompletude(
      vinculo(),
      buildCargos([vinculoCargo()], { 'pos-1': { title: 'Cargo', department: null } }, REF),
      buildContratos([contrato()], REF),
      documentos,
    );

    const alertas = buildAlertas(documentos, [contrato()], completude);
    expect(alertas.map((alerta) => alerta.id)).toContain('documentos-vencidos');
    expect(alertas.find((alerta) => alerta.id === 'documentos-vencidos')?.tom).toBe('danger');
  });

  it('emite alerta de aviso para documento a vencer e contrato próximo do fim', () => {
    const documentos = buildDocumentos([documento({ expiry_date: isoDias(20) })], REF);
    const contratos = buildContratos([contrato({ end_date: isoDias(10) })], REF);
    const completude = buildCompletude(
      vinculo(),
      buildCargos([vinculoCargo()], { 'pos-1': { title: 'Cargo', department: null } }, REF),
      contratos,
      documentos,
    );

    const ids = buildAlertas(documentos, contratos, completude).map((alerta) => alerta.id);
    expect(ids).toContain('documentos-a-vencer');
    expect(ids).toContain('contrato-a-vencer');
  });

  it('aponta o cadastro incompleto como informativo', () => {
    const alertas = buildAlertas([], [], buildCompletude(vinculo(), [], [], []));
    const incompleto = alertas.find((alerta) => alerta.id === 'cadastro-incompleto');

    expect(incompleto?.tom).toBe('info');
    expect(incompleto?.descricao).toContain('Cargo e lotação');
  });
});

describe('buildFuncionariosStats', () => {
  it('monta os indicadores a partir do vínculo real', () => {
    const titulos: Record<string, TituloCargo> = {
      'pos-1': { title: 'Auxiliar de Serviços Gerais', department: 'Operações' },
    };

    const stats = buildFuncionariosStats(
      vinculo({
        documents: [
          documento({ id: 'valido', document_type: 'cpf', expiry_date: isoDias(400) }),
          documento({ id: 'vencido', document_type: 'rg', expiry_date: isoDias(-5) }),
          documento({ id: 'sem-data', document_type: 'ctps', expiry_date: null }),
        ],
        positions: [vinculoCargo()],
        contracts: [contrato()],
        statusHistory: [historicoStatus()],
      }),
      titulos,
      REF,
    );

    expect(stats.documentos).toHaveLength(3);
    expect(stats.documentosPorSituacao).toEqual({
      valid: 1,
      expiring: 0,
      expired: 1,
      undated: 1,
    });
    expect(stats.cargoAtual?.cargo).toBe('Auxiliar de Serviços Gerais');
    expect(stats.contratoAtivo?.tipoRotulo).toBe('CLT');
    expect(stats.completude.percentual).toBe(100);
    expect(stats.alertas.some((alerta) => alerta.id === 'documentos-vencidos')).toBe(true);
    expect(stats.tempoDeCasa?.rotulo).toBe('1 ano e 1 mês');
  });

  it('não inventa indicadores quando o vínculo está vazio', () => {
    const stats = buildFuncionariosStats(
      vinculo({
        hire_date: null,
        documents: [],
        positions: [],
        contracts: [],
        statusHistory: [],
      }),
      {},
      REF,
    );

    expect(stats.documentos).toEqual([]);
    expect(stats.cargoAtual).toBeNull();
    expect(stats.contratoAtivo).toBeNull();
    expect(stats.historico).toEqual([]);
    expect(stats.tempoDeCasa).toBeNull();
    expect(stats.completude.percentual).toBe(25);
  });
});

describe('rótulos de domínio', () => {
  it('usa fallback explícito quando o código não é conhecido', () => {
    expect(nomeDocumento('cpf')).toBe('CPF');
    expect(nomeDocumento('desconhecido')).toBe('desconhecido');
    expect(nomeDocumento(null)).toBe('Documento');
    expect(nomeContrato('clt')).toBe('CLT');
    expect(nomeContrato(null)).toBe('Contrato');
    expect(nomeStatus('active')).toBe('Ativo');
    expect(nomeStatus(null)).toBe('Sem situação registrada');
  });

  it('mapeia o tom da situação funcional', () => {
    expect(statusTone('active')).toBe('success');
    expect(statusTone('terminated')).toBe('danger');
    expect(statusTone('on_leave')).toBe('warning');
    expect(statusTone('suspended')).toBe('warning');
    expect(statusTone('desconhecido')).toBe('secondary');
  });

  it('formata datas ausentes sem quebrar', () => {
    expect(formatarData(null)).toBe('Não informada');
    expect(formatarData('invalida')).toBe('Não informada');
    expect(formatarData(isoDias(0))).toBe('14/11/2026');
  });
});