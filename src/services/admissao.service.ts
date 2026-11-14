import { peopleRepository } from '@/repositories/people.repository';
import { employeesRepository } from '@/repositories/employees.repository';
import { positionsRepository } from '@/repositories/positions.repository';
import { departmentsRepository } from '@/repositories/departments.repository';
import { contractsRepository } from '@/repositories/contracts.repository';
import { documentsRepository } from '@/repositories/documents.repository';
import { statusHistoryRepository } from '@/repositories/status-history.repository';
import type {
  EmployeeCreateInput,
  AdmissaoWizardData,
} from '@/types/domain/employee';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface AdmissaoResult {
  success: boolean;
  employeeId?: string;
  personId?: string;
  error?: string;
  details?: string;
}

export interface AdmissaoService {
  executeAdmissao(
    tenantId: string,
    wizardData: AdmissaoWizardData,
    actorId: string,
  ): Promise<AdmissaoResult>;
}

export class AdmissaoServiceImpl implements AdmissaoService {
  private supabase: SupabaseClient<Database> | null = null;

  setClient(client: SupabaseClient<Database>) {
    this.supabase = client;
    peopleRepository.setClient(client);
    employeesRepository.setClient(client);
    positionsRepository.setClient(client);
    departmentsRepository.setClient(client);
    contractsRepository.setClient(client);
    documentsRepository.setClient(client);
    statusHistoryRepository.setClient(client);
  }

