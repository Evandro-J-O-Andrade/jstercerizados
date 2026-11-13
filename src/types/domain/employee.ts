import type { Database } from '@/types/database';

export type EmployeeStatus =
  Database['public']['Tables']['employees']['Row']['status'];

export interface Employee {
  id: string;
  tenant_id: string;
  employee_code: string;
  hire_date: string | null;
  termination_date: string | null;
  salary: number | null;
  status: string;
  created_at: string;
  updated_at: string;
  person?: Database['public']['Tables']['people']['Row'];
  documents?: Database['public']['Tables']['employee_documents']['Row'][];
  positions?: Database['public']['Tables']['employee_positions']['Row'][];
  contracts?: Database['public']['Tables']['employee_contracts']['Row'][];
  status_history?: Database['public']['Tables']['employee_status_history']['Row'][];
}

export interface EmployeeCreateInput {
  /** Identidade compartilhada: employees.id = people.id. */
  id: string;
  tenant_id: string;
  employee_code: string;
  hire_date: string;
  termination_date?: string | null;
  salary?: number | null;
  status?: string;
}

export interface EmployeeUpdateInput {
  employee_code?: string;
  hire_date?: string;
  termination_date?: string | null;
  salary?: number | null;
  status?: string;
}

export interface EmployeePersonOption {
  id: string;
  full_name: string;
  email: string | null;
  status: string;
  cpf?: string | null;
  phone?: string | null;
}

// --- Novos tipos para RH 3.1 ---

export interface Department {
  id: string;
  tenant_id: string;
  name: string;
  description: string | null;
  parent_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface DepartmentCreateInput {
  tenant_id: string;
  name: string;
  description?: string | null;
  parent_id?: string | null;
}

export interface DepartmentUpdateInput {
  name?: string;
  description?: string | null;
  parent_id?: string | null;
}

export interface Position {
  id: string;
  tenant_id: string;
  department_id: string | null;
  title: string;
  description: string | null;
  level: string | null;
  created_at: string;
  updated_at: string;
  department?: Department;
}

export interface PositionCreateInput {
  tenant_id: string;
  department_id?: string | null;
  title: string;
  description?: string | null;
  level?: string | null;
}

export interface PositionUpdateInput {
  department_id?: string | null;
  title?: string;
  description?: string | null;
  level?: string | null;
}

export interface EmployeePosition {
  id: string;
  employee_id: string;
  position_id: string;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  position?: Position;
}

export interface EmployeePositionCreateInput {
  employee_id: string;
  position_id: string;
  start_date: string;
  end_date?: string | null;
}

export interface EmployeeContract {
  id: string;
  employee_id: string;
  contract_type: string;
  start_date: string;
  end_date: string | null;
  salary: number | null;
  salary_currency: string;
  salary_frequency: string;
  file_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmployeeContractCreateInput {
  employee_id: string;
  contract_type: string;
  start_date: string;
  end_date?: string | null;
  salary?: number | null;
  salary_currency?: string;
  salary_frequency?: string;
  file_url?: string | null;
}

export interface EmployeeContractUpdateInput {
  contract_type?: string;
  start_date?: string;
  end_date?: string | null;
  salary?: number | null;
  salary_currency?: string;
  salary_frequency?: string;
  file_url?: string | null;
}

export interface EmployeeDocument {
  id: string;
  employee_id: string;
  document_type: string;
  document_name: string;
  document_url: string;
  issue_date: string | null;
  expiry_date: string | null;
  is_verified: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface EmployeeDocumentCreateInput {
  employee_id: string;
  document_type: string;
  /**
   * Opcional: `employee_documents` só possui `file_url`. O nome exibido é
   * derivado da URL na leitura (`documents.repository.mapRow`).
   */
  document_name?: string;
  document_url: string;
  issue_date?: string | null;
  expiry_date?: string | null;
  /** Não é coluna no banco remoto; mantido para compatibilidade de formulários. */
  is_verified?: boolean;
  notes?: string | null;
}

export interface EmployeeStatusHistory {
  id: string;
  employee_id: string;
  status: string;
  start_date: string;
  end_date: string | null;
  notes: string | null;
  changed_by: string | null;
  created_at: string;
  updated_at: string;
  changed_by_person?: Database['public']['Tables']['people']['Row'];
}

export interface EmployeeStatusHistoryCreateInput {
  employee_id: string;
  status: string;
  start_date: string;
  end_date?: string | null;
  notes?: string | null;
  changed_by?: string | null;
}

// --- Tipos para formulários e wizard ---

export interface PersonCreateInput {
  full_name: string;
  email?: string | null;
  phone?: string | null;
  cpf?: string | null;
  birth_date?: string | null;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  social_name?: string | null;
  status?: 'active' | 'inactive' | 'archived';
  metadata?: Record<string, unknown>;
}

export interface PersonUpdateInput {
  full_name?: string;
  email?: string | null;
  phone?: string | null;
  cpf?: string | null;
  birth_date?: string | null;
  gender?: 'male' | 'female' | 'other' | 'prefer_not_to_say';
  social_name?: string | null;
  status?: 'active' | 'inactive' | 'archived';
  metadata?: Record<string, unknown>;
}

export interface AdmissaoWizardData {
  // Etapa 1: Identificação da pessoa
  personMode: 'new' | 'existing';
  personId?: string; // para modo existing
  personData?: PersonCreateInput; // para modo new

