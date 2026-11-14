import { describe, it, expect, vi } from 'vitest';
import { OperacoesRepository } from '@/modules/operacoes/repositories/operacoes.repository';
import type {
  WorkOrder,
  WorkOrderAssignment,
  WorkOrderChecklist,
  WorkOrderChecklistCreateInput,
  WorkOrderMaterial,
  WorkOrderMaterialCreateInput,
  WorkOrderOccurrence,
  WorkOrderOccurrenceCreateInput,
  WorkOrderAcceptance,
  WorkOrderAcceptanceCreateInput,
} from '@/types/domain/service';

type QueryResult = { data: unknown; error: unknown };

function createThenable(value: QueryResult) {
  const promise: any = Promise.resolve(value);
  promise.select = vi.fn(() => promise);
  promise.eq = vi.fn(() => promise);
  promise.neq = vi.fn(() => promise);
  promise.maybeSingle = vi.fn(() => Promise.resolve(value));
  promise.single = vi.fn(() => Promise.resolve(value));
  promise.order = vi.fn(() => promise);
  promise.limit = vi.fn(() => promise);
  promise.insert = vi.fn(() => promise);
  promise.update = vi.fn(() => promise);
  promise.delete = vi.fn(() => promise);
  promise.in = vi.fn(() => promise);
  promise.or = vi.fn(() => promise);
  promise.then = promise.then.bind(promise);
  return promise;
}

const tenantId = 'tenant-operacoes';

function mockRepo() {
  vi.clearAllMocks();
  const mockFrom = vi.fn(() => createThenable({ data: null, error: null }));
  const mockSupabase = { from: mockFrom };
  const repository = new OperacoesRepository(mockSupabase as Parameters<typeof OperacoesRepository>[0]);
  return { repository, mockFrom };
}

describe('OperacoesRepository — WorkOrders', () => {
  it('findWorkOrders consulta work_orders filtrado por tenant', async () => {
    const { repository, mockFrom } = mockRepo();
    const rows: WorkOrder[] = [
      {
        id: 'wo-1', tenant_id: tenantId, service_order_id: null, contract_id: null,
        customer_id: null, location_id: null, assigned_employee_id: null, title: 'WO 1',
        description: null, status: 'pending', priority: 'normal', scheduled_start: null,
        scheduled_end: null, started_at: null, completed_at: null, completion_notes: null,
        created_by: null, created_at: '2024-01-01', updated_at: '2024-01-01',
      },
    ];
    mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

    const result = await repository.findWorkOrders(tenantId);

    expect(mockFrom).toHaveBeenCalledWith('work_orders');
    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('WO 1');
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('createWorkOrder insere com tenant_id e retorna dados', async () => {
    const { repository, mockFrom } = mockRepo();
    const created: WorkOrder = {
      id: 'wo-new', tenant_id: tenantId, service_order_id: null, contract_id: null,
      customer_id: null, location_id: null, assigned_employee_id: null, title: 'Nova WO',
      description: null, status: 'pending', priority: 'normal', scheduled_start: null,
      scheduled_end: null, started_at: null, completed_at: null, completion_notes: null,
      created_by: null, created_at: '2024-01-02', updated_at: '2024-01-02',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: created, error: null }));

    const result = await repository.createWorkOrder(tenantId, {
      title: 'Nova WO', status: 'pending', priority: 'normal',
    } as any);

    expect(result.id).toBe('wo-new');
    expect(mockFrom).toHaveBeenCalledWith('work_orders');
    const insertCall = mockFrom.mock.results[0].value;
    expect(insertCall.insert).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Nova WO', tenant_id: tenantId }),
    );
  });

  it('updateWorkOrder filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    const updated: WorkOrder = {
      id: 'wo-1', tenant_id: tenantId, service_order_id: null, contract_id: null,
      customer_id: null, location_id: null, assigned_employee_id: null, title: 'WO Atualizada',
      description: null, status: 'completed', priority: 'high', scheduled_start: null,
      scheduled_end: null, started_at: null, completed_at: '2024-01-03', completion_notes: null,
      created_by: null, created_at: '2024-01-01', updated_at: '2024-01-03',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: updated, error: null }));

    const result = await repository.updateWorkOrder(tenantId, 'wo-1', { status: 'completed' });

    expect(result.status).toBe('completed');
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('id', 'wo-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.update).toHaveBeenCalledWith({ status: 'completed' });
  });

  it('deleteWorkOrder filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

    await repository.deleteWorkOrder(tenantId, 'wo-1');

    expect(mockFrom).toHaveBeenCalledWith('work_orders');
    const query = mockFrom.mock.results[0].value;
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('id', 'wo-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });

  it('createWorkOrder propaga erro do banco', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: { message: 'violacao de constraint' } }));

    await expect(
      repository.createWorkOrder(tenantId, { title: 'X', status: 'pending', priority: 'normal' } as any),
    ).rejects.toThrow(/violacao de constraint/);
  });
});

