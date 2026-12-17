import { SupabaseRepository } from './supabase.repository';
import type { RoleAssignment } from '@/types/auth';

export interface TenantAdministrator {
  assignment_id?: string;
  person_id: string;
  full_name: string | null;
  email: string | null;
  person_status: string | null;
  role_name: string;
  role_scope: 'global' | 'tenant' | null;
  assignment_tenant_id: string | null;
  assignment_expires_at: string | null;
  membership_status: string | null;
}

export interface RoleAssignmentHistoryEntry {
  assignment_id: string;
  tenant_id: string | null;
  person_id: string;
  role_id: string;
  action: string;
  actor_person_id: string;
  previous_expires_at: string | null;
  new_expires_at: string | null;
  created_at: string;
}

export interface RoleAssignmentCreateInput {
  person_id: string;
  role_id: string;
  tenant_id?: string | null;
  assigned_by?: string | null;
  expires_at?: string | null;
}

export interface RoleAssignmentUpdateInput {
  role_id?: string;
  tenant_id?: string | null;
  expires_at?: string | null;
}

export class RoleAssignmentRepository extends SupabaseRepository {
  async findByPerson(personId: string): Promise<RoleAssignment[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('role_assignments')
      .select('*')
      .eq('person_id', personId)
      .order('assigned_at', { ascending: false });

    if (error) throw error;
    return (data || []) as RoleAssignment[];
  }

  async listTenantAdministrators(
    tenantId: string,
  ): Promise<{ data: TenantAdministrator[]; error: Error | null }> {
    if (!this.supabase)
      return { data: [], error: new Error('Supabase não configurado') };
    const { data, error } = await this.supabase.rpc(
      'list_tenant_administrators',
      {
        p_tenant_id: tenantId,
      },
    );
    return {
      data: (data || []) as TenantAdministrator[],
      error: error ? new Error(error.message) : null,
    };
  }

  async assignTenantRole(input: {
    tenantId: string;
    personId: string;
    roleId: string;
    expiresAt?: string | null;
  }): Promise<{ assignmentId: string | null; error: Error | null }> {
    if (!this.supabase)
      return {
        assignmentId: null,
        error: new Error('Supabase não configurado'),
      };
    const { data, error } = await this.supabase.rpc('assign_tenant_role', {
      p_tenant_id: input.tenantId,
      p_person_id: input.personId,
      p_role_id: input.roleId,
      p_expires_at: input.expiresAt ?? null,
    });
    return {
      assignmentId: (data as string | null) ?? null,
      error: error ? new Error(error.message) : null,
    };
  }

  async revokeTenantRole(assignmentId: string): Promise<Error | null> {
    if (!this.supabase) return new Error('Supabase não configurado');
    const { error } = await this.supabase.rpc('revoke_tenant_role', {
      p_assignment_id: assignmentId,
    });
    return error ? new Error(error.message) : null;
  }

  async listRoleAssignmentHistory(
    assignmentId: string,
  ): Promise<{ data: RoleAssignmentHistoryEntry[]; error: Error | null }> {
    if (!this.supabase)
      return { data: [], error: new Error('Supabase não configurado') };
    const { data, error } = await this.supabase.rpc(
      'list_role_assignment_history',
      {
        p_assignment_id: assignmentId,
      },
    );
    return {
      data: (data || []) as RoleAssignmentHistoryEntry[],
      error: error ? new Error(error.message) : null,
    };
  }

  async inviteTenantMember(input: {
    tenantId: string;
    personId: string;
    roleId: string;
    expiresAt?: string | null;
  }): Promise<{
    membershipStatus: string | null;
    assignmentId: string | null;
    error: Error | null;
  }> {
    if (!this.supabase)
      return {
        membershipStatus: null,
        assignmentId: null,
        error: new Error('Supabase não configurado'),
      };
    const { data, error } = await this.supabase.rpc('invite_tenant_member', {
      p_tenant_id: input.tenantId,
      p_person_id: input.personId,
      p_role_id: input.roleId,
      p_expires_at: input.expiresAt ?? null,
    });
    const row = Array.isArray(data) ? data[0] : data;
    return {
      membershipStatus: row?.membership_status ?? null,
      assignmentId: row?.assignment_id ?? null,
      error: error ? new Error(error.message) : null,
    };
  }

  async updateTenantMemberProfile(
    tenantId: string,
    personId: string,
    fullName: string,
  ): Promise<Error | null> {
    if (!this.supabase) return new Error('Supabase não configurado');
    const { error } = await this.supabase.rpc('update_tenant_member_profile', {
      p_tenant_id: tenantId,
      p_person_id: personId,
      p_full_name: fullName,
    });
    return error ? new Error(error.message) : null;
  }

  async findAll(_tenantId?: string): Promise<RoleAssignment[]> {
    if (!this.supabase) return [];
    const { data, error } = await this.supabase
      .from('role_assignments')
      .select('*')
      .order('assigned_at', { ascending: false });

    if (error) throw error;
    return (data || []) as RoleAssignment[];
  }

  async assign(input: RoleAssignmentCreateInput): Promise<RoleAssignment> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { data, error } = await this.supabase
      .from('role_assignments')
      .insert({
        person_id: input.person_id,
        role_id: input.role_id,
        tenant_id: input.tenant_id ?? null,
        assigned_by: input.assigned_by ?? null,
        expires_at: input.expires_at ?? null,
      })
      .select('*')
      .single();

    if (error) throw error;
    return data as RoleAssignment;
  }

  async remove(personId: string, roleId: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { error } = await this.supabase
      .from('role_assignments')
      .delete()
      .eq('person_id', personId)
      .eq('role_id', roleId);

    if (error) throw error;
  }

  async removeById(id: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { error } = await this.supabase
      .from('role_assignments')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  async update(
    id: string,
    input: RoleAssignmentUpdateInput,
  ): Promise<RoleAssignment> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { data, error } = await this.supabase
      .from('role_assignments')
      .update({
        ...(input.role_id !== undefined && { role_id: input.role_id }),
        ...(input.tenant_id !== undefined && { tenant_id: input.tenant_id }),
        ...(input.expires_at !== undefined && { expires_at: input.expires_at }),
      })
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return data as RoleAssignment;
  }
}

export const roleAssignmentRepository = new RoleAssignmentRepository();