  // Etapa 2: Dados funcionais
  employeeCode: string;
  hireDate: string;
  terminationDate?: string | null;
  salary?: string; // string para input, convertido para number
  status: EmployeeStatus;

  // Etapa 3: Cargo e departamento
  positionId?: string | null;
  departmentId?: string | null;

  // Etapa 4: Contrato
  contractType?: string;
  contractEndDate?: string | null;
  contractSalary?: string | null;
  contractFileUrl?: string | null;

  // Etapa 5: Documentos (array de uploads pendentes)
  documents?: Array<{
    document_type: string;
    document_name: string;
    file_url: string;
    issue_date?: string | null;
    expiry_date?: string | null;
  }>;
}

export type WizardStep =
  | 'person-selection'
  | 'functional-data'
  | 'position-department'
  | 'contract'
  | 'documents'
  | 'review';

export const WIZARD_STEPS: { key: WizardStep; label: string; description: string; icon: string }[] = [
  { key: 'person-selection', label: 'Pessoa', description: 'Nova ou existente', icon: 'UserPlus' },
  { key: 'functional-data', label: 'Dados Funcionais', description: 'Código, admissão, salário', icon: 'IdCard' },
  { key: 'position-department', label: 'Cargo/Depto', description: 'Posição e departamento', icon: 'Briefcase' },
  { key: 'contract', label: 'Contrato', description: 'Tipo e remuneração', icon: 'FileText' },
  { key: 'documents', label: 'Documentos', description: 'Anexos e comprovantes', icon: 'FileCheck' },
  { key: 'review', label: 'Revisão', description: 'Confirmação final', icon: 'ShieldCheck' },
];

export const EMPLOYEE_STATUS_OPTIONS: { value: EmployeeStatus; label: string }[] = [
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
  { value: 'on_leave', label: 'Afastado' },
  { value: 'terminated', label: 'Desligado' },
  { value: 'suspended', label: 'Suspenso' },
];

export const CONTRACT_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'clt', label: 'CLT' },
  { value: 'internship', label: 'Estágio' },
  { value: 'temporary', label: 'Temporário' },
  { value: 'freelance', label: 'Freelance/PJ' },
  { value: 'contracted', label: 'Contratado' },
  { value: 'cd', label: 'CD' },
  { value: 'statutory', label: 'Estatutário' },
];

export const DOCUMENT_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'cpf', label: 'CPF' },
  { value: 'rg', label: 'RG' },
  { value: 'ctps', label: 'CTPS' },
  { value: 'pis', label: 'PIS/PASEP' },
  { value: 'medical_exam', label: 'Exame Médico' },
  { value: 'education', label: 'Comprovante Escolaridade' },
  { value: 'address', label: 'Comprovante Residência' },
  { value: 'bank', label: 'Dados Bancários' },
  { value: 'dependent', label: 'Dependentes' },
  { value: 'other', label: 'Outro' },
];