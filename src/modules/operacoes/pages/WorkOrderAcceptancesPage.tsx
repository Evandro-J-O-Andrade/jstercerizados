import { useAuth } from '@/contexts/AuthContext';
import { ModulePage } from '@/shared/crud/ModulePage';
import { CheckCircle } from 'lucide-react';
import type { FilterDef } from '@/shared/crud/types';
import { operacoesRepository } from '../repositories';
import type { WorkOrderAcceptance, WorkOrderAcceptanceCreateInput } from '@/types/domain/service';

const STATUS_LABEL: Record<WorkOrderAcceptance['status'], string> = {
  pending: 'Pendente',
  approved: 'Aprovado',
  rejected: 'Rejeitado',
};

const STATUS_TONE: Record<WorkOrderAcceptance['status'], string> = {
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-200',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-200',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-200',
};

export default function WorkOrderAcceptancesPage() {
  const { currentTenantId } = useAuth();

  const columns = [
    { key: 'work_order_id', header: 'Ordem de trabalho', sortable: true, width: 'w-[20%]' },
    { key: 'customer_id', header: 'Cliente', sortable: true, width: 'w-[18%]', render: (i: WorkOrderAcceptance) => i.customer_id ?? '-' },
    { key: 'approved_by', header: 'Aprovado por', sortable: true, width: 'w-[18%]', render: (i: WorkOrderAcceptance) => i.approved_by ?? '-' },
    {
      key: 'status',
      header: 'Situação',
      sortable: true,
      width: 'w-[14%]',
      render: (item: WorkOrderAcceptance) => (
        <span className={`px-2 py-1 rounded text-[10px] font-medium ${STATUS_TONE[item.status]}`}>
          {STATUS_LABEL[item.status]}
        </span>
      ),
    },
    {
      key: 'approved_at',
      header: 'Aprovado em',
      sortable: true,
      width: 'w-[15%]',
      render: (item: WorkOrderAcceptance) => (
        <span className="text-muted-foreground text-[11px]">{item.approved_at ? new Date(item.approved_at).toLocaleString('pt-BR') : '-'}</span>
      ),
    },
    { key: 'comments', header: 'Comentários', sortable: false, width: 'w-[15%]', render: (i: WorkOrderAcceptance) => i.comments ?? '-' },
  ];

  const filters: FilterDef[] = [
    {
      key: 'status',
      label: 'Situação',
      type: 'select',
      options: [
        { value: 'pending', label: 'Pendente' },
        { value: 'approved', label: 'Aprovado' },
        { value: 'rejected', label: 'Rejeitado' },
      ],
    },
  ];

  const defaultForm: WorkOrderAcceptanceCreateInput = {
    tenant_id: currentTenantId || '',
    work_order_id: '',
    customer_id: null,
    approved_by: null,
    status: 'pending',
    approved_at: null,
    rejected_at: null,
    comments: null,
    signature_document_id: null,
  };

  const renderForm = (
    form: WorkOrderAcceptanceCreateInput,
    setForm: (form: WorkOrderAcceptanceCreateInput) => void,
  ) => (
    <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Ordem de trabalho (ID)</label>
          <input value={form.work_order_id} onChange={(e) => setForm({ ...form, work_order_id: e.target.value })} className="w-full rounded-lg border px-3 py-2 text-sm" required />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Cliente (ID)</label>
          <input value={form.customer_id ?? ''} onChange={(e) => setForm({ ...form, customer_id: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Aprovado por (person_id)</label>
          <input value={form.approved_by ?? ''} onChange={(e) => setForm({ ...form, approved_by: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Situação</label>
          <select value={form.status ?? 'pending'} onChange={(e) => setForm({ ...form, status: e.target.value as WorkOrderAcceptance['status'] })} className="w-full rounded-lg border px-3 py-2 text-sm">
            <option value="pending">Pendente</option>
            <option value="approved">Aprovado</option>
            <option value="rejected">Rejeitado</option>
          </select>
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Aprovado em</label>
          <input type="datetime-local" value={form.approved_at ? String(form.approved_at).slice(0, 16) : ''} onChange={(e) => setForm({ ...form, approved_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Rejeitado em</label>
          <input type="datetime-local" value={form.rejected_at ? String(form.rejected_at).slice(0, 16) : ''} onChange={(e) => setForm({ ...form, rejected_at: e.target.value ? new Date(e.target.value).toISOString() : null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Documento de assinatura (ID)</label>
          <input value={form.signature_document_id ?? ''} onChange={(e) => setForm({ ...form, signature_document_id: e.target.value || null })} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
        <div className="space-y-2 sm:col-span-2">
          <label className="text-xs font-medium text-muted-foreground uppercase">Comentários</label>
          <textarea value={form.comments ?? ''} onChange={(e) => setForm({ ...form, comments: e.target.value || null })} rows={3} className="w-full rounded-lg border px-3 py-2 text-sm" />
        </div>
      </div>
    </form>
  );

  return (
    <ModulePage
      title="Aceites de ordens de trabalho"
      description="Registro de aprovação ou rejeição das ordens de trabalho (contrato: único por tenant+ordem)."
      icon={CheckCircle}
      breadcrumbItems={[{ label: 'Operações' }, { label: 'Aceites' }]}
      columns={columns}
      filters={filters}
      fetchData={async (tenantId) => operacoesRepository.findWorkOrderAcceptances(tenantId)}
      createItem={async (tenantId, form) => operacoesRepository.createWorkOrderAcceptance(tenantId, form as WorkOrderAcceptanceCreateInput)}
      updateItem={async (tenantId, id, form) => operacoesRepository.updateWorkOrderAcceptance(tenantId, id, form as Partial<WorkOrderAcceptance>)}
      deleteItem={async (tenantId, id) => operacoesRepository.deleteWorkOrderAcceptance(tenantId, id)}
      getItemId={(item: WorkOrderAcceptance) => item.id}
      defaultForm={defaultForm}
      renderForm={renderForm as any}
      emptyMessage="Nenhum aceite cadastrado."
    />
  );
}