import { SupabaseRepository } from './supabase.repository';
import type { Database } from '@/types/database';
import type {
  MediaAsset,
  PendingMediaAsset,
  MediaPurpose,
} from '@/components/media/MediaUploader.types';

type MediaAssetsRow = Database['public']['Tables']['media_assets']['Row'];

export type MediaEntityType =
  | 'company'
  | 'service'
  | 'partner'
  | 'supplier'
  | 'job'
  | 'blog_post'
  | 'page'
  | 'avatar'
  | 'document'
  | 'ava'
  | 'candidate_document'
  | 'employee_document';

export class MediaAssetsRepository extends SupabaseRepository {
  private mapRow(row: MediaAssetsRow): MediaAsset {
    return {
      id: row.id,
      bucket_id: row.bucket_id,
      storage_path: row.storage_path,
      file_url: row.file_url,
      file_name: row.file_name,
      mime_type: row.mime_type,
      width: row.width,
      height: row.height,
      is_primary: row.is_primary,
      sort_order: row.sort_order,
      alt_text: row.alt_text,
      created_at: row.created_at,
      metadata: row.metadata as Record<string, unknown> | undefined,
    };
  }

  /**
   * Busca assets por entidade e finalidade (purpose).
   * A finalidade é armazenada em metadata.purpose (JSONB), não em coluna dedicada.
   */
  async findByEntity(
    tenantId: string,
    entityType: MediaEntityType,
    entityId: string,
    purpose?: MediaPurpose,
  ): Promise<MediaAsset[]> {
    if (!this.supabase) return [];

    let query = this.supabase
      .from('media_assets')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .order('sort_order', { ascending: true });

    if (purpose) {
      // Filtrar por metadata->>'purpose' (JSONB)
      query = query.eq("metadata->>'purpose'", purpose);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data || []).map(this.mapRow);
  }

  async findAllByEntity(
    tenantId: string,
    entityType: MediaEntityType,
    entityId: string,
  ): Promise<MediaAsset[]> {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('media_assets')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(this.mapRow);
  }

  async findAllByEntityType(
    tenantId: string,
    entityType: MediaEntityType,
  ): Promise<MediaAsset[]> {
    if (!this.supabase) return [];

    const { data, error } = await this.supabase
      .from('media_assets')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('entity_type', entityType)
      .order('sort_order', { ascending: true });

    if (error) throw error;
    return (data || []).map(this.mapRow);
  }

  /** Lista todos os ativos do tenant atual, mantendo o escopo explícito. */
  async findAllByTenant(tenantId: string): Promise<MediaAsset[]> {
    if (!this.supabase || !tenantId) return [];

    const { data, error } = await this.supabase
      .from('media_assets')
      .select('*')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data || []).map(this.mapRow);
  }

  async findPrimary(
    tenantId: string,
    entityType: MediaEntityType,
    entityId: string,
  ): Promise<MediaAsset | null> {
    if (!this.supabase) return null;

    const { data, error } = await this.supabase
      .from('media_assets')
      .select('*')
      .eq('tenant_id', tenantId)
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .eq('is_primary', true)
      .maybeSingle();

    if (error) throw error;
    return data ? this.mapRow(data) : null;
  }

  async updateSortOrder(
    tenantId: string,
    assetId: string,
    sortOrder: number,
  ): Promise<MediaAsset> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { data, error } = await this.supabase
      .from('media_assets')
      .update({ sort_order: sortOrder })
      .eq('id', assetId)
      .eq('tenant_id', tenantId)
      .select('*')
      .single();

    if (error) throw error;
    return this.mapRow(data);
  }

  async setPrimary(
    tenantId: string,
    entityType: MediaEntityType,
    entityId: string,
    assetId: string,
  ): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    // First, unset current primary
    await this.supabase
      .from('media_assets')
      .update({ is_primary: false })
      .eq('tenant_id', tenantId)
      .eq('entity_type', entityType)
      .eq('entity_id', entityId)
      .eq('is_primary', true);

    // Then set new primary
    const { error } = await this.supabase
      .from('media_assets')
      .update({ is_primary: true })
      .eq('id', assetId)
      .eq('tenant_id', tenantId);

    if (error) throw error;
  }

  async archive(tenantId: string, assetId: string): Promise<MediaAsset> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { data, error } = await this.supabase
      .from('media_assets')
      .update({ metadata: { archived: true } })
      .eq('id', assetId)
      .eq('tenant_id', tenantId)
      .select('*')
      .single();

    if (error) throw error;
    return this.mapRow(data);
  }

  async delete(tenantId: string, assetId: string): Promise<void> {
    if (!this.supabase) throw new Error('Supabase não configurado');

    const { error } = await this.supabase
      .from('media_assets')
      .delete()
      .eq('id', assetId)
      .eq('tenant_id', tenantId);

    if (error) throw error;
  }

  /**
   * Associa assets pendentes (selecionados durante cadastro, entityId=null) a uma entidade recém-criada.
   * Faz upload de cada arquivo e cria o registro no media_assets.
   * Se algum upload falhar, os anteriores NÃO são revertidos automaticamente (o chamador decide).
   */
  async attachPending(
    tenantId: string,
    entityType: MediaEntityType,
    entityId: string,
    pending: PendingMediaAsset[],
  ): Promise<MediaAsset[]> {
    if (!this.supabase) throw new Error('Supabase não configurado');
    if (pending.length === 0) return [];

    const uploadedAssets: MediaAsset[] = [];

    for (const pendingAsset of pending) {
      const { file, purpose } = pendingAsset;

      // Qualquer formato é aceito; o único critério é o tamanho.
      const maxSize = 50 * 1024 * 1024; // 50 MB
      if (file.size > maxSize) {
        throw new Error(`Arquivo ${file.name}: muito grande. Máximo 50 MB.`);
      }

      // Upload via edge function media-upload
      const formData = new FormData();
      formData.append('file', file);
      formData.append('entity_type', entityType);
      formData.append('entity_id', entityId);
      formData.append('purpose', purpose);
      formData.append('tenant_id', tenantId);

      const { data, error } = await this.supabase!.functions.invoke(
        'media-upload',
        {
          body: formData,
          method: 'POST',
        },
      );

      if (error) {
        throw new Error(`Upload falhou para ${file.name}: ${error.message}`);
      }

      if (!data?.success || !data.asset) {
        throw new Error(
          `Resposta inválida do servidor para ${file.name}: ${data?.error}`,
        );
      }

      uploadedAssets.push(this.mapRow(data.asset as MediaAssetsRow));
    }

    // Revogar preview URLs após upload bem-sucedido
    for (const pendingAsset of pending) {
      URL.revokeObjectURL(pendingAsset.previewUrl);
    }

    return uploadedAssets;
  }
}

export const mediaAssetsRepository = new MediaAssetsRepository();
