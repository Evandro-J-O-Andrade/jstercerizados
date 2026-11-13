import { useAuth } from '@/contexts/AuthContext';
import { ModulePage } from '@/shared/crud/ModulePage';
import { Users } from 'lucide-react';
import { operacoesRepository } from '@/modules/operacoes/repositories';
import type { WorkOrderAssignment } from '@/types/domain/service';
import type { FilterDef } from '@/shared/crud/types';

const STATUS_LABEL: Record<WorkOrderAssignment['status'], string> = {
  assigned: 'Atribuída',
  confirmed: 'Confirmada',
  in_progress: 'Em Andamento',
  completed: 'Concluída',
  absent: 'Ausente',
  cancelled: 'Cancelada',
};

const STATUS_TONE: Record<WorkOrderAssignment['status'], string> = {
  assigned: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  confirmed: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200',
  in_progress: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-200',
  completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
  absent: 'bg-rose-100 text-rose-800 dark:bg-rose-900/30 dark:text-rose-200',
  cancelled: 'bg-slate-100 text-slate-800 dark:bg-slate-900/30 dark:text-slate-200',
};

export default function WorkOrderAssignmentsPage() {
  const { currentTenantId } = useAuth();

  const columns = [
    { key: 'work_order_id', header: 'Ordem de Trabalho', sortable: true, width: 'w-[25%]' },
    { key: 'employee_id', header: 'Pessoa (ID)', sortable: true, width: 'w-[20%]' },
    { key: 'role', header: 'Função', sortable: true, width: 'w-[20%]', render: (item: WorkOrderAssignment) => (
      <span className="text-muted-foreground text-[11px]">{item.role ?? '-'}</span>
    )},
    { key: 'status', header: 'Situação', sortable: true, width: 'w-[18%]', render: (item: WorkOrderAssignment) => (
      <span className={`px-2 py-1 rounded text-[10px] font-medium ${STATUS_TONE[item.status]}`}>
        {STATUS_LABEL[item.status]}
      </span>
    )},
    { key: 'created_at', header: 'Criado em', sortable: true, width: 'w-[17%]', render: (item: WorkOrderAssignment) => (
      <span className="text-muted-foreground text-[11px]">
        {new Date(item.created_at).toLocaleString('pt-BR')}
      </span>
    )},
  ];

  const filters: FilterDef[] = [];

  const defaultForm: Omit<WorkOrderAssignment, 'id' | 'tenant_id' | 'created_at' | 'updated_at'> & { tenant_id: string } = {
    tenant_id: currentTenantId || '',
    work_order_id: '',
    employee_id: '',
    role: null,
    scheduled_start: null,
    scheduled_end: null,
    actual_start: null,
    actual_end: null,
    status: 'assigned',
    notes: null,
  };

  const renderForm = (form: typeof defaultForm, setForm: (form: typeof defaultForm) => void) => {
    return (
      <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); }}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Ordem de Trabalho</label>
            <input value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Pessoa (employee_id)</label>
            <input value={form.employee_id} onChange={(e) => setForm({ ...form, employee_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Função</label>
            <input value={form.role ?? ''} onChange={(e) => setForm({ ...form, role: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Situação</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as WorkOrderAssignment['status'] })} className="w-full rounded-lg border px-3 py-2 text-sm">
              {Object.entries(STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Início previsto</label>
            <input type="datetime-local" value={form.scheduled_start ?? ''} onChange={(e) => setForm({ ...form, scheduled_start: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Fim previsto</label>
            <input type="datetime-local" value={form.scheduled_end ?? ''} onChange={(e) => setForm({ ...form, scheduled_end: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <label className="text-xs font-medium text-muted-foreground uppercase">Observações</label>
            <textarea value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" />
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="px-4 py-2 rounded-lg border text-sm">Cancelar</button>
          <button type="submit" className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm">Salvar</button>
        </div>
      </form>
    );
  };

  return (
    <ModulePage
      title="Atribuições de Ordens de Trabalho"
      description="Gerencie quem é responsável por cada ordem de trabalho."
      icon={Users}
      breadcrumbItems={[{ label: 'Operações' }, { label: 'Atribuições' }]}
      columns={columns}
      filters={filters}
      fetchData={(tenantId) => operacoesRepository.findWorkOrderAssignments(tenantId, '')}
      createItem={async (tenantId, input) => {
        const result = await operacoesRepository.createWorkOrderAssignment(tenantId, input as Omit<WorkOrderAssignment, 'id' | 'tenant_id' | 'created_at'>);
        return result;
      }}
      updateItem={async (tenantId, id, input) => {
        const result = await operacoesRepository.updateWorkOrderAssignment(tenantId, id, input as Omit<WorkOrderAssignment, 'id' | 'tenant_id' | 'created_at'>);
        return result;
      }}
      deleteItem={(tenantId, id) => operacoesRepository.deleteWorkOrderAssignment(tenantId, id)}
      getItemId={(item: WorkOrderAssignment) => item.id}
      defaultForm={defaultForm as any}
      renderForm={renderForm as any}
      emptyMessage="Nenhuma atribuição cadastrada."
    />
  );
}
