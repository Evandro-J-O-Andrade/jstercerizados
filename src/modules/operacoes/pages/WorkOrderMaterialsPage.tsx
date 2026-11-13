import { useAuth } from '@/contexts/AuthContext';
import { ModulePage } from '@/shared/crud/ModulePage';
import { Truck } from 'lucide-react';
import type { FilterDef } from '@/shared/crud/types';
import { operacoesRepository } from '../repositories';
import type { WorkOrderMaterial, WorkOrderMaterialCreateInput } from '@/types/domain/service';

export default function WorkOrderMaterialsPage() {
  const { currentTenantId } = useAuth();

  const columns = [
    { key: 'work_order_id', header: 'Ordem de trabalho', sortable: true, width: 'w-[18%]' },
    { key: 'product_id', header: 'Produto', sortable: true, width: 'w-[18%]' },
    { key: 'planned_quantity', header: 'Planejado', sortable: true, width: 'w-[10%]' },
    { key: 'used_quantity', header: 'Usado', sortable: true, width: 'w-[10%]' },
    { key: 'returned_quantity', header: 'Devolvido', sortable: true, width: 'w-[10%]' },
    {
      key: 'unit_cost',
      header: 'Custo unit.',
      sortable: true,
      width: 'w-[12%]',
      render: (item: WorkOrderMaterial) => (
        <span className="text-muted-foreground text-[11px] font-mono">
          {item.unit_cost != null ? Number(item.unit_cost).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '-'}
        </span>
      ),
    },
    { key: 'notes', header: 'Observações', sortable: false, width: 'w-[22%]' },
  ];

  const filters: FilterDef[] = [];

  const defaultForm: WorkOrderMaterialCreateInput = {
    tenant_id: currentTenantId || '',
    work_order_id: '',
    product_id: '',
    stock_lot_id: null,
    planned_quantity: 0,
    used_quantity: 0,
    returned_quantity: 0,
    unit_cost: null,
    notes: null,
  };

  const renderForm = (
    form: WorkOrderMaterialCreateInput,
    setForm: (form: WorkOrderMaterialCreateInput) => void,
  ) => (
    <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Ordem de trabalho (ID)</label>
          <input value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Produto (ID)</label>
          <input value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Lote de estoque (ID)</label>
          <input value={form.stock_lot_id ?? ''} onChange={(e) => setForm({ ...form, stock_lot_id: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Custo unitário</label>
          <input type="number" step="0.01" value={form.unit_cost ?? ''} onChange={(e) => setForm({ ...form, unit_cost: e.target.value ? Number(e.target.value) : null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Qtd. planejada</label>
          <input type="number" step="0.001" value={form.planned_quantity ?? 0} onChange={(e) => setForm({ ...form, planned_quantity: Number(e.target.value || 0) })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Qtd. usada</label>
          <input type="number" step="0.001" value={form.used_quantity ?? 0} onChange={(e) => setForm({ ...form, used_quantity: Number(e.target.value || 0) })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Qtd. devolvida</label>
          <input type="number" step="0.001" value={form.returned_quantity ?? 0} onChange={(e) => setForm({ ...form, returned_quantity: Number(e.target.value || 0) })} className="w-full rounded-lg border px-3 py-2 text-sm" />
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
      title="Materiais da ordem de trabalho"
      description="Planejamento e consumo de materiais vinculados às ordens de trabalho."
      icon={Truck}
      breadcrumbItems={[{ label: 'Operações' }, { label: 'Materiais' }]}
      columns={columns}
      filters={filters}
      fetchData={async (tenantId) => operacoesRepository.findWorkOrderMaterials(tenantId)}
      createItem={async (tenantId, form) => operacoesRepository.createWorkOrderMaterial(tenantId, form as WorkOrderMaterialCreateInput)}
      updateItem={async (tenantId, id, form) => operacoesRepository.updateWorkOrderMaterial(tenantId, id, form as Partial<WorkOrderMaterial>)}
      deleteItem={async (tenantId, id) => operacoesRepository.deleteWorkOrderMaterial(tenantId, id)}
      getItemId={(item: WorkOrderMaterial) => item.id}
      defaultForm={defaultForm}
      renderForm={renderForm as any}
      emptyMessage="Nenhum material cadastrado."
    />
  );
}