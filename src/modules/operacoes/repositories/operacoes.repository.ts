import { SupabaseRepository } from '@/repositories/supabase.repository';
import type { WorkOrder, WorkOrderAssignment, WorkOrderChecklist, WorkOrderChecklistCreateInput, WorkOrderMaterial, WorkOrderMaterialCreateInput, WorkOrderOccurrence, WorkOrderOccurrenceCreateInput, WorkOrderAcceptance, WorkOrderAcceptanceCreateInput } from '@/types/domain/service';

export class OperacoesRepository extends SupabaseRepository {
  async findWorkOrders(tenantId: string): Promise<WorkOrder[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('work_orders')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return (data || []) as WorkOrder[];
  }

  async createWorkOrder(
    tenantId: string,
    input: Omit<WorkOrder, 'id' | 'tenant_id' | 'created_at' | 'updated_at'>,
  ): Promise<WorkOrder> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_orders')
      .insert({ ...input, tenant_id: tenantId })
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrder;
  }

  async updateWorkOrder(
    tenantId: string,
    id: string,
    input: Partial<WorkOrder>,
  ): Promise<WorkOrder> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_orders')
      .update(input)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrder;
  }

  async deleteWorkOrder(tenantId: string, id: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { error } = await this.supabase
      .from('work_orders')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
  }

  async findWorkOrderAssignments(
    tenantId: string,
    workOrderId: string,
  ): Promise<WorkOrderAssignment[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('work_order_assignments')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('work_order_id', workOrderId)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return (data || []) as WorkOrderAssignment[];
  }

  async createWorkOrderAssignment(
    tenantId: string,
    input: Omit<WorkOrderAssignment, 'id' | 'tenant_id' | 'created_at'>,
  ): Promise<WorkOrderAssignment> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_assignments')
      .insert({ ...input, tenant_id: tenantId })
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderAssignment;
  }

  async updateWorkOrderAssignment(
    tenantId: string,
    id: string,
    input: Partial<WorkOrderAssignment>,
  ): Promise<WorkOrderAssignment> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_assignments')
      .update(input)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderAssignment;
  }

  async deleteWorkOrderAssignment(
    tenantId: string,
    id: string,
  ): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { error } = await this.supabase
      .from('work_order_assignments')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
  }

  async findWorkOrderChecklists(
    tenantId: string,
    workOrderId?: string,
  ): Promise<WorkOrderChecklist[]> {
    if (!this.supabase) return [];
    let query = this.supabase
      .from('work_order_checklists')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    if (workOrderId) {
      query = query.eq('work_order_id', workOrderId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as WorkOrderChecklist[];
  }

  async createWorkOrderChecklist(
    tenantId: string,
    input: WorkOrderChecklistCreateInput,
  ): Promise<WorkOrderChecklist> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_checklists')
      .insert({ ...input, tenant_id: tenantId })
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderChecklist;
  }

  async updateWorkOrderChecklist(
    tenantId: string,
    id: string,
    input: Partial<WorkOrderChecklist>,
  ): Promise<WorkOrderChecklist> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_checklists')
      .update(input)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderChecklist;
  }

  async deleteWorkOrderChecklist(tenantId: string, id: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { error } = await this.supabase
      .from('work_order_checklists')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
  }

  async findWorkOrderMaterials(
    tenantId: string,
    workOrderId?: string,
  ): Promise<WorkOrderMaterial[]> {
    if (!this.supabase) return [];
    let query = this.supabase
      .from('work_order_materials')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    if (workOrderId) {
      query = query.eq('work_order_id', workOrderId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as WorkOrderMaterial[];
  }

  async createWorkOrderMaterial(
    tenantId: string,
    input: WorkOrderMaterialCreateInput,
  ): Promise<WorkOrderMaterial> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_materials')
      .insert({ ...input, tenant_id: tenantId })
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderMaterial;
  }

  async updateWorkOrderMaterial(
    tenantId: string,
    id: string,
    input: Partial<WorkOrderMaterial>,
  ): Promise<WorkOrderMaterial> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_materials')
      .update(input)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderMaterial;
  }

  async deleteWorkOrderMaterial(tenantId: string, id: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { error } = await this.supabase
      .from('work_order_materials')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
  }

  async findWorkOrderOccurrences(
    tenantId: string,
    workOrderId?: string,
  ): Promise<WorkOrderOccurrence[]> {
    if (!this.supabase) return [];
    let query = this.supabase
      .from('work_order_occurrences')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    if (workOrderId) {
      query = query.eq('work_order_id', workOrderId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as WorkOrderOccurrence[];
  }

  async createWorkOrderOccurrence(
    tenantId: string,
    input: WorkOrderOccurrenceCreateInput,
  ): Promise<WorkOrderOccurrence> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_occurrences')
      .insert({ ...input, tenant_id: tenantId })
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderOccurrence;
  }

  async updateWorkOrderOccurrence(
    tenantId: string,
    id: string,
    input: Partial<WorkOrderOccurrence>,
  ): Promise<WorkOrderOccurrence> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_occurrences')
      .update(input)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderOccurrence;
  }

  async deleteWorkOrderOccurrence(tenantId: string, id: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { error } = await this.supabase
      .from('work_order_occurrences')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
  }

  async findWorkOrderAcceptances(
    tenantId: string,
    workOrderId?: string,
  ): Promise<WorkOrderAcceptance[]> {
    if (!this.supabase) return [];
    let query = this.supabase
      .from('work_order_acceptances')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });
    if (workOrderId) {
      query = query.eq('work_order_id', workOrderId);
    }
    const { data, error } = await query;
    if (error) throw error;
    return (data || []) as WorkOrderAcceptance[];
  }

  async createWorkOrderAcceptance(
    tenantId: string,
    input: WorkOrderAcceptanceCreateInput,
  ): Promise<WorkOrderAcceptance> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_acceptances')
      .insert({ ...input, tenant_id: tenantId })
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderAcceptance;
  }

  async updateWorkOrderAcceptance(
    tenantId: string,
    id: string,
    input: Partial<WorkOrderAcceptance>,
  ): Promise<WorkOrderAcceptance> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { data, error } = await this.supabase
      .from('work_order_acceptances')
      .update(input)
      .eq('id', id)
      .eq('tenant_id', tenantId)
      .select()
      .single();
    if (error) throw error;
    return data as WorkOrderAcceptance;
  }

  async deleteWorkOrderAcceptance(tenantId: string, id: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    const { error } = await this.supabase
      .from('work_order_acceptances')
      .delete()
      .eq('id', id)
      .eq('tenant_id', tenantId);
    if (error) throw error;
  }
}

export const operacoesRepository = new OperacoesRepository();
