import { getSupabaseClient } from '@/lib/supabase';

export interface PublicContactChannel {
  departmentKey: string;
  address: string;
  purpose: string;
}

export class ContactChannelsRepository {
  private readonly supabase: ReturnType<typeof getSupabaseClient> | null;

  constructor(supabase = getSupabaseClient()) {
    this.supabase = supabase;
  }

  async listPublic(): Promise<PublicContactChannel[]> {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('public_tenant_contact_channels_v1')
      .select('department_key,address,purpose')
      .order('department_key', { ascending: true });

    if (error) throw error;
    return (data ?? []).map((row) => ({
      departmentKey: String(row.department_key ?? ''),
      address: String(row.address ?? ''),
      purpose: String(row.purpose ?? ''),
    }));
  }
}

export const contactChannelsRepository = new ContactChannelsRepository();
