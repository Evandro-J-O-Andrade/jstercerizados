import { getSupabaseClient } from '@/lib/supabase';

export interface PendingStorageObject {
  name: string;
  bucketId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string | null;
  publicUrl: string;
}

export interface MidasCatalogInput {
  storagePath: string;
  tenantId: string;
  entityType: 'company' | 'job' | 'service';
  entityId: string;
  purpose: string;
  altText: string;
  title?: string;
  description?: string;
  isPrimary?: boolean;
}

function client() {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase não configurado.');
  return supabase;
}

export const midasReconciliationRepository = {
  async listPending(): Promise<PendingStorageObject[]> {
    const { data, error } = await client().functions.invoke('media-reconcile', {
      body: { action: 'list_unregistered' },
    });
    if (error || data?.ok !== true)
      throw new Error(
        data?.error ??
          error?.message ??
          'Não foi possível carregar pendências MIDAS.',
      );
    return Array.isArray(data.objects)
      ? (data.objects as PendingStorageObject[])
      : [];
  },

  async catalog(input: MidasCatalogInput) {
    const { data, error } = await client().functions.invoke('media-reconcile', {
      body: { action: 'catalog', bucketId: 'public-media', ...input },
    });
    if (error || data?.ok !== true)
      throw new Error(
        data?.error ?? error?.message ?? 'Não foi possível catalogar a mídia.',
      );
    return data;
  },
};