describe('OperacoesRepository — WorkOrderAssignments', () => {
  it('findWorkOrderAssignments consulta work_order_assignments filtrado por tenant e work_order', async () => {
    const { repository, mockFrom } = mockRepo();
    const rows: WorkOrderAssignment[] = [
      {
        id: 'wa-1', tenant_id: tenantId, work_order_id: 'wo-1', employee_id: 'emp-1',
        role: 'tecnico', scheduled_start: null, scheduled_end: null, actual_start: null,
        actual_end: null, status: 'assigned', notes: null, created_at: '2024-01-01', updated_at: '2024-01-01',
      },
    ];
    mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

    const result = await repository.findWorkOrderAssignments(tenantId, 'wo-1');

    expect(mockFrom).toHaveBeenCalledWith('work_order_assignments');
    expect(result).toHaveLength(1);
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.eq).toHaveBeenCalledWith('work_order_id', 'wo-1');
  });

  it('createWorkOrderAssignment insere com tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    const created: WorkOrderAssignment = {
      id: 'wa-new', tenant_id: tenantId, work_order_id: 'wo-1', employee_id: 'emp-1',
      role: 'tecnico', scheduled_start: null, scheduled_end: null, actual_start: null,
      actual_end: null, status: 'assigned', notes: null, created_at: '2024-01-02', updated_at: '2024-01-02',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: created, error: null }));

    const result = await repository.createWorkOrderAssignment(tenantId, {
      work_order_id: 'wo-1', employee_id: 'emp-1', role: 'tecnico', status: 'assigned',
    } as any);

    expect(result.id).toBe('wa-new');
    const insertCall = mockFrom.mock.results[0].value;
    expect(insertCall.insert).toHaveBeenCalledWith(
      expect.objectContaining({ tenant_id: tenantId, work_order_id: 'wo-1', employee_id: 'emp-1' }),
    );
  });

  it('updateWorkOrderAssignment filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({
      data: { id: 'wa-1', status: 'completed' } as WorkOrderAssignment, error: null,
    }));

    await repository.updateWorkOrderAssignment(tenantId, 'wa-1', { status: 'completed' });

    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('id', 'wa-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.update).toHaveBeenCalledWith({ status: 'completed' });
  });

  it('deleteWorkOrderAssignment filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

    await repository.deleteWorkOrderAssignment(tenantId, 'wa-1');

    const query = mockFrom.mock.results[0].value;
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('id', 'wa-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });
});

describe('OperacoesRepository — WorkOrderChecklists', () => {
  it('findWorkOrderChecklists consulta work_order_checklists por tenant', async () => {
    const { repository, mockFrom } = mockRepo();
    const rows: WorkOrderChecklist[] = [
      {
        id: 'wc-1', tenant_id: tenantId, work_order_id: 'wo-1', item_text: 'Verificar freio',
        is_checked: false, checked_by: null, checked_at: null, notes: null,
        created_at: '2024-01-01', updated_at: '2024-01-01',
      },
    ];
    mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

    const result = await repository.findWorkOrderChecklists(tenantId);

    expect(mockFrom).toHaveBeenCalledWith('work_order_checklists');
    expect(result).toHaveLength(1);
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });

  it('createWorkOrderChecklist insere com tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    const created: WorkOrderChecklist = {
      id: 'wc-new', tenant_id: tenantId, work_order_id: 'wo-1', item_text: 'Novo item',
      is_checked: false, checked_by: null, checked_at: null, notes: null,
      created_at: '2024-01-02', updated_at: '2024-01-02',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: created, error: null }));

    const input: WorkOrderChecklistCreateInput = {
      tenant_id: tenantId, work_order_id: 'wo-1', item_text: 'Novo item',
    };
    const result = await repository.createWorkOrderChecklist(tenantId, input);

    expect(result.item_text).toBe('Novo item');
    const insertCall = mockFrom.mock.results[0].value;
    expect(insertCall.insert).toHaveBeenCalledWith(
      expect.objectContaining({ item_text: 'Novo item', tenant_id: tenantId }),
    );
  });

  it('updateWorkOrderChecklist filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({
      data: { id: 'wc-1', is_checked: true } as WorkOrderChecklist, error: null,
    }));

    await repository.updateWorkOrderChecklist(tenantId, 'wc-1', { is_checked: true });

    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('id', 'wc-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.update).toHaveBeenCalledWith({ is_checked: true });
  });

  it('deleteWorkOrderChecklist filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

    await repository.deleteWorkOrderChecklist(tenantId, 'wc-1');

    const query = mockFrom.mock.results[0].value;
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('id', 'wc-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });
});

