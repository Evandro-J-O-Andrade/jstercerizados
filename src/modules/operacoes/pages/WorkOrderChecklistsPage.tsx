import { useAuth } from '@/contexts/AuthContext';
import { ModulePage } from '@/shared/crud/ModulePage';
import { CheckSquare } from 'lucide-react';
import type { FilterDef } from '@/shared/crud/types';
import { operacoesRepository } from '../repositories';
import type { WorkOrderChecklist, WorkOrderChecklistCreateInput } from '@/types/domain/service';

export default function WorkOrderChecklistsPage() {
  const { currentTenantId } = useAuth();

  const columns = [
    { key: 'work_order_id', header: 'Ordem de trabalho', sortable: true, width: 'w-[22%]' },
    { key: 'item_text', header: 'Item', sortable: true, width: 'w-[34%]' },
    {
      key: 'is_checked',
      header: 'Concluído',
      sortable: true,
      width: 'w-[12%]',
      render: (item: WorkOrderChecklist) => (
        <span className={`px-2 py-1 rounded text-[10px] font-medium ${item.is_checked ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200' : 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200'}`}>
          {item.is_checked ? 'Sim' : 'Não'}
        </span>
      ),
    },
    {
      key: 'checked_at',
      header: 'Verificado em',
      sortable: true,
      width: 'w-[16%]',
      render: (item: WorkOrderChecklist) => (
        <span className="text-muted-foreground text-[11px]">
          {item.checked_at ? new Date(item.checked_at).toLocaleString('pt-BR') : '-'}
        </span>
      ),
    },
    { key: 'notes', header: 'Observações', sortable: false, width: 'w-[16%]' },
  ];

  const filters: FilterDef[] = [];

  const defaultForm: WorkOrderChecklistCreateInput = {
    tenant_id: currentTenantId || '',
    work_order_id: '',
    item_text: '',
    is_checked: false,
    checked_by: null,
    checked_at: null,
    notes: null,
  };

  const renderForm = (
    form: WorkOrderChecklistCreateInput,
    setForm: (form: WorkOrderChecklistCreateInput) => void,
  ) => (
    <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Ordem de trabalho (ID)</label>
          <input value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Item</label>
          <input value={form.item_text} onChange={(e) => setForm({ ...form, item_text: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Concluído</label>
          <select
            value={String(form.is_checked ?? false)}
            onChange={(e) => setForm({ ...form, is_checked: e.target.value === 'true', checked_at: e.target.value === 'true' ? (form.checked_at ?? new Date().toISOString()) : null })}
            className="w-full rounded-lg border px-3 py-2 text-sm"
          >
            <option value="false">Não</option>
            <option value="true">Sim</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Verificado por (person_id)</label>
          <input value={form.checked_by ?? ''} onChange={(e) => setForm({ ...form, checked_by: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Observações</label>
          <textarea value={form.notes ?? ''} onChange={(e) => setForm({ ...form, notes: e.target.value || null })} rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
      </div>
    </form>
  );

  return (
    <ModulePage
      title="Checklists de ordens de trabalho"
      description="Itens de verificação vinculados às ordens de trabalho."
      icon={CheckSquare}
      breadcrumbItems={[{ label: 'Operações' }, { label: 'Checklists' }]}
      columns={columns}
      filters={filters}
      fetchData={async (tenantId) => operacoesRepository.findWorkOrderChecklists(tenantId)}
      createItem={async (tenantId, form) => operacoesRepository.createWorkOrderChecklist(tenantId, form as WorkOrderChecklistCreateInput)}
      updateItem={async (tenantId, id, form) => operacoesRepository.updateWorkOrderChecklist(tenantId, id, form as Partial<WorkOrderChecklist>)}
      deleteItem={async (tenantId, id) => operacoesRepository.deleteWorkOrderChecklist(tenantId, id)}
      getItemId={(item: WorkOrderChecklist) => item.id}
      defaultForm={defaultForm}
      renderForm={renderForm as any}
      emptyMessage="Nenhum item de checklist cadastrado."
    />
  );
}