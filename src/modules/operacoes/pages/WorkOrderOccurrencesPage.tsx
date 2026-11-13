import { useAuth } from '@/contexts/AuthContext';
import { ModulePage } from '@/shared/crud/ModulePage';
import { AlertTriangle } from 'lucide-react';
import { operacoesRepository } from '../repositories';
import type { WorkOrderOccurrence, WorkOrderOccurrenceCreateInput } from '@/types/domain/service';

const SEVERITY_LABEL: Record<WorkOrderOccurrence['severity'], string> = {
  low: 'Baixa',
  medium: 'Média',
  high: 'Alta',
  critical: 'Crítica',
};

const SEVERITY_TONE: Record<WorkOrderOccurrence['severity'], string> = {
  low: 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  medium: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  high: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-200',
  critical: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
};

export default function WorkOrderOccurrencesPage() {
  const { currentTenantId } = useAuth();

  const columns = [
    { key: 'work_order_id', header: 'Ordem de trabalho', sortable: true, width: 'w-[18%]' },
    { key: 'occurrence_type', header: 'Tipo', sortable: true, width: 'w-[16%]' },
    { key: 'description', header: 'Descrição', sortable: false, width: 'w-[28%]' },
    {
      key: 'severity',
      header: 'Severidade',
      sortable: true,
      width: 'w-[12%]',
      render: (item: WorkOrderOccurrence) => (
        <span className={`px-2 py-1 rounded text-[10px] font-medium ${SEVERITY_TONE[item.severity]}`}>
          {SEVERITY_LABEL[item.severity]}
        </span>
      ),
    },
    {
      key: 'resolved_at',
      header: 'Resolvido em',
      sortable: true,
      width: 'w-[14%]',
      render: (item: WorkOrderOccurrence) => (
        <span className="text-muted-foreground text-[11px]">
          {item.resolved_at ? new Date(item.resolved_at).toLocaleString('pt-BR') : '-'}
        </span>
      ),
    },
    { key: 'notes', header: 'Observações', sortable: false, width: 'w-[12%]' },
  ];

  const filters = [
    {
      key: 'severity',
      label: 'Severidade',
      type: 'select' as const,
      options: [
        { value: 'low', label: 'Baixa' },
        { value: 'medium', label: 'Média' },
        { value: 'high', label: 'Alta' },
        { value: 'critical', label: 'Crítica' },
      ],
    },
  ];

  const defaultForm: WorkOrderOccurrenceCreateInput = {
    tenant_id: currentTenantId || '',
    work_order_id: '',
    occurrence_type: '',
    description: '',
    severity: 'medium',
    reported_by: null,
    resolved_by: null,
    resolved_at: null,
    notes: null,
  };

  const renderForm = (
    form: WorkOrderOccurrenceCreateInput,
    setForm: (form: WorkOrderOccurrenceCreateInput) => void,
  ) => (
    <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Ordem de trabalho (ID)</label>
          <input value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Tipo de ocorrência</label>
          <input value={form.occurrence_type} onChange={(e) => setForm({ ...form, occurrence_type: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Severidade</label>
          <select value={form.severity ?? 'medium'} onChange={(e) => setForm({ ...form, severity: e.target.value as WorkOrderOccurrence['severity'] })} className="w-full rounded-lg border px-3 py-2 text-sm">
            <option value="low">Baixa</option>
            <option value="medium">Média</option>
            <option value="high">Alta</option>
            <option value="critical">Crítica</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Reportado por (person_id)</label>
          <input value={form.reported_by ?? ''} onChange={(e) => setForm({ ...form, reported_by: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Resolvido por (person_id)</label>
          <input value={form.resolved_by ?? ''} onChange={(e) => setForm({ ...form, resolved_by: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Resolvido em</label>
          <input type="datetime-local" value={form.resolved_at ? String(form.resolved_at).slice(0, 16) : ''} onChange={(e) => setForm({ ...form, resolved_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Descrição</label>
          <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Observações</label>
          <textarea value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} rows={2} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
      </div>
    </form>
  );

  return (
    <ModulePage
      title="Ocorrências de ordens de trabalho"
      description="Registro de intercorrências durante a execução das ordens."
      icon={AlertTriangle}
      breadcrumbItems={[{ label: 'Operações' }, { label: 'Ocorrências' }]}
      columns={columns}
      filters={filters}
      fetchData={async (tenantId) => operacoesRepository.findWorkOrderOccurrences(tenantId)}
      createItem={async (tenantId, form) => operacoesRepository.createWorkOrderOccurrence(tenantId, form as WorkOrderOccurrenceCreateInput)}
      updateItem={async (tenantId, id, form) => operacoesRepository.updateWorkOrderOccurrence(tenantId, id, form as Partial<WorkOrderOccurrence>)}
      deleteItem={async (tenantId, id) => operacoesRepository.deleteWorkOrderOccurrence(tenantId, id)}
      getItemId={(item: WorkOrderOccurrence) => item.id}
      defaultForm={defaultForm}
      renderForm={renderForm as any}
      emptyMessage="Nenhuma ocorrência cadastrada."
    />
  );
}