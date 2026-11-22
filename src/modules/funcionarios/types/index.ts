/**
 * Tipos da célula Funcionários (autoatendimento do colaborador).
 *
 * As linhas de banco são tipadas a partir de `@/types/database` (schema real),
 * NÃO de `@/types/domain/employee`, porque os tipos de domínio ainda declaram
 * colunas que não existem no Postgres remoto (`document_url`, `document_name`,
 * `is_verified`, `notes` em `employee_documents`, além de `changed_by` em
 * `employee_status_history`). Usar o tipo errado aqui esconderia a divergência
 * em vez de impedi-la.
 */

import type { Database } from '@/types/database';
import type { DocumentoSituacao } from '../constants';

export type EmployeesRow = Database['public']['Tables']['employees']['Row'];
export type PeopleRow = Database['public']['Tables']['people']['Row'];
export type EmployeeDocumentRow =
  Database['public']['Tables']['employee_documents']['Row'];
export type EmployeeContractRow =
  Database['public']['Tables']['employee_contracts']['Row'];
export type EmployeeStatusHistoryRow =
  Database['public']['Tables']['employee_status_history']['Row'];
export type EmployeePositionRow =
  Database['public']['Tables']['employee_positions']['Row'];
export type PositionRow = Database['public']['Tables']['positions']['Row'];

/**
 * Estado da carga de dados da célula.
 *
 * A distinção é deliberada (decisão de projeto: nunca mascarar falha de dados):
 * - `no-tenant`  : usuário autenticado sem tenant ativo → não há o que consultar;
 * - `forbidden`  : sem a permissão de entrada na célula;
 * - `loading`    : consulta em curso;
 * - `error`      : a consulta falhou (mostra o erro real, não lista vazia);
 * - `empty`      : consulta OK, mas o usuário não tem vínculo funcional;
 * - `ready`      : vínculo encontrado e dados carregados.
 */
export type FuncionariosLoadState =
  | 'loading'
  | 'ready'
  | 'empty'
  | 'error'
  | 'no-tenant'
  | 'forbidden';

/** Vínculo funcional do próprio usuário, enriquecido com os filhos reais. */
export interface MeuVinculo {
  /** `employees.id`, que é o mesmo `people.id` (identidade compartilhada). */
  id: string;
  employee_code: string;
  hire_date: string | null;
  termination_date: string | null;
  status: string;
  person: PeopleRow | null;
  documents: EmployeeDocumentRow[];
  positions: EmployeePositionRow[];
  contracts: EmployeeContractRow[];
  statusHistory: EmployeeStatusHistoryRow[];
}

/** Cargo/lotação derivado de `employee_positions` + `positions`. */
export interface MeuCargo {
  id: string;
  cargo: string;
  departamento: string | null;
  inicio: string | null;
  fim: string | null;
  /** `true` quando `end_date` é nulo: vínculo de cargo ainda aberto. */
  atual: boolean;
}

/** Documento do próprio colaborador, com situação de validade derivada. */
export interface MeuDocumento extends EmployeeDocumentRow {
  tipoRotulo: string;
  situacao: DocumentoSituacao;
  /**
   * Dias restantes até o vencimento. Negativo = já vencido.
   * `null` quando não há data de validade.
   */
  diasParaVencer: number | null;
}

/** Contrato do próprio colaborador, com vigência derivada. */
export interface MeuContrato extends EmployeeContractRow {
  tipoRotulo: string;
  vigente: boolean;
  /**
   * Dias restantes até o término. `null` quando o contrato é sem data de
   * encerramento.
   */
  diasParaTermino: number | null;
}

/** Entrada da linha do tempo de situação funcional. */
export interface MeuHistoricoStatus extends EmployeeStatusHistoryRow {
  statusRotulo: string;
  /** `true` para o registro em curso (`end_date` nulo). */
  atual: boolean;
}

export type AlertaFuncionarioTom = 'danger' | 'warning' | 'info';

/** Alerta acionável exibido no painel do colaborador. */
export interface AlertaFuncionario {
  id: string;
  titulo: string;
  descricao: string;
  tom: AlertaFuncionarioTom;
  /** Rota interna da célula que resolve o alerta. */
  href: string;
}

/** Etapa do checklist de completude do cadastro funcional. */
export interface CompletudeEtapa {
  key: 'vinculo' | 'cargo' | 'contrato' | 'documentos';
  label: string;
  concluida: boolean;
  /** Evidência curta do que foi encontrado (ou do que falta). */
  detalhe: string;
}

export interface CompletudeCadastro {
  etapas: CompletudeEtapa[];
  concluidas: number;
  total: number;
  /** Percentual inteiro (0-100). `0` quando não há etapas. */
  percentual: number;
}

/** Tempo de casa calculado a partir de `hire_date`. */
export interface TempoDeCasa {
  dias: number;
  meses: number;
  /** Rótulo curto, ex.: "2 anos e 3 meses". */
  rotulo: string;
}

/** Indicadores analíticos do painel do colaborador. */
export interface FuncionariosDashboardStats {
  vinculo: MeuVinculo;
  cargoAtual: MeuCargo | null;
  cargos: MeuCargo[];
  documentos: MeuDocumento[];
  documentosPorSituacao: Record<DocumentoSituacao, number>;
  /** Contratos derivados, do vigente mais recente ao mais antigo. */
  contratos: MeuContrato[];
  contratoAtivo: MeuContrato | null;
  historico: MeuHistoricoStatus[];
  completude: CompletudeCadastro;
  alertas: AlertaFuncionario[];
  tempoDeCasa: TempoDeCasa | null;
}