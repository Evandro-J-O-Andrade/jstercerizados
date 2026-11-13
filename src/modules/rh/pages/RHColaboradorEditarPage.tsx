import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Pencil,
  ArrowRightLeft,
  ArrowUp,
  Pause,
  X,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import { ModuleWorkspace } from '@/components/modules/ModuleWorkspace';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { ErrorState } from '@/components/fallback/ErrorState';
import { RouteLoadingFallback } from '@/components/ui/RouteLoadingFallback';
import { useAuth } from '@/contexts/AuthContext';
import { employeesRepository } from '@/repositories/employees.repository';
import { positionsRepository } from '@/repositories/positions.repository';
import { departmentsRepository } from '@/repositories/departments.repository';
import { contractsRepository } from '@/repositories/contracts.repository';
import { statusHistoryRepository } from '@/repositories/status-history.repository';
import { classifyUuidRouteParam } from '@/utils/uuid';
import { RH_PERMISSIONS } from '@/modules/rh/permissions';
import type { Employee } from '@/types/domain/employee';

type EditOperation =
  | 'update-basic'
  | 'transfer'
  | 'promote'
  | 'leave'
  | 'terminate'
  | 'rehire';

interface FormField {
  key: string;
  label: string;
  value: string;
  type: 'text' | 'date' | 'select' | 'textarea';
  required?: boolean;
  inputMode?: string;
  options?: { value: string; label: string }[];
}

const OPERATIONS: { value: EditOperation; label: string; description: string; icon: React.ComponentType<{ className?: string }>; requiredPermissions: string[] }[] = [
  {
    value: 'update-basic',
    label: 'Atualizar dados básicos',
    description: 'Código, admissão, salário, status',
    icon: Pencil,
    requiredPermissions: [RH_PERMISSIONS.employeesUpdate],
  },
  {
    value: 'transfer',
    label: 'Transferir',
    description: 'Mudar departamento e/ou cargo',
    icon: ArrowRightLeft,
    requiredPermissions: [RH_PERMISSIONS.employeesTransfer],
  },
  {
    value: 'promote',
    label: 'Promover',
    description: 'Alterar cargo com histórico',
    icon: ArrowUp,
    requiredPermissions: [RH_PERMISSIONS.employeesPromote],
  },
  {
    value: 'leave',
    label: 'Afastar',
    description: 'Licença, férias, afastamento médico',
    icon: Pause,
    requiredPermissions: [RH_PERMISSIONS.employeesLeave],
  },
  {
    value: 'terminate',
    label: 'Desligar',
    description: 'Rescisão e fim do vínculo',
    icon: X,
    requiredPermissions: [RH_PERMISSIONS.employeesTerminate],
  },
  {
    value: 'rehire',
    label: 'Recontratar',
    description: 'Reativar colaborador desligado',
    icon: RotateCcw,
    requiredPermissions: [RH_PERMISSIONS.employeesRehire],
  },
];