describe('OperacoesRepository — WorkOrderMaterials', () => {
  it('findWorkOrderMaterials consulta work_order_materials por tenant', async () => {
    const { repository, mockFrom } = mockRepo();
    const rows: WorkOrderMaterial[] = [
      {
        id: 'wm-1', tenant_id: tenantId, work_order_id: 'wo-1', product_id: 'prod-1',
        stock_lot_id: null, planned_quantity: 10, used_quantity: 5, returned_quantity: 0,
        unit_cost: 25.5, notes: null, created_at: '2024-01-01', updated_at: '2024-01-01',
      },
    ];
    mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

    const result = await repository.findWorkOrderMaterials(tenantId);

    expect(mockFrom).toHaveBeenCalledWith('work_order_materials');
    expect(result).toHaveLength(1);
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });

  it('createWorkOrderMaterial insere com tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    const created: WorkOrderMaterial = {
      id: 'wm-new', tenant_id: tenantId, work_order_id: 'wo-1', product_id: 'prod-1',
      stock_lot_id: null, planned_quantity: 10, used_quantity: 0, returned_quantity: 0,
      unit_cost: null, notes: null, created_at: '2024-01-02', updated_at: '2024-01-02',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: created, error: null }));

    const input: WorkOrderMaterialCreateInput = {
      tenant_id: tenantId, work_order_id: 'wo-1', product_id: 'prod-1', planned_quantity: 10,
    };
    const result = await repository.createWorkOrderMaterial(tenantId, input);

    expect(result.planned_quantity).toBe(10);
    const insertCall = mockFrom.mock.results[0].value;
    expect(insertCall.insert).toHaveBeenCalledWith(
      expect.objectContaining({ product_id: 'prod-1', tenant_id: tenantId }),
    );
  });

  it('updateWorkOrderMaterial filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({
      data: { id: 'wm-1', used_quantity: 5 } as WorkOrderMaterial, error: null,
    }));

    await repository.updateWorkOrderMaterial(tenantId, 'wm-1', { used_quantity: 5 });

    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('id', 'wm-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.update).toHaveBeenCalledWith({ used_quantity: 5 });
  });

  it('deleteWorkOrderMaterial filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

    await repository.deleteWorkOrderMaterial(tenantId, 'wm-1');

    const query = mockFrom.mock.results[0].value;
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('id', 'wm-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });
});

describe('OperacoesRepository — WorkOrderOccurrences', () => {
  it('findWorkOrderOccurrences consulta work_order_occurrences por tenant', async () => {
    const { repository, mockFrom } = mockRepo();
    const rows: WorkOrderOccurrence[] = [
      {
        id: 'woe-1', tenant_id: tenantId, work_order_id: 'wo-1', occurrence_type: 'atraso',
        description: 'Chegada atrasada', severity: 'medium', reported_by: 'emp-1',
        resolved_by: null, resolved_at: null, notes: null, created_at: '2024-01-01', updated_at: '2024-01-01',
      },
    ];
    mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

    const result = await repository.findWorkOrderOccurrences(tenantId);

    expect(mockFrom).toHaveBeenCalledWith('work_order_occurrences');
    expect(result).toHaveLength(1);
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });

  it('createWorkOrderOccurrence insere com tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    const created: WorkOrderOccurrence = {
      id: 'woe-new', tenant_id: tenantId, work_order_id: 'wo-1', occurrence_type: 'quebra',
      description: 'Peça quebrada', severity: 'high', reported_by: 'emp-1',
      resolved_by: null, resolved_at: null, notes: null, created_at: '2024-01-02', updated_at: '2024-01-02',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: created, error: null }));

    const input: WorkOrderOccurrenceCreateInput = {
      tenant_id: tenantId, work_order_id: 'wo-1', occurrence_type: 'quebra',
      description: 'Peça quebrada', severity: 'high',
    };
    const result = await repository.createWorkOrderOccurrence(tenantId, input);

    expect(result.severity).toBe('high');
    const insertCall = mockFrom.mock.results[0].value;
    expect(insertCall.insert).toHaveBeenCalledWith(
      expect.objectContaining({ occurrence_type: 'quebra', tenant_id: tenantId }),
    );
  });

  it('updateWorkOrderOccurrence filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({
      data: { id: 'woe-1', severity: 'critical' } as WorkOrderOccurrence, error: null,
    }));

    await repository.updateWorkOrderOccurrence(tenantId, 'woe-1', { severity: 'critical' });

    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('id', 'woe-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.update).toHaveBeenCalledWith({ severity: 'critical' });
  });

  it('deleteWorkOrderOccurrence filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

    await repository.deleteWorkOrderOccurrence(tenantId, 'woe-1');

    const query = mockFrom.mock.results[0].value;
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('id', 'woe-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });
});

