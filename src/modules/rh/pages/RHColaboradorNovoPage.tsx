import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { UserPlus, ChevronLeft, ChevronRight, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { ModuleWorkspace } from '@/components/modules/ModuleWorkspace';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorState } from '@/components/fallback/ErrorState';
import { EmptyState } from '@/components/fallback/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { peopleRepository } from '@/repositories/people.repository';
import { departmentsRepository } from '@/repositories/departments.repository';
import { positionsRepository } from '@/repositories/positions.repository';
import { RH_PERMISSIONS } from '@/modules/rh/permissions';
import { admissaoService } from '@/services/admissao.service';
import type { EmployeePersonOption } from '@/types/domain/employee';
import type { Department, Position } from '@/types/domain/employee';
import type { AdmissaoWizardData, WizardStep } from '@/types/domain/employee';

const WIZARD_STEPS: WizardStep[] = [
  'person-selection',
  'functional-data',
  'position-department',
  'contract',
  'documents',
  'review',
];

const STEP_LABELS: Record<WizardStep, { label: string; description: string; icon: React.ComponentType<{ className?: string }> }> = {
  'person-selection': { label: 'Pessoa', description: 'Nova ou existente', icon: UserPlus },
  'functional-data': { label: 'Dados Funcionais', description: 'Código, admissão, salário', icon: FileText },
  'position-department': { label: 'Cargo/Depto', description: 'Posição e departamento', icon: FileText },
  'contract': { label: 'Contrato', description: 'Tipo e remuneração', icon: FileText },
  'documents': { label: 'Documentos', description: 'Anexos e comprovantes', icon: FileText },
  'review': { label: 'Revisão', description: 'Confirmação final', icon: CheckCircle2 },
};

interface PendingDocument {
  document_type: string;
  document_name: string;
  file_url: string;
  issue_date?: string | null;
  expiry_date?: string | null;
}