export default function RHColaboradorEditarPage() {
  const { id } = useParams<{ id: string }>();
  const { currentTenantId, user, hasAnyPermission } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Operation state
  const [selectedOperation, setSelectedOperation] = useState<EditOperation>('update-basic');
  const [operationData, setOperationData] = useState<Record<string, unknown>>({});

  // Reference data
  const [positions, setPositions] = useState<Array<{ id: string; title: string; department?: { id: string; name: string } }>>([]);
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);

  const param = classifyUuidRouteParam(id);
  const validId = param.kind === 'valid' ? param.value : null;

  const load = useCallback(async () => {
    if (!id || param.kind === 'missing') {
      setError('Não foi possível identificar o colaborador.');
      setItem(null);
      setLoading(false);
      return;
    }
    if (param.kind === 'invalid' || !validId) {
      setError('Não foi possível localizar este cadastro. O link pode estar incompleto.');
      setItem(null);
      setLoading(false);
      return;
    }
    if (!currentTenantId) {
      setError('Tenant ativo não identificado.');
      setItem(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await employeesRepository.findById(validId, currentTenantId);
      if (!data) throw new Error('Colaborador não encontrado ou sem acesso autorizado.');
      setItem(data);

      // Load reference data for operations
      const [positionsData, departmentsData] = await Promise.all([
        positionsRepository.findAll(currentTenantId),
        departmentsRepository.findAll(currentTenantId),
      ]);
      setPositions(positionsData);
      setDepartments(departmentsData);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro ao carregar colaborador.');
      setItem(null);
    } finally {
      setLoading(false);
    }
  }, [id, param.kind, validId, currentTenantId]);

  useEffect(() => { void load(); }, [load]);

  // Check permissions for operations
  const canPerformOperation = (op: EditOperation) => {
    const operation = OPERATIONS.find((o) => o.value === op);
    if (!operation) return false;
    return hasAnyPermission(operation.requiredPermissions);
  };

  const availableOperations = OPERATIONS.filter((op) => canPerformOperation(op.value));

  // Reset operation data when operation changes
  useEffect(() => {
    setOperationData({});
  }, [selectedOperation]);

  const handleSubmit = async () => {
    if (!item || !currentTenantId || !user?.id) return;

    const operation = OPERATIONS.find((o) => o.value === selectedOperation);
    if (!operation) return;

    setSubmitting(true);
    setError(null);

    try {
      switch (selectedOperation) {
        case 'update-basic': {
          const employeeCode = (operationData.employee_code as string)?.trim();
          const hireDate = operationData.hire_date as string;
          const terminationDate = operationData.termination_date as string;
          const salary = operationData.salary as string;
          const status = operationData.status as string;

          await employeesRepository.update(item.id, currentTenantId, {
            ...(employeeCode ? { employee_code: employeeCode } : {}),
            ...(hireDate ? { hire_date: hireDate } : {}),
            ...(terminationDate ? { termination_date: terminationDate } : {}),
            ...(salary ? { salary: Number(salary.replace(',', '.')) } : {}),
            ...(status ? { status: status as Employee['status'] } : {}),
          });
          break;
        }

        case 'transfer': {
          const newPositionId = operationData.position_id as string;
          const effectiveDate = operationData.effective_date as string;

          // End current position
          await employeesRepository.endCurrentPosition(item.id, effectiveDate);

          // Create new position assignment
          await employeesRepository.createEmployeePosition({
            employee_id: item.id,
            position_id: newPositionId,
            start_date: effectiveDate,
          });

          // Record status history
          await statusHistoryRepository.create({
            employee_id: item.id,
            status: item.status,
            start_date: effectiveDate,
            notes: `Transferência para ${positions.find((p) => p.id === newPositionId)?.title || 'novo cargo'}`,
            changed_by: user.id,
          });
          break;
        }

        case 'promote': {
          const newPositionId = operationData.position_id as string;
          const effectiveDate = operationData.effective_date as string;
          const newSalary = operationData.salary as string;

          // End current position
          await employeesRepository.endCurrentPosition(item.id, effectiveDate);

          // Create new position assignment
          await employeesRepository.createEmployeePosition({
            employee_id: item.id,
            position_id: newPositionId,
            start_date: effectiveDate,
          });

          // Update salary if provided
          if (newSalary) {
            await employeesRepository.update(item.id, currentTenantId, {
              salary: Number(newSalary.replace(',', '.')),
            });
          }

          // Record status history
          await statusHistoryRepository.create({
            employee_id: item.id,
            status: item.status,
            start_date: effectiveDate,
            notes: `Promoção para ${positions.find((p) => p.id === newPositionId)?.title || 'novo cargo'}`,
            changed_by: user.id,
          });
          break;
        }

        case 'leave': {
          const leaveType = operationData.leave_type as string;
          const startDate = operationData.start_date as string;
          const endDate = operationData.end_date as string;
          const notes = operationData.notes as string;

          // Update employee status
          await employeesRepository.update(item.id, currentTenantId, {
            status: 'on_leave',
          });

          // Record status history
          await statusHistoryRepository.create({
            employee_id: item.id,
            status: 'on_leave',
            start_date: startDate,
            end_date: endDate || null,
            notes: `${leaveType}: ${notes}`,
            changed_by: user.id,
          });
          break;
        }

        case 'terminate': {
          const terminationDate = operationData.termination_date as string;
          const terminationReason = operationData.termination_reason as string;
          const notes = operationData.notes as string;

          // Update employee
          await employeesRepository.update(item.id, currentTenantId, {
            termination_date: terminationDate,
            status: 'terminated',
          });

          // End current position
          await employeesRepository.endCurrentPosition(item.id, terminationDate);

          // Record status history
          await statusHistoryRepository.create({
            employee_id: item.id,
            status: 'terminated',
            start_date: terminationDate,
            notes: `Desligamento: ${terminationReason}. ${notes}`,
            changed_by: user.id,
          });
          break;
        }

        case 'rehire': {
          const rehireDate = operationData.rehire_date as string;
          const newPositionId = operationData.position_id as string;
          const newSalary = operationData.salary as string;
          const newContractType = operationData.contract_type as string;

          // Update employee status
          await employeesRepository.update(item.id, currentTenantId, {
            termination_date: null,
            hire_date: rehireDate,
            status: 'active',
            ...(newSalary ? { salary: Number(newSalary.replace(',', '.')) } : {}),
          });

          // Create new position if provided
          if (newPositionId) {
            await employeesRepository.createEmployeePosition({
              employee_id: item.id,
              position_id: newPositionId,
              start_date: rehireDate,
            });
          }

          // Create new contract if provided
          if (newContractType) {
            await contractsRepository.create({
              employee_id: item.id,
              contract_type: newContractType,
              start_date: rehireDate,
              salary: newSalary ? Number(newSalary.replace(',', '.')) : null,
            });
          }

          // Record status history
          await statusHistoryRepository.create({
            employee_id: item.id,
            status: 'active',
            start_date: rehireDate,
            notes: 'Recontratação',
            changed_by: user.id,
          });
          break;
        }
      }

      navigate(`/dashboard/rh/colaboradores/${item.id}`, { replace: true });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Erro ao executar operação.');
    } finally {
      setSubmitting(false);
    }
  };

  const getOperationFields = (): FormField[] => {
    const baseFields: FormField[] = [
      { key: 'employee_code', label: 'Código do colaborador', value: item?.employee_code || '', type: 'text' },
      { key: 'hire_date', label: 'Data de admissão', value: item?.hire_date || '', type: 'date' },
      { key: 'termination_date', label: 'Data de desligamento', value: item?.termination_date || '', type: 'date' },
      { key: 'salary', label: 'Salário', value: item?.salary != null ? String(item.salary) : '', type: 'text', inputMode: 'decimal' },
      { key: 'status', label: 'Status', value: item?.status || 'active', type: 'select', options: [
        { value: 'active', label: 'Ativo' },
        { value: 'inactive', label: 'Inativo' },
        { value: 'on_leave', label: 'Afastado' },
        { value: 'terminated', label: 'Desligado' },
        { value: 'suspended', label: 'Suspenso' },
      ]},
    ];

    switch (selectedOperation) {
      case 'update-basic':
        return baseFields;

      case 'transfer':
      case 'promote':
        return [
          ...baseFields,
          { key: 'effective_date', label: 'Data de vigência *', value: new Date().toISOString().split('T')[0], type: 'date', required: true },
          { key: 'position_id', label: 'Novo cargo *', value: '', type: 'select', required: true, options: positions.map((p) => ({ value: p.id, label: `${p.title} (${p.department?.name || 'Sem departamento'})` })) },
          { key: 'department_id', label: 'Novo departamento', value: '', type: 'select', options: departments.map((d) => ({ value: d.id, label: d.name })) },
        ];

      case 'leave':
        return [
          { key: 'leave_type', label: 'Tipo de afastamento *', value: '', type: 'select', required: true, options: [
            { value: 'vacation', label: 'Férias' },
            { value: 'medical', label: 'Afastamento médico' },
            { value: 'maternity', label: 'Licença maternidade/paternidade' },
            { value: 'unpaid', label: 'Licença não remunerada' },
            { value: 'other', label: 'Outro' },
          ]},
          { key: 'start_date', label: 'Data de início *', value: new Date().toISOString().split('T')[0], type: 'date', required: true },
          { key: 'end_date', label: 'Data de fim prevista', value: '', type: 'date' },
          { key: 'notes', label: 'Observações', value: '', type: 'textarea' },
        ];

      case 'terminate':
        return [
          { key: 'termination_date', label: 'Data de desligamento *', value: new Date().toISOString().split('T')[0], type: 'date', required: true },
          { key: 'termination_reason', label: 'Motivo do desligamento *', value: '', type: 'select', required: true, options: [
            { value: 'resignation', label: 'Pedido de demissão' },
            { value: 'dismissal_without_cause', label: 'Dispensa sem justa causa' },
            { value: 'dismissal_with_cause', label: 'Dispensa por justa causa' },
            { value: 'mutual_agreement', label: 'Acordo mútuo' },
            { value: 'contract_end', label: 'Término de contrato' },
            { value: 'retirement', label: 'Aposentadoria' },
            { value: 'death', label: 'Falecimento' },
            { value: 'other', label: 'Outro' },
          ]},
          { key: 'notes', label: 'Observações', value: '', type: 'textarea' },
        ];

      case 'rehire':
        return [
          { key: 'rehire_date', label: 'Data de recontratação *', value: new Date().toISOString().split('T')[0], type: 'date', required: true },
          { key: 'position_id', label: 'Cargo *', value: '', type: 'select', required: true, options: positions.map((p) => ({ value: p.id, label: `${p.title} (${p.department?.name || 'Sem departamento'})` })) },
          { key: 'salary', label: 'Salário', value: '', type: 'text', inputMode: 'decimal' },
          { key: 'contract_type', label: 'Tipo de contrato', value: 'clt', type: 'select', options: [
            { value: 'clt', label: 'CLT' },
            { value: 'internship', label: 'Estágio' },
            { value: 'temporary', label: 'Temporário' },
            { value: 'freelance', label: 'Freelance/PJ' },
          ]},
        ];

      default:
        return baseFields;
    }
  };

  const workspace = (children: React.ReactNode) => (
    <ModuleWorkspace
      title={item?.person?.full_name ? `Editar: ${item.person.full_name}` : 'Editar colaborador'}
      description="Operações transacionais de RH: transferência, promoção, afastamento, desligamento, recontratação"
      icon={Pencil}
      breadcrumbItems={[
        { label: 'RH', href: '/dashboard/rh' },
        { label: 'Colaboradores', href: '/dashboard/rh/colaboradores' },
        ...(item ? [{ label: item.person?.full_name || 'Colaborador', href: `/dashboard/rh/colaboradores/${item.id}` }] : []),
        { label: 'Editar' },
      ]}
      homeRoute="/dashboard/global"
    >
      {children}
    </ModuleWorkspace>
  );

  if (loading) return workspace(<RouteLoadingFallback />);
  if (error && !item) return workspace(<Card className="p-2"><ErrorState message={error} onRetry={() => void load()} onBack={() => navigate('/dashboard/rh/colaboradores')} /></Card>);
  if (!item) return null;

  const currentOperation = OPERATIONS.find((o) => o.value === selectedOperation);
  const fields = getOperationFields();

  return workspace(
    <div className="grid gap-5 xl:grid-cols-[280px_minmax(0,1fr)]">
      {/* Sidebar - Operations */}
      <Card className="h-fit p-4 xl:sticky xl:top-20">
        <div className="mb-4">
          <p className="text-foreground text-sm font-semibold">Operações disponíveis</p>
          <p className="text-muted-foreground mt-1 text-xs">Escolha a ação transacional</p>
        </div>
        <div className="space-y-1">
          {availableOperations.map((op) => {
            const OpIcon = op.icon;
            const isSelected = selectedOperation === op.value;
            return (
              <button
                key={op.value}
                type="button"
                onClick={() => setSelectedOperation(op.value)}
                className={`w-full flex gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                  isSelected
                    ? 'bg-primary/10 text-primary border border-primary/20'
                    : 'hover:bg-muted'
                }`}
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  isSelected ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                }`}>
                  <OpIcon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="text-sm font-medium block">{op.label}</span>
                  <span className="text-xs leading-4 block text-muted-foreground">{op.description}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Card>

      {/* Main form */}
      <Card className="min-w-0 p-5 sm:p-6">
        <div className="border-border mb-6 flex items-start gap-3 border-b pb-5">
          <div className={`bg-primary/10 text-primary flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
            selectedOperation === 'terminate' ? 'bg-destructive/10 text-destructive' : ''
          }`}>
            {currentOperation && <currentOperation.icon className="h-5 w-5" />}
          </div>
          <div>
            <span className={`bg-primary/10 text-primary inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold tracking-wide uppercase ${
              selectedOperation === 'terminate' ? 'bg-destructive/10 text-destructive' : ''
            }`}>
              {currentOperation?.label}
            </span>
            <h2 className="text-foreground mt-2 text-xl font-semibold">{currentOperation?.label}</h2>
            <p className="text-muted-foreground mt-1 text-sm">{currentOperation?.description}</p>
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
          <div className="grid gap-4 md:grid-cols-2">
            {fields.map((field) => {
              const fieldError = ''; // Simplified - no field-level validation
              const isRequired = field.required;

              if (field.type === 'select') {
                return (
                  <label key={field.key} className="text-muted-foreground block text-sm font-medium" htmlFor={`rh-edit-${field.key}`}>
                    {field.label} {isRequired && <span className="text-destructive">*</span>}
                    <select
                      id={`rh-edit-${field.key}`}
                      className="border-input bg-surface text-foreground focus-visible:border-primary focus-visible:ring-primary/20 mt-1.5 h-11 w-full rounded-lg border px-3 outline-none focus-visible:ring-2"
                      value={operationData[field.key] as string || ''}
                      onChange={(e) => setOperationData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                      required={isRequired}
                    >
                      <option value="">Selecione...</option>
                      {field.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </label>
                );
              }

              if (field.type === 'textarea') {
                return (
                  <label key={field.key} className="text-muted-foreground block text-sm font-medium md:col-span-2" htmlFor={`rh-edit-${field.key}`}>
                    {field.label}
                    <textarea
                      id={`rh-edit-${field.key}`}
                      className="border-input bg-surface text-foreground focus-visible:border-primary focus-visible:ring-primary/20 mt-1.5 min-h-[100px] w-full rounded-lg border px-3 py-2 outline-none focus-visible:ring-2"
                      value={operationData[field.key] as string || ''}
                      onChange={(e) => setOperationData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                    />
                  </label>
                );
              }

              return (
                <Input
                  key={field.key}
                  id={`rh-edit-${field.key}`}
                  label={`${field.label} ${isRequired ? '*' : ''}`}
                  type={field.type}
                  value={operationData[field.key] as string || field.value}
                  onChange={(e) => setOperationData((prev) => ({ ...prev, [field.key]: e.target.value }))}
                  inputMode={field.inputMode as 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'url' | 'search' | 'none' | undefined}
                  required={isRequired}
                  error={fieldError}
                />
              );
            })}
          </div>

          <div className="border-border mt-7 flex flex-wrap items-center justify-between gap-3 border-t pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(`/dashboard/rh/colaboradores/${item.id}`)}
              disabled={submitting}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              loading={submitting}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
              variant={selectedOperation === 'terminate' ? 'danger' : 'primary'}
            >
              Executar {currentOperation?.label.toLowerCase()}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}