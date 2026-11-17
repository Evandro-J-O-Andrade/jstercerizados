import { useState, useCallback } from 'react';
import { getSupabaseClient } from '@/lib/supabase';
import type { MediaUploaderProps } from '@/components/media/MediaUploader.types';

interface UploadProgress {
  [fileName: string]: number;
}

interface UploadError {
  [fileName: string]: string;
}

interface UseMediaUploadResult {
  uploading: boolean;
  progress: UploadProgress;
  errors: UploadError;
  uploadFile: (file: File, tenantId?: string) => Promise<void>;
  deleteAsset: (assetId: string, tenantId?: string) => Promise<void>;
  setPrimaryAsset: (assetId: string, tenantId?: string) => Promise<void>;
  reorderAssets: (
    assetId: string,
    newSortOrder: number,
    tenantId?: string,
  ) => Promise<void>;
}

async function invokeMediaAdmin(
  action: 'archive' | 'set_primary' | 'reorder' | 'delete',
  props: MediaUploaderProps,
  mediaId: string,
  sortOrder?: number,
  tenantId?: string,
): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) throw new Error('Supabase não configurado.');

  const { data, error } = await supabase.functions.invoke('media-admin', {
    body: {
      action,
      media_id: mediaId,
      entity_type: props.entityType,
      entity_id: props.entityId,
      sort_order: sortOrder,
      tenant_id: tenantId, // Enviar tenantId explícito se disponível
    },
    method: 'POST',
  });

  if (error) {
    throw new Error(error.message || `Erro na operação ${action}`);
  }

  if (!data?.success) {
    throw new Error(data?.error || `Falha na operação ${action}`);
  }
}

export function useMediaUpload(
  props: MediaUploaderProps,
): UseMediaUploadResult {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<UploadProgress>({});
  const [errors, setErrors] = useState<UploadError>({});

  const validateFile = useCallback(
    (file: File): string | null => {
      // Qualquer formato é aceito; o único critério é o tamanho.
      const maxSize = (props.maxSizeMB ?? 10) * 1024 * 1024;
      if (file.size > maxSize) {
        return `Arquivo muito grande. Máximo ${props.maxSizeMB ?? 10} MB.`;
      }
      return null;
    },
    [props.maxSizeMB],
  );

  const uploadFile = useCallback(
    async (file: File, tenantId?: string) => {
      const validationError = validateFile(file);
      if (validationError) {
        setErrors((e) => ({ ...e, [file.name]: validationError }));
        props.onError?.(new Error(validationError));
        throw new Error(validationError);
      }

      if (!props.entityId) {
        const msg = 'Entidade não definida para upload.';
        setErrors((e) => ({ ...e, [file.name]: msg }));
        props.onError?.(new Error(msg));
        throw new Error(msg);
      }

      setUploading(true);
      setProgress((p) => ({ ...p, [file.name]: 0 }));
      setErrors((e) => {
        const n = { ...e };
        delete n[file.name];
        return n;
      });

      try {
        const supabase = getSupabaseClient();
        if (!supabase) throw new Error('Supabase não configurado.');

        const formData = new FormData();
        formData.append('file', file);
        formData.append('entity_type', props.entityType);
        formData.append('entity_id', props.entityId);
        formData.append('purpose', props.purpose);
        if (tenantId) {
          formData.append('tenant_id', tenantId);
        }
        if (props.altText) formData.append('alt_text', props.altText);
        if (props.title) formData.append('title', props.title);
        if (props.description)
          formData.append('description', props.description);

        const { data, error } = await supabase.functions.invoke(
          'media-upload',
          {
            body: formData,
            method: 'POST',
          },
        );

        setProgress((p) => ({ ...p, [file.name]: 100 }));

        if (error) {
          throw new Error(error.message || 'Erro no upload');
        }

        if (!data?.success || !data.asset) {
          throw new Error(data?.error || 'Resposta inválida do servidor');
        }

        props.onUploadComplete?.(data.asset);
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Erro desconhecido';
        setErrors((e) => ({ ...e, [file.name]: message }));
        props.onError?.(err instanceof Error ? err : new Error(message));
        throw err instanceof Error ? err : new Error(message);
      } finally {
        setUploading(false);
        setProgress((p) => {
          const n = { ...p };
          delete n[file.name];
          return n;
        });
      }
    },
    [props, validateFile],
  );

  const deleteAsset = useCallback(
    async (assetId: string, tenantId?: string) => {
      // Exclusão real: media-admin remove o objeto do Storage (service_role) e só
      // então apaga o registro. Não há fallback via client porque as policies de
      // storage bloqueiam remove para buckets gerenciados por service_role, e apagar
      // apenas a linha deixaria arquivo órfão sem qualquer sinalização.
      await invokeMediaAdmin('delete', props, assetId, undefined, tenantId);
      props.onDelete?.(assetId);
    },
    [props],
  );

  const setPrimaryAsset = useCallback(
    async (assetId: string, tenantId?: string) => {
      try {
        await invokeMediaAdmin(
          'set_primary',
          props,
          assetId,
          undefined,
          tenantId,
        );
      } catch (adminError) {
        console.warn(
          '[useMediaUpload] media-admin set_primary falhou, tentando RPC direto:',
          adminError,
        );
        // Fallback: chamar RPC set_primary_media diretamente
        const supabase = getSupabaseClient();
        if (!supabase) throw new Error('Supabase não configurado.');

        const { error } = await supabase.rpc('set_primary_media', {
          p_entity_type: props.entityType,
          p_entity_id: props.entityId,
          p_media_id: assetId,
        });

        if (error) {
          throw new Error(`Falha ao definir como principal: ${error.message}`);
        }
      }
    },
    [props],
  );

  const reorderAssets = useCallback(
    async (assetId: string, newSortOrder: number, tenantId?: string) => {
      try {
        await invokeMediaAdmin(
          'reorder',
          props,
          assetId,
          newSortOrder,
          tenantId,
        );
      } catch (adminError) {
        console.warn(
          '[useMediaUpload] media-admin reorder falhou, tentando update direto:',
          adminError,
        );
        // Fallback: update direto no media_assets
        const supabase = getSupabaseClient();
        if (!supabase) throw new Error('Supabase não configurado.');

        const { error } = await supabase
          .from('media_assets')
          .update({ sort_order: newSortOrder })
          .eq('id', assetId);

        if (error) {
          throw new Error(`Falha ao reordenar: ${error.message}`);
        }
      }
    },
    [props],
  );

  return {
    uploading,
    progress,
    errors,
    uploadFile,
    deleteAsset,
    setPrimaryAsset,
    reorderAssets,
  };
}