describe('OperacoesRepository — WorkOrderAcceptances', () => {
  it('findWorkOrderAcceptances consulta work_order_acceptances por tenant', async () => {
    const { repository, mockFrom } = mockRepo();
    const rows: WorkOrderAcceptance[] = [
      {
        id: 'wa-1', tenant_id: tenantId, work_order_id: 'wo-1', customer_id: 'cust-1',
        approved_by: null, status: 'pending', approved_at: null, rejected_at: null,
        comments: null, signature_document_id: null, created_at: '2024-01-01', updated_at: '2024-01-01',
      },
    ];
    mockFrom.mockReturnValueOnce(createThenable({ data: rows, error: null }));

    const result = await repository.findWorkOrderAcceptances(tenantId);

    expect(mockFrom).toHaveBeenCalledWith('work_order_acceptances');
    expect(result).toHaveLength(1);
    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });

  it('createWorkOrderAcceptance insere com tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    const created: WorkOrderAcceptance = {
      id: 'wa-new', tenant_id: tenantId, work_order_id: 'wo-1', customer_id: 'cust-1',
      approved_by: null, status: 'pending', approved_at: null, rejected_at: null,
      comments: null, signature_document_id: null, created_at: '2024-01-02', updated_at: '2024-01-02',
    };
    mockFrom.mockReturnValueOnce(createThenable({ data: created, error: null }));

    const input: WorkOrderAcceptanceCreateInput = {
      tenant_id: tenantId, work_order_id: 'wo-1', customer_id: 'cust-1', status: 'pending',
    };
    const result = await repository.createWorkOrderAcceptance(tenantId, input);

    expect(result.status).toBe('pending');
    const insertCall = mockFrom.mock.results[0].value;
    expect(insertCall.insert).toHaveBeenCalledWith(
      expect.objectContaining({ work_order_id: 'wo-1', tenant_id: tenantId }),
    );
  });

  it('updateWorkOrderAcceptance filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({
      data: { id: 'wa-1', status: 'approved' } as WorkOrderAcceptance, error: null,
    }));

    await repository.updateWorkOrderAcceptance(tenantId, 'wa-1', { status: 'approved' });

    const query = mockFrom.mock.results[0].value;
    expect(query.eq).toHaveBeenCalledWith('id', 'wa-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
    expect(query.update).toHaveBeenCalledWith({ status: 'approved' });
  });

  it('deleteWorkOrderAcceptance filtra por id e tenant_id', async () => {
    const { repository, mockFrom } = mockRepo();
    mockFrom.mockReturnValueOnce(createThenable({ data: null, error: null }));

    await repository.deleteWorkOrderAcceptance(tenantId, 'wa-1');

    const query = mockFrom.mock.results[0].value;
    expect(query.delete).toHaveBeenCalled();
    expect(query.eq).toHaveBeenCalledWith('id', 'wa-1');
    expect(query.eq).toHaveBeenCalledWith('tenant_id', tenantId);
  });

  it('retorna erro quando supabase nao configurado', async () => {
    const repository = new OperacoesRepository(null as any);

    await expect(
      repository.createWorkOrder(tenantId, { title: 'X', status: 'pending', priority: 'normal' } as any),
    ).rejects.toThrow(/Supabase não configurado/);
  });
});