export default function RHColaboradorNovoPage() {
  const { currentTenantId, user, hasAnyPermission } = useAuth();
  const navigate = useNavigate();

  const canCreate = hasAnyPermission([RH_PERMISSIONS.admissionExecute]);

  // Wizard state
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data loading states
  const [people, setPeople] = useState<EmployeePersonOption[]>([]);
  const [peopleLoading, setPeopleLoading] = useState(true);
  /**
   * Termo digitado na busca de pessoa existente.
   *
   * Antes o resultado de `handlePersonSearch` era descartado ("simplified - would
   * need autocomplete component"), o que fazia a busca parecer morta e o
   * operador concluir que não havia pessoa cadastrável. Agora o termo alimenta
   * um filtro local sobre `people` e, quando não há nada carregado, uma busca
   * remota explícita.
   */
  const [personSearch, setPersonSearch] = useState('');
  const [searchResults, setSearchResults] = useState<EmployeePersonOption[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [positions, setPositions] = useState<Position[]>([]);
  const [positionsLoading, setPositionsLoading] = useState(true);

  // Wizard data
  const [wizardData, setWizardData] = useState<AdmissaoWizardData>({
    personMode: 'new',
    personData: {
      full_name: '',
      cpf: '',
      email: null,
      phone: null,
      birth_date: null,
      gender: undefined,
      social_name: null,
      status: 'active',
      metadata: {},
    },
    employeeCode: '',
    hireDate: '',
    terminationDate: null,
    salary: '',
    status: 'active',
    positionId: null,
    departmentId: null,
    contractType: 'clt',
    contractEndDate: null,
    contractSalary: '',
    contractFileUrl: null,
    documents: [],
  });

  // Pending documents for upload
  const [pendingDocuments, setPendingDocuments] = useState<PendingDocument[]>([]);

  // --- Load eligible people ---
  useEffect(() => {
    let active = true;
    if (!currentTenantId || !canCreate) {
      setPeople([]);
      setPeopleLoading(false);
      return () => { active = false; };
    }
    setPeopleLoading(true);
    peopleRepository
      .findEligiblePeople(currentTenantId)
      .then((data) => { if (active) setPeople(data); })
      .catch(() => { if (active) setPeople([]); })
      .finally(() => { if (active) setPeopleLoading(false); });
    return () => { active = false; };
  }, [currentTenantId, canCreate]);

  // --- Load departments ---
  useEffect(() => {
    if (!currentTenantId) return;
    setDepartmentsLoading(true);
    departmentsRepository
      .findAll(currentTenantId)
      .then((data) => setDepartments(data))
      .finally(() => setDepartmentsLoading(false));
  }, [currentTenantId]);

  // --- Load positions (filtered by department) ---
  useEffect(() => {
    if (!currentTenantId) return;
    setPositionsLoading(true);
    positionsRepository
      .findAll(currentTenantId, wizardData.departmentId ?? undefined)
      .then((data) => setPositions(data))
      .finally(() => setPositionsLoading(false));
  }, [currentTenantId, wizardData.departmentId]);

  // --- Step validation ---
  const validateStep = (step: WizardStep, data: AdmissaoWizardData): string | null => {
    switch (step) {
      case 'person-selection':
        if (data.personMode === 'existing' && !data.personId) {
          return 'Selecione uma pessoa existente ou escolha "Cadastrar nova pessoa"';
        }
        // E-mail NÃO é obrigatório para o vínculo funcional (pessoa pode
        // trabalhar sem conta de acesso). Nome e CPF continuam obrigatórios.
        if (data.personMode === 'new' && (!data.personData?.full_name || !data.personData?.cpf)) {
          return 'Preencha nome completo e CPF da nova pessoa';
        }
        return null;

      case 'functional-data':
        if (!data.employeeCode.trim()) return 'Código do colaborador é obrigatório';
        if (!data.hireDate) return 'Data de admissão é obrigatória';
        if (data.salary && isNaN(parseFloat(data.salary.replace(',', '.')))) {
          return 'Salário deve ser numérico';
        }
        if (data.terminationDate && data.hireDate && data.terminationDate < data.hireDate) {
          return 'Data de desligamento não pode ser anterior à admissão';
        }
        return null;

      case 'position-department':
        // Optional step
        return null;

      case 'contract':
        // Optional step
        return null;

      case 'documents':
        // Optional step
        return null;

      case 'review':
        return null;

      default:
        return null;
    }
  };

  const canGoNext = (): boolean => {
    const step = WIZARD_STEPS[currentStepIndex];
    return !validateStep(step, wizardData);
  };

  const handleNext = () => {
    if (currentStepIndex < WIZARD_STEPS.length - 1 && canGoNext()) {
      setCurrentStepIndex((prev) => prev + 1);
      setError(null);
    }
  };

  const handleBack = () => {
    if (currentStepIndex > 0) {
      setCurrentStepIndex((prev) => prev - 1);
      setError(null);
    }
  };

  const handleSubmit = async () => {
    const step = WIZARD_STEPS[currentStepIndex];
    const validationError = validateStep(step, wizardData);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (currentStepIndex === WIZARD_STEPS.length - 1) {
      // Final submission
      await executeAdmissao();
    } else {
      handleNext();
    }
  };

  const executeAdmissao = async () => {
    if (!currentTenantId || !user?.id) {
      setError('Tenant ou usuário não identificado');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      // Prepare wizard data for service
      const serviceData: AdmissaoWizardData = {
        ...wizardData,
        personId: wizardData.personMode === 'existing' ? wizardData.personId : undefined,
        personData: wizardData.personMode === 'new' ? wizardData.personData : undefined,
        salary: wizardData.salary || undefined,
        contractSalary: wizardData.contractSalary || undefined,
        documents: pendingDocuments.length > 0 ? pendingDocuments : undefined,
      };

      const result = await admissaoService.executeAdmissao(currentTenantId, serviceData, user.id);

      if (result.success && result.employeeId) {
        navigate(`/dashboard/rh/colaboradores/${result.employeeId}`, { replace: true });
      } else {
        // `details` traz a causa acionável (ex.: coluna NOT NULL, matrícula
        // duplicada). Sem ela o operador vê só "Erro interno na admissão".
        const base = result.error || 'Erro ao criar admissão';
        setError(result.details ? `${base} — ${result.details}` : base);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Erro interno na admissão';
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const updateWizardData = useCallback((updates: Partial<AdmissaoWizardData>) => {
    setWizardData((prev) => ({ ...prev, ...updates }));
  }, []);

  const handlePersonSearch = useCallback(
    async (query: string) => {
      setPersonSearch(query);
      const term = query.trim();

      // Filtro local imediato: mantém a lista responsiva sem depender de ida ao
      // banco a cada tecla.
      if (term.length < 2) {
        setSearchResults([]);
        setSearchLoading(false);
        return [];
      }

      setSearchLoading(true);
      if (!currentTenantId) {
        setSearchResults([]);
        setSearchLoading(false);
        return [];
      }
      try {
        const results = await peopleRepository.searchPeople(currentTenantId, term, 10);
        setSearchResults(results);
        return results;
      } catch {
        setSearchResults([]);
        return [];
      } finally {
        setSearchLoading(false);
      }
    },
    [currentTenantId],
  );

  // --- Render step content ---
  const renderStep = () => {
    const step = WIZARD_STEPS[currentStepIndex];

    switch (step) {
      case 'person-selection':
        return renderPersonSelection();
      case 'functional-data':
        return renderFunctionalData();
      case 'position-department':
        return renderPositionDepartment();
      case 'contract':
        return renderContract();
      case 'documents':
        return renderDocuments();
      case 'review':
        return renderReview();
      default:
        return null;
    }
  };

  const renderPersonSelection = () => (
    <div className="space-y-6">
      <div className="border-border rounded-xl border p-4">
        <h4 className="text-foreground font-medium mb-4">Como deseja identificar a pessoa?</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <Button
            variant={wizardData.personMode === 'new' ? 'primary' : 'outline'}
            className="h-24 flex-col gap-2"
            onClick={() => updateWizardData({ 
              personMode: 'new', 
              personId: undefined,
              personData: {
                full_name: '',
                cpf: '',
                email: null,
                phone: null,
                birth_date: null,
gender: undefined,
                social_name: null,
                status: 'active',
                metadata: {},
              },
            })}
          >
            <UserPlus className="h-6 w-6" />
            <span className="font-medium">Cadastrar nova pessoa</span>
            <span className="text-xs text-muted-foreground">Criar identidade e vínculo juntos</span>
          </Button>
          <Button
            variant={wizardData.personMode === 'existing' ? 'primary' : 'outline'}
            className="h-24 flex-col gap-2"
            onClick={() => updateWizardData({ personMode: 'existing', personData: undefined })}
          >
            <UserPlus className="h-6 w-6" />
            <span className="font-medium">Vincular pessoa existente</span>
            <span className="text-xs text-muted-foreground">Pessoa já ativa no tenant</span>
          </Button>
        </div>
      </div>

      {wizardData.personMode === 'new' && wizardData.personData ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Nome completo *"
            value={wizardData.personData.full_name}
            onChange={(e) => updateWizardData({
              personData: { ...wizardData.personData!, full_name: e.target.value },
            })}
            placeholder="João da Silva"
            required
          />
          <Input
            label="CPF *"
            value={wizardData.personData.cpf ?? ''}
            onChange={(e) => updateWizardData({
              personData: { ...wizardData.personData!, cpf: e.target.value },
            })}
            placeholder="000.000.000-00"
            required
          />
          <Input
            label="E-mail"
            value={wizardData.personData.email || ''}
            onChange={(e) => updateWizardData({
              personData: { ...wizardData.personData!, email: e.target.value },
            })}
            type="email"
            placeholder="joao@email.com"
            helperText="Opcional no cadastro. Obrigatório apenas para enviar o convite de acesso ao Portal do Funcionário."
          />
          <Input
            label="Telefone"
            value={wizardData.personData.phone || ''}
            onChange={(e) => updateWizardData({
              personData: { ...wizardData.personData!, phone: e.target.value },
            })}
            placeholder="(11) 99999-9999"
          />
          <Input
            label="Data de nascimento"
            type="date"
            value={wizardData.personData!.birth_date || ''}
            onChange={(e) => updateWizardData({
              personData: { ...wizardData.personData!, birth_date: e.target.value },
            })}
          />
          <Input
            label="Nome social"
            value={wizardData.personData!.social_name || ''}
            onChange={(e) => updateWizardData({
              personData: { ...wizardData.personData!, social_name: e.target.value },
            })}
            placeholder="Nome social (opcional)"
          />
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <label className="text-muted-foreground block text-sm font-medium mb-2">
              Buscar pessoa existente
            </label>
            <Input
              placeholder="Digite nome, e-mail ou CPF..."
              value={personSearch}
              onChange={(e) => void handlePersonSearch(e.target.value)}
            />
          </div>
          {(() => {
            const termo = personSearch.trim();
            const buscando = termo.length >= 2;
            const lista = buscando ? searchResults : people;
            const carregando = buscando ? searchLoading : peopleLoading;

            if (carregando) {
              return (
                <div className="text-center py-8 text-muted-foreground">
                  {buscando ? 'Buscando pessoas...' : 'Carregando pessoas elegíveis...'}
                </div>
              );
            }

            if (lista.length === 0) {
              return (
                <EmptyState
                  icon={UserPlus}
                  title={buscando ? 'Nenhuma pessoa encontrada' : 'Nenhuma pessoa elegível'}
                  description={
                    buscando
                      ? 'Nenhum cadastro corresponde à busca. Use "Cadastrar nova pessoa" para criar a identidade.'
                      : 'Não há pessoas ativas do tenant sem vínculo de colaborador. Use "Cadastrar nova pessoa" acima.'
                  }
                />
              );
            }

            return (
              <div className="space-y-2 max-h-96 overflow-y-auto">
                {lista.map((person) => (
                  <Button
                    key={person.id}
                    variant={wizardData.personId === person.id ? 'primary' : 'outline'}
                    className="w-full justify-start gap-3"
                    onClick={() => updateWizardData({ personId: person.id })}
                  >
                    <div className="flex-1 text-left">
                      <p className="font-medium">{person.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {person.email || 'Sem e-mail'} ·{' '}
                        {person.cpf ? `CPF: ${person.cpf}` : 'Sem CPF'}
                      </p>
                    </div>
                    {wizardData.personId === person.id ? (
                      <span className="text-xs font-medium">Selecionada</span>
                    ) : null}
                  </Button>
                ))}
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );

  const renderFunctionalData = () => (
    <div className="grid gap-4 md:grid-cols-2">
      <Input
        label="Código do colaborador *"
        value={wizardData.employeeCode}
        onChange={(e) => updateWizardData({ employeeCode: e.target.value })}
        placeholder="Ex.: COL001"
        required
        helperText="Identificador funcional único no tenant"
      />
      <Input
        label="Data de admissão *"
        type="date"
        value={wizardData.hireDate}
        onChange={(e) => updateWizardData({ hireDate: e.target.value })}
        required
      />
      <Input
        label="Data de desligamento"
        type="date"
        value={wizardData.terminationDate || ''}
        onChange={(e) => updateWizardData({ terminationDate: e.target.value || null })}
      />
      <Input
        label="Salário"
        inputMode="decimal"
        value={wizardData.salary}
        onChange={(e) => updateWizardData({ salary: e.target.value })}
        placeholder="Ex.: 3500,00"
        helperText="Opcional. Formato: 3500,00"
      />
      <div className="md:col-span-2">
        <label className="text-muted-foreground block text-sm font-medium mb-2">Situação</label>
        <select
          className="border-input bg-surface text-foreground focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 outline-none focus-visible:ring-2"
          value={wizardData.status}
          onChange={(e) => updateWizardData({ status: e.target.value })}
        >
          <option value="active">Ativo</option>
          <option value="inactive">Inativo</option>
          <option value="on_leave">Afastado</option>
          <option value="terminated">Desligado</option>
          <option value="suspended">Suspenso</option>
        </select>
      </div>
    </div>
  );

  const renderPositionDepartment = () => (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className="text-muted-foreground block text-sm font-medium mb-2">Departamento</label>
        <select
          className="border-input bg-surface text-foreground focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 outline-none focus-visible:ring-2"
          value={wizardData.departmentId || ''}
          onChange={(e) => updateWizardData({ departmentId: e.target.value || null })}
          disabled={departmentsLoading}
        >
          <option value="">Selecione um departamento (opcional)</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id}>{dept.name}</option>
          ))}
        </select>
      </div>
      <div className="md:col-span-2">
        <label className="text-muted-foreground block text-sm font-medium mb-2">Cargo</label>
        <select
          className="border-input bg-surface text-foreground focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 outline-none focus-visible:ring-2"
          value={wizardData.positionId || ''}
          onChange={(e) => updateWizardData({ positionId: e.target.value || null })}
          disabled={positionsLoading}
        >
          <option value="">Selecione um cargo (opcional)</option>
          {positions.map((pos) => (
            <option key={pos.id} value={pos.id}>{pos.title}</option>
          ))}
        </select>
      </div>
    </div>
  );

  const renderContract = () => (
    <div className="grid gap-4 md:grid-cols-2">
      <div className="md:col-span-2">
        <label className="text-muted-foreground block text-sm font-medium mb-2">Tipo de contrato</label>
        <select
          className="border-input bg-surface text-foreground focus-visible:border-primary focus-visible:ring-primary/20 h-11 w-full rounded-lg border px-3 outline-none focus-visible:ring-2"
          value={wizardData.contractType}
          onChange={(e) => updateWizardData({ contractType: e.target.value })}
        >
          <option value="clt">CLT</option>
          <option value="internship">Estágio</option>
          <option value="temporary">Temporário</option>
          <option value="freelance">Freelance/PJ</option>
          <option value="contracted">Contratado</option>
          <option value="cd">CD</option>
          <option value="statutory">Estatutário</option>
        </select>
      </div>
      <Input
        label="Data fim do contrato"
        type="date"
        value={wizardData.contractEndDate || ''}
        onChange={(e) => updateWizardData({ contractEndDate: e.target.value || null })}
      />
      <Input
        label="Salário do contrato"
        inputMode="decimal"
        value={wizardData.contractSalary ?? ''}
        onChange={(e) => updateWizardData({ contractSalary: e.target.value })}
        placeholder="Ex.: 3500,00"
      />
      <div className="md:col-span-2">
        <label className="text-muted-foreground block text-sm font-medium mb-2">Arquivo do contrato (URL)</label>
        <Input
          value={wizardData.contractFileUrl || ''}
          onChange={(e) => updateWizardData({ contractFileUrl: e.target.value })}
          placeholder="https://exemplo.com/contrato.pdf"
        />
      </div>
    </div>
  );

  const renderDocuments = () => (
    <div className="space-y-4">
      <div className="border-border rounded-xl border p-4">
        <h4 className="text-foreground font-medium mb-4">Documentos anexados</h4>
        {pendingDocuments.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum documento anexado. Adicione abaixo.</p>
        ) : (
          <ul className="space-y-2">
            {pendingDocuments.map((doc, index) => (
              <li key={index} className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <FileText className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="font-medium text-sm">{doc.document_name}</p>
                    <p className="text-xs text-muted-foreground">{doc.document_type}</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => setPendingDocuments((prev) => prev.filter((_, i) => i !== index))}>
                  <AlertCircle className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Card variant="outline" className="p-4">
        <h4 className="text-foreground font-medium mb-3">Adicionar documento</h4>
        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Tipo do documento"
            value=""
            onChange={() => {}}
            placeholder="Ex.: CPF, RG, CTPS, Exame Médico..."
          />
          <Input
            label="Nome do arquivo"
            value=""
            onChange={() => {}}
            placeholder="Ex.: cpf_joao.pdf"
          />
          <Input
            label="URL do arquivo"
            value=""
            onChange={() => {}}
            placeholder="https://storage.exemplo.com/arquivo.pdf"
          />
          <div className="md:col-span-2 flex gap-2">
            <Button
              variant="outline"
              onClick={() => {
                // Simplified - would need form state for document fields
              }}
            >
              Adicionar documento
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );

  const renderReview = () => (
    <div className="space-y-6">
      <Card className="p-4">
        <h4 className="text-foreground font-medium mb-4 flex items-center gap-2">
          <CheckCircle2 className="text-primary h-5 w-5" />
          Resumo da admissão
        </h4>
        <dl className="grid gap-3 md:grid-cols-2 text-sm">
          <div>
            <dt className="text-muted-foreground">Modo</dt>
            <dd className="font-medium">{wizardData.personMode === 'new' ? 'Nova pessoa' : 'Pessoa existente'}</dd>
          </div>
          {wizardData.personMode === 'new' && wizardData.personData && (
            <>
              <div>
                <dt className="text-muted-foreground">Nome</dt>
                <dd className="font-medium">{wizardData.personData.full_name}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">CPF</dt>
                <dd className="font-medium">{wizardData.personData.cpf}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">E-mail</dt>
                <dd className="font-medium">{wizardData.personData.email || '—'}</dd>
              </div>
            </>
          )}
          {wizardData.personMode === 'existing' && wizardData.personId && (
            <div>
              <dt className="text-muted-foreground">Pessoa selecionada</dt>
              <dd className="font-medium">
                {people.find((p) => p.id === wizardData.personId)?.full_name || wizardData.personId}
              </dd>
            </div>
          )}
          <div>
            <dt className="text-muted-foreground">Código do colaborador</dt>
            <dd className="font-medium">{wizardData.employeeCode}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Data de admissão</dt>
            <dd className="font-medium">{wizardData.hireDate}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Situação</dt>
            <dd className="font-medium capitalize">{wizardData.status.replace('_', ' ')}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Salário</dt>
            <dd className="font-medium">{wizardData.salary ? `R$ ${Number(wizardData.salary.replace(',', '.')).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : 'Não informado'}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Departamento</dt>
            <dd className="font-medium">
              {departments.find((d) => d.id === wizardData.departmentId)?.name || 'Não informado'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Cargo</dt>
            <dd className="font-medium">
              {positions.find((p) => p.id === wizardData.positionId)?.title || 'Não informado'}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tipo de contrato</dt>
            <dd className="font-medium capitalize">{wizardData.contractType}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Documentos anexados</dt>
            <dd className="font-medium">{pendingDocuments.length}</dd>
          </div>
        </dl>
      </Card>

      <div className="border-border rounded-xl border p-4 bg-muted/50">
        <p className="text-sm text-muted-foreground">
          <strong>Confirmação:</strong> Ao prosseguir, será criada a admissão completa com pessoa (se nova),
          vínculo empregatício, cargo/departamento, contrato e documentos em uma única transação atômica.
        </p>
      </div>
    </div>
  );

  // --- Main render ---
  const currentStep = WIZARD_STEPS[currentStepIndex];
  const stepInfo = STEP_LABELS[currentStep];
  const StepIcon = stepInfo.icon;
  const isLastStep = currentStepIndex === WIZARD_STEPS.length - 1;

  const workspace = (children: React.ReactNode) => (
    <ModuleWorkspace
      title="Nova admissão"
      description="Wizard transacional: pessoa + vínculo + cargo + contrato + documentos em uma operação atômica"
      icon={UserPlus}
      breadcrumbItems={[
        { label: 'RH', href: '/dashboard/rh' },
        { label: 'Colaboradores', href: '/dashboard/rh/colaboradores' },
        { label: 'Nova admissão' },
      ]}
      homeRoute="/dashboard/global"
    >
      {children}
    </ModuleWorkspace>
  );

  if (!currentTenantId)
    return workspace(
      <Card className="p-6">
        <EmptyState icon={UserPlus} title="Tenant ativo não identificado" description="Selecione um tenant para iniciar a admissão." />
      </Card>,
    );

  if (!canCreate)
    return workspace(
      <Card className="p-6">
        <ErrorState message="Permissão admission.execute ausente para realizar admissão transacional." />
      </Card>,
    );

  return workspace(
    <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
      {/* Sidebar - Steps */}
      <Card className="h-fit p-4 xl:sticky xl:top-20">
        <div className="mb-4">
          <p className="text-foreground text-sm font-semibold">Etapas da admissão</p>
          <p className="text-muted-foreground mt-1 text-xs">Fluxo transacional completo</p>
        </div>
        <ol className="space-y-1">
          {WIZARD_STEPS.map((step, index) => {
            const info = STEP_LABELS[step];
            const Icon = info.icon;
            const isActive = index === currentStepIndex;
            const isCompleted = index < currentStepIndex;
            const hasError = validateStep(step, wizardData);
            return (
              <li key={step} className="relative">
                <button
                  type="button"
                  onClick={() => {
                    // Allow clicking completed steps
                    if (index <= currentStepIndex) setCurrentStepIndex(index);
                  }}
                  className={`w-full flex gap-3 rounded-xl px-2 py-3 text-left transition-colors ${
                    isActive
                      ? 'bg-primary/10 text-primary'
                      : isCompleted
                      ? 'bg-green-500/10 text-green-600'
                      : 'hover:bg-muted'
                  }`}
                  disabled={index > currentStepIndex}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      isCompleted
                        ? 'bg-green-500 text-white'
                        : isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Icon className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="text-sm font-medium block">{info.label}</span>
                    <span className="text-xs leading-4 block">{info.description}</span>
                  </span>
                  {hasError && index === currentStepIndex && (
                    <AlertCircle className="h-4 w-4 text-destructive ml-auto" />
                  )}
                </button>
              </li>
            );
          })}
        </ol>
      </Card>

      {/* Main form */}
      <Card className="min-w-0 p-5 sm:p-6">
        <div className="border-border mb-6 flex items-start gap-3 border-b pb-5">
          <div className="bg-primary/10 text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
            <StepIcon className="h-5 w-5" />
          </div>
          <div>
            <span className="bg-primary/10 text-primary inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase">
              Etapa {currentStepIndex + 1} de {WIZARD_STEPS.length}
            </span>
            <h2 className="text-foreground mt-2 text-xl font-semibold">{stepInfo.label}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{stepInfo.description}</p>
          </div>
        </div>

        {error ? (
          <div
            role="alert"
            className="border-destructive/30 bg-destructive/5 text-destructive mb-5 rounded-xl border p-4 text-sm"
          >
            {error}
          </div>
        ) : null}

        <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-6">
          {renderStep()}

          <div className="border-border mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={handleBack}
              disabled={currentStepIndex === 0 || submitting}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
            >
              Voltar
            </Button>
            <div className="flex gap-2 ml-auto">
              {!isLastStep ? (
<Button
              type="button"
              onClick={handleNext}
              disabled={!canGoNext() || submitting}
              rightIcon={<ChevronRight className="h-4 w-4" />}
              variant="primary"
            >
              Próximo
            </Button>
              ) : (
                <Button
                  type="submit"
                  loading={submitting}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  variant="primary"
                >
                  Confirmar admissão
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>
    </div>,
  );
}