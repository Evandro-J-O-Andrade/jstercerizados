/**
 * Camada de serviços da célula Funcionários.
 *
 * Este arquivo é a derivação ANALÍTICA do autoatendimento: transforma as linhas
 * reais do banco em indicadores do próprio colaborador. É intencionalmente
 * puramente funcional (sem I/O, sem React) para poder ser testado com dados
 * fixos e para não esconder cálculo dentro de componente.
 *
 * Nenhuma métrica aqui é estimada, arredondada para cima ou preenchida por
 * presunção: o que não existe no banco aparece como ausência explícita.
 */

import {
  classificarDocumento,
  DIAS_ALERTA_DOCUMENTO,
  nomeContrato,
  nomeDocumento,
  nomeStatus,
  type DocumentoSituacao,
} from '../constants';
import type { TituloCargo } from '../repositories';
import type {
  CompletudeCadastro,
  CompletudeEtapa,
  FuncionariosDashboardStats,
  MeuCargo,
  MeuContrato,
  MeuDocumento,
  MeuHistoricoStatus,
  MeuVinculo,
  TempoDeCasa,
} from '../types';
import type { AlertaFuncionario } from '../types';

const MS_DIA = 1000 * 60 * 60 * 24;

/** Data de referência das derivações; injetável para teste. */
export function hojeReferencia(reference?: Date): Date {
  if (reference) return reference;
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Diferença em dias inteiros entre duas datas (calendário, sem horas). */
export function diasEntre(inicio: Date, fim: Date): number {
  const a = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate());
  const b = new Date(fim.getFullYear(), fim.getMonth(), fim.getDate());
  return Math.round((b.getTime() - a.getTime()) / MS_DIA);
}