  async executeAdmissao(
    tenantId: string,
    wizardData: AdmissaoWizardData,
    actorId: string,
  ): Promise<AdmissaoResult> {
    if (!this.supabase) {
      return { success: false, error: 'Cliente Supabase não configurado' };
    }

    let personId = wizardData.personId;
    let isNewPerson = false;

    try {
      // --- ETAPA 0: validações que evitam criar registros órfãos ---
      // A checagem de matrícula roda ANTES de criar a pessoa. Antes ela vinha
      // depois, o que deixava um `people` recém-criado sem vínculo quando o
      // código já existia.
      const duplicateCode = await employeesRepository.checkDuplicateEmployeeCode(
        tenantId,
        wizardData.employeeCode,
      );
      if (duplicateCode) {
        return {
          success: false,
          error: 'Código de funcionário já existe',
          details:
            'A matrícula (employee_code) é única em todo o banco, não apenas no tenant. Use outro código.',
        };
      }

      // --- ETAPA 1: Pessoa (Nova ou Existente) ---
      if (wizardData.personMode === 'new' && wizardData.personData) {
        // E-mail é OPCIONAL para o cadastro funcional (decisão do proprietário:
        // uma pessoa pode trabalhar sem conta de acesso). Só é exigido quando o
        // RH for habilitar o portal, e nunca preenchemos e-mail fictício.
        // Verificar duplicidade CPF
        if (wizardData.personData.cpf) {
          const duplicateCpf = await peopleRepository.checkDuplicateCpf(
            wizardData.personData.cpf,
          );
          if (duplicateCpf) {
            return {
              success: false,
              error: 'CPF já cadastrado para outra pessoa',
              details: 'Verifique se a pessoa já existe e use o modo "Vincular existente"',
            };
          }
        }

        // Verificar duplicidade Email
        if (wizardData.personData.email) {
          const duplicateEmail = await peopleRepository.checkDuplicateEmail(
            wizardData.personData.email,
          );
          if (duplicateEmail) {
            return {
              success: false,
              error: 'E-mail já cadastrado para outra pessoa',
              details: 'Verifique se a pessoa já existe e use o modo "Vincular existente"',
            };
          }
        }

        const person = await peopleRepository.create({
          ...wizardData.personData,
          status: wizardData.personData.status ?? 'active',
        });

        if (!person) {
          return { success: false, error: 'Falha ao criar pessoa' };
        }

        personId = person.id;
        isNewPerson = true;
      }

      if (!personId) {
        return { success: false, error: 'Pessoa não identificada' };
      }

      // Verificar se a pessoa já tem vínculo empregatício neste tenant
      const existingEmployee = await employeesRepository.findById(personId, tenantId);
      if (existingEmployee) {
        return {
          success: false,
          error: 'Esta pessoa já possui vínculo empregatício neste tenant',
          details: `Código do funcionário: ${existingEmployee.employee_code}`,
        };
      }

      // --- ETAPA 2: Dados Funcionais ---
      const employeeInput: EmployeeCreateInput = {
        id: personId,
        tenant_id: tenantId,
        employee_code: wizardData.employeeCode,
        hire_date: wizardData.hireDate,
        termination_date: wizardData.terminationDate ?? null,
        salary: wizardData.salary ? parseFloat(wizardData.salary) : null,
        status: wizardData.status,
      };

      const employee = await employeesRepository.create(employeeInput);
      if (!employee) {
        // Rollback: se a pessoa foi criada nova, remover
        if (isNewPerson) {
          await peopleRepository.update(personId, { status: 'archived' });
        }
        return { success: false, error: 'Falha ao criar vínculo empregatício' };
      }

      // --- ETAPA 3: Histórico de Status Inicial ---
      // `employee_status_history` não possui coluna `changed_by` no banco remoto
      // (nem a FK correspondente). A autoria fica registrada em `notes` até que
      // a coluna exista por migration autorizada.
      await statusHistoryRepository.create({
        employee_id: personId,
        status: wizardData.status,
        start_date: wizardData.hireDate,
        end_date: null,
        notes: `Admissão inicial (actor: ${actorId})`,
      });

      // --- ETAPA 4: Cargo e Departamento (se informado) ---
      if (wizardData.positionId) {
        const position = await positionsRepository.findById(wizardData.positionId);
        if (!position) {
          return { success: false, error: 'Cargo não encontrado' };
        }

        if (position.tenant_id !== tenantId) {
          return { success: false, error: 'Cargo não pertence a este tenant' };
        }

        await employeesRepository.createEmployeePosition({
          employee_id: personId,
          position_id: wizardData.positionId,
          start_date: wizardData.hireDate,
        });
      }

      // --- ETAPA 5: Contrato (se informado) ---
      // `salary_currency` e `salary_frequency` não existem em
      // `employee_contracts`; a moeda é BRL por padrão do produto.
      if (wizardData.contractType) {
        await contractsRepository.create({
          employee_id: personId,
          contract_type: wizardData.contractType,
          start_date: wizardData.hireDate,
          end_date: wizardData.contractEndDate ?? null,
          salary: wizardData.contractSalary ? parseFloat(wizardData.contractSalary) : null,
          file_url: wizardData.contractFileUrl ?? null,
        });
      }

      // --- ETAPA 6: Documentos (se informados) ---
      // `employee_documents` só tem file_url/issue_date/expiry_date; o nome do
      // arquivo é derivado da URL na leitura.
      if (wizardData.documents && wizardData.documents.length > 0) {
        for (const doc of wizardData.documents) {
          // `file_url` é a URL real do arquivo; `document_name` não é coluna e
          // é derivada na leitura. O `?.` evita quebrar quando o anexo veio sem
          // arquivo (fluxo antigo do formulário).
          await documentsRepository.create({
            employee_id: personId,
            document_type: doc.document_type,
            document_url: doc.file_url ?? '',
            issue_date: doc.issue_date ?? null,
            expiry_date: doc.expiry_date ?? null,
          });
        }
      }

      return {
        success: true,
        employeeId: personId,
        personId,
      };
    } catch (error) {
      // Rollback completo em caso de erro
      if (isNewPerson && personId) {
        try {
          await peopleRepository.update(personId, { status: 'archived' });
        } catch {
          // Ignore rollback error
        }
      }

      const errorMessage = error instanceof Error ? error.message : String(error);
      // Em desenvolvimento o stack fica no console (não na resposta da UI),
      // porque a mensagem crua do PostgREST sozinha não aponta a tabela/coluna.
      if (import.meta.env.DEV && error instanceof Error) {
        console.error('[admissao] falha na admissão', error);
      }
      return {
        success: false,
        error: 'Erro interno na admissão',
        details: errorMessage,
      };
    }
  }
}

export const admissaoService = new AdmissaoServiceImpl();