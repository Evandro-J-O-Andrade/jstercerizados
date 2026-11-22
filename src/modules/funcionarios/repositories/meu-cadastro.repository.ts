/**
 * Repositório do autoatendimento do colaborador.
 *
 * FRONTEIRA IMPORTANTE: este repositório é o único ponto de acesso a dados da
 * célula Funcionários, e ele só sabe ler "o meu cadastro". Ele NÃO expõe
 * `findAll`, `findPage`, `create`, `update` nem `remove`: expor qualquer um
 * desses métodos aqui permitiria que uma tela do autoatendimento listasse ou
 * alterasse a base funcional do tenant, que é responsabilidade do RH.
 *
 * A leitura é sempre `employees.id = person.id` (identidade compartilhada entre
 * `people` e `employees`). O `id` recebido é obrigatoriamente o `person.id` do
 * usuário autenticado, vindo de `useAuth()`, e o `tenant_id` é o tenant ativo.
 * Assim, mesmo antes de a RLS de auto-leitura estar convergida, a consulta nunca
 * alcança a linha de outra pessoa.
 */

import {
  employeesRepository,
  type EmployeesRepository,
} from '@/repositories/employees.repository';
import {
  positionsRepository,
  type PositionsRepository,
} from '@/repositories/positions.repository';
import type { MeuVinculo } from '../types';

/** Título e lotação resolvidos a partir de `employee_positions.position_id`. */
export interface TituloCargo {
  title: string;
  department: string | null;
}

export interface MeuCadastroResult {
  /** Vínculo funcional do usuário, ou `null` quando não há vínculo. */
  vinculo: MeuVinculo | null;
  /**
   * Títulos de cargo indexados por `position_id`. Vazio quando a leitura de
   * `positions` foi negada — nesse caso a interface declara "Cargo não
   * disponível" em vez de inventar o título.
   */
  titulosCargo: Record<string, TituloCargo>;
}

export class MeuCadastroRepository {
  private readonly employees: Pick<EmployeesRepository, 'findById'>;
  private readonly positions: Pick<PositionsRepository, 'findAll'>;

  constructor(
    employees: Pick<EmployeesRepository, 'findById'> = employeesRepository,
    positions: Pick<PositionsRepository, 'findAll'> = positionsRepository,
  ) {
    this.employees = employees;
    this.positions = positions;
  }

  /**
   * Carrega o vínculo funcional do próprio usuário.
   *
   * @param tenantId Tenant ativo (`useAuth().currentTenantId`).
   * @param personId `people.id` do usuário autenticado (`useAuth().person.id`).
   * @throws Propaga o erro real do Supabase — a camada de contexto decide entre
   *   estado de erro e estado vazio. Nunca devolve lista vazia mascarando falha.
   */
  async findMeuCadastro(
    tenantId: string,
    personId: string,
  ): Promise<MeuCadastroResult> {
    const employee = await this.employees.findById(personId, tenantId);

    if (!employee) {
      return { vinculo: null, titulosCargo: {} };
    }

    const vinculo: MeuVinculo = {
      id: employee.id,
      employee_code: employee.employee_code,
      hire_date: employee.hire_date,
      termination_date: employee.termination_date,
      status: employee.status,
      person: employee.person ?? null,
      documents: employee.documents ?? [],
      positions: employee.positions ?? [],
      contracts: employee.contracts ?? [],
      statusHistory: employee.status_history ?? [],
    };

    return { vinculo, titulosCargo: await this.resolverTitulosCargos(tenantId, vinculo) };
  }

  /**
   * Resolve os títulos de cargo referenciados por `employee_positions`.
   *
   * A relação `employee_positions -> positions` não vem aninhada no `select` do
   * repositório compartilhado (usado pelo RH, que não deve ser alterado por esta
   * célula), então o título é resolvido aqui.
   *
   * Falha de leitura de `positions` (permissão ou RLS) devolve mapa vazio de
   * forma explícita: o painel informa "Cargo não disponível".
   */
  private async resolverTitulosCargos(
    tenantId: string,
    vinculo: MeuVinculo,
  ): Promise<Record<string, TituloCargo>> {
    if (vinculo.positions.length === 0) return {};

    try {
      const positions = await this.positions.findAll(tenantId);
      const porId = new Map(positions.map((position) => [position.id, position]));

      const titulos: Record<string, TituloCargo> = {};
      for (const vinculoCargo of vinculo.positions) {
        const position = porId.get(vinculoCargo.position_id);
        if (!position) continue;
        titulos[vinculoCargo.position_id] = {
          title: position.title,
          department: position.department?.name ?? position.department_id ?? null,
        };
      }
      return titulos;
    } catch {
      return {};
    }
  }
}

export const meuCadastroRepository = new MeuCadastroRepository();