/** Converte uma string ISO em `Date` de calendário, ou `null` se inválida. */
function paraData(valor: string | null | undefined): Date | null {
  if (!valor) return null;
  const date = new Date(valor);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Formata data curta em pt-BR (`dd/mm/aaaa`) ou declara a ausência. */
export function formatarData(valor: string | null | undefined): string {
  const date = paraData(valor);
  return date ? date.toLocaleDateString('pt-BR') : 'Não informada';
}

/**
 * Tempo de casa a partir de `hire_date`.
 *
 * @returns `null` quando não há data de admissão registrada.
 */
export function calcularTempoDeCasa(
  hireDate: string | null | undefined,
  reference: Date = hojeReferencia(),
): TempoDeCasa | null {
  const inicio = paraData(hireDate);
  if (!inicio) return null;

  const dias = Math.max(0, diasEntre(inicio, reference));
  const meses = Math.floor(dias / 30);

  const anos = Math.floor(meses / 12);
  const mesesRestantes = meses % 12;

  const partes: string[] = [];
  if (anos > 0) partes.push(`${anos} ${anos === 1 ? 'ano' : 'anos'}`);
  if (mesesRestantes > 0) {
    partes.push(`${mesesRestantes} ${mesesRestantes === 1 ? 'mês' : 'meses'}`);
  }
  if (partes.length === 0) {
    return { dias, meses, rotulo: dias === 1 ? '1 dia' : `${dias} dias` };
  }

  return { dias, meses, rotulo: partes.join(' e ') };
}

/**
 * Deriva a lista de documentos do colaborador, com situação de validade.
 *
 * Documentos sem `expiry_date` recebem `undated`: existem, mas não são
 * verificáveis por data. Não são tratados como vencidos nem como válidos.
 */
export function buildDocumentos(
  documents: MeuVinculo['documents'],
  reference: Date = hojeReferencia(),
): MeuDocumento[] {
  return documents
    .map((documento) => {
      const vencimento = paraData(documento.expiry_date);
      const diasParaVencer =
        vencimento === null ? null : diasEntre(reference, vencimento);
      return {
        ...documento,
        tipoRotulo: nomeDocumento(documento.document_type),
        situacao: classificarDocumento(documento.expiry_date, reference),
        diasParaVencer,
      };
    })
    .sort((a, b) => {
      const ordemA = a.diasParaVencer ?? Number.POSITIVE_INFINITY;
      const ordemB = b.diasParaVencer ?? Number.POSITIVE_INFINITY;
      return ordemA - ordemB;
    });
}

/** Agrupa os documentos derivados por situação de validade. */
export function agruparDocumentosPorSituacao(
  documentos: MeuDocumento[],
): Record<DocumentoSituacao, number> {
  const base: Record<DocumentoSituacao, number> = {
    valid: 0,
    expiring: 0,
    expired: 0,
    undated: 0,
  };
  for (const documento of documentos) {
    base[documento.situacao] += 1;
  }
  return base;
}

/**
 * Deriva os vínculos de cargo do colaborador.
 *
 * `cargo` é `null` quando o título não pôde ser resolvido (sem permissão de
 * leitura de `positions`). A interface declara a limitação em vez de inventar.
 */
export function buildCargos(
  positions: MeuVinculo['positions'],
  titulosCargo: Record<string, TituloCargo>,
  reference: Date = hojeReferencia(),
): MeuCargo[] {
  return positions
    .map((vinculoCargo) => {
      const titulo = titulosCargo[vinculoCargo.position_id];
      const fim = paraData(vinculoCargo.end_date);
      return {
        id: vinculoCargo.id,
        cargo: titulo?.title ?? null,
        departamento: titulo?.department ?? null,
        inicio: vinculoCargo.start_date,
        fim: vinculoCargo.end_date,
        atual: fim === null || diasEntre(fim, reference) >= 0,
      } satisfies MeuCargo;
    })
    .sort((a, b) => {
      if (a.atual !== b.atual) return a.atual ? -1 : 1;
      const inicioA = paraData(a.inicio)?.getTime() ?? 0;
      const inicioB = paraData(b.inicio)?.getTime() ?? 0;
      return inicioB - inicioA;
    });
}

/**
 * Deriva os contratos do colaborador, marcando vigência e dias para o término.
 *
 * Contrato vigente: sem data de encerramento, ou com encerramento em hoje/futuro.
 */
export function buildContratos(
  contracts: MeuVinculo['contracts'],
  reference: Date = hojeReferencia(),
): MeuContrato[] {
  return contracts
    .map((contrato) => {
      const termino = paraData(contrato.end_date);
      const diasParaTermino = termino === null ? null : diasEntre(reference, termino);
      return {
        ...contrato,
        tipoRotulo: nomeContrato(contrato.contract_type),
        vigente: diasParaTermino === null || diasParaTermino >= 0,
        diasParaTermino,
      } satisfies MeuContrato;
    })
    .sort((a, b) => {
      if (a.vigente !== b.vigente) return a.vigente ? -1 : 1;
      const inicioA = paraData(a.start_date)?.getTime() ?? 0;
      const inicioB = paraData(b.start_date)?.getTime() ?? 0;
      return inicioB - inicioA;
    });
}

/** Linha do tempo de situação funcional, do registro mais recente ao mais antigo. */
export function buildHistorico(
  statusHistory: MeuVinculo['statusHistory'],
): MeuHistoricoStatus[] {
  return statusHistory
    .map((registro) => ({
      ...registro,
      statusRotulo: nomeStatus(registro.status),
      atual: registro.end_date === null,
    } satisfies MeuHistoricoStatus))
    .sort((a, b) => {
      if (a.atual !== b.atual) return a.atual ? -1 : 1;
      const inicioA = paraData(a.start_date)?.getTime() ?? 0;
      const inicioB = paraData(b.start_date)?.getTime() ?? 0;
      return inicioB - inicioA;
    });
}

/** Contrato vigente mais recente, ou `null`. */
export function selecionarContratoAtivo(contratos: MeuContrato[]): MeuContrato | null {
  return contratos.find((contrato) => contrato.vigente) ?? null;
}

/** Cargo em curso, ou `null`. */
export function selecionarCargoAtual(cargos: MeuCargo[]): MeuCargo | null {
  return cargos.find((cargo) => cargo.atual) ?? null;
}

/**
 * Checklist de completude do cadastro funcional.
 *
 * A ordem é a jornada de admissão: vínculo → cargo → contrato → documentos.
 * Um vínculo existente já implica a primeira etapa concluída.
 */
export function buildCompletude(
  vinculo: MeuVinculo,
  cargos: MeuCargo[],
  contratos: MeuContrato[],
  documentos: MeuDocumento[],
): CompletudeCadastro {
  const etapas: CompletudeEtapa[] = [
    {
      key: 'vinculo',
      label: 'Vínculo funcional',
      concluida: true,
      detalhe: `Matrícula ${vinculo.employee_code}`,
    },
    {
      key: 'cargo',
      label: 'Cargo e lotação',
      concluida: cargos.length > 0,
      detalhe:
        cargos.length > 0
          ? `${cargos.length} ${cargos.length === 1 ? 'registro' : 'registros'}`
          : 'Nenhum cargo vinculado',
    },
    {
      key: 'contrato',
      label: 'Contrato de trabalho',
      concluida: contratos.length > 0,
      detalhe:
        contratos.length > 0
          ? `${contratos.length} ${contratos.length === 1 ? 'contrato' : 'contratos'}`
          : 'Nenhum contrato registrado',
    },
    {
      key: 'documentos',
      label: 'Documentos',
      concluida: documentos.length > 0,
      detalhe:
        documentos.length > 0
          ? `${documentos.length} ${documentos.length === 1 ? 'documento' : 'documentos'}`
          : 'Nenhum documento registrado',
    },
  ];

  const total = etapas.length;
  const concluidas = etapas.filter((etapa) => etapa.concluida).length;

  return {
    etapas,
    concluidas,
    total,
    percentual: total > 0 ? Math.round((concluidas / total) * 100) : 0,
  };
}

/**
 * Alertas acionáveis do colaborador.
 *
 * Cada alerta aponta para a rota interna da célula que resolve o item. Nada é
 * classificado como "em ordem" quando há pendência real.
 */
export function buildAlertas(
  documentos: MeuDocumento[],
  contratos: MeuContrato[],
  completude: CompletudeCadastro,
  diasAlertaContrato = 30,
): AlertaFuncionario[] {
  const alertas: AlertaFuncionario[] = [];

  const vencidos = documentos.filter((documento) => documento.situacao === 'expired');
  const aVencer = documentos.filter((documento) => documento.situacao === 'expiring');

  if (vencidos.length > 0) {
    alertas.push({
      id: 'documentos-vencidos',
      titulo: `${vencidos.length} ${vencidos.length === 1 ? 'documento vencido' : 'documentos vencidos'}`,
      descricao: 'Renove os documentos vencidos para manter o cadastro regular.',
      tom: 'danger',
      href: '/dashboard/funcionarios/documentos',
    });
  }

  if (aVencer.length > 0) {
    alertas.push({
      id: 'documentos-a-vencer',
      titulo: `${aVencer.length} ${aVencer.length === 1 ? 'documento a vencer' : 'documentos a vencer'}`,
      descricao: `Vencimento dentro de ${DIAS_ALERTA_DOCUMENTO} dias.`,
      tom: 'warning',
      href: '/dashboard/funcionarios/documentos',
    });
  }

  const contratoAVencer = contratos.find(
    (contrato) =>
      contrato.vigente &&
      contrato.diasParaTermino !== null &&
      contrato.diasParaTermino <= diasAlertaContrato,
  );
  if (contratoAVencer) {
    alertas.push({
      id: 'contrato-a-vencer',
      titulo: 'Contrato próximo do término',
      descricao: `Término em ${contratoAVencer.diasParaTermino} ${
        contratoAVencer.diasParaTermino === 1 ? 'dia' : 'dias'
      }.`,
      tom: 'warning',
      href: '/dashboard/funcionarios/contrato',
    });
  }

  if (completude.percentual < 100) {
    const pendentes = completude.etapas.filter((etapa) => !etapa.concluida);
    alertas.push({
      id: 'cadastro-incompleto',
      titulo: 'Cadastro funcional incompleto',
      descricao: pendentes.map((etapa) => etapa.label).join(', '),
      tom: 'info',
      href: '/dashboard/funcionarios/dados',
    });
  }

  return alertas;
}

/**
 * Monta todos os indicadores do painel a partir do vínculo real.
 *
 * Função pura: recebe o vínculo (e os títulos de cargo resolvidos) e devolve os
 * indicadores, sem consultar nada.
 */
export function buildFuncionariosStats(
  vinculo: MeuVinculo,
  titulosCargo: Record<string, TituloCargo>,
  reference: Date = hojeReferencia(),
): FuncionariosDashboardStats {
  const documentos = buildDocumentos(vinculo.documents, reference);
  const cargos = buildCargos(vinculo.positions, titulosCargo, reference);
  const contratos = buildContratos(vinculo.contracts, reference);
  const historico = buildHistorico(vinculo.statusHistory);
  const completude = buildCompletude(vinculo, cargos, contratos, documentos);

  return {
    vinculo,
    cargoAtual: selecionarCargoAtual(cargos),
    cargos,
    documentos,
    documentosPorSituacao: agruparDocumentosPorSituacao(documentos),
    contratos,
    contratoAtivo: selecionarContratoAtivo(contratos),
    historico,
    completude,
    alertas: buildAlertas(documentos, contratos, completude),
    tempoDeCasa: calcularTempoDeCasa(vinculo.hire_date, reference),
  };
}