export type MediaPurpose =
  'logo' | 'hero' | 'gallery' | 'card' | 'avatar' | 'banner' | 'cover' | 'cv';

export interface MediaAsset {
  id: string;
  bucket_id: string;
  storage_path: string;
  file_url: string;
  file_name: string;
  mime_type: string;
  width: number | null;
  height: number | null;
  is_primary: boolean;
  sort_order: number;
  alt_text: string | null;
  created_at: string;
  metadata?: Record<string, unknown>;
}

export interface PendingMediaAsset {
  file: File;
  purpose: MediaPurpose;
  previewUrl: string;
}

export interface MediaUploaderProps {
  /** Tipo de entidade. O contrato novo foca em 'company', mas mantemos compatibilidade. */
  entityType:
    'company' | 'service' | 'partner' | 'supplier' | 'job' | 'candidate';
  /** null = entidade ainda não persistida (cadastro em andamento). */
  entityId?: string | null;
  purpose: MediaPurpose;
  existingAssets?: MediaAsset[];
  maxFiles?: number;
  disabled?: boolean;
  accept?: string;
  maxSizeMB?: number;
  showPreview?: boolean;
  className?: string;
  tenantId?: string;
  altText?: string | null;
  title?: string | null;
  description?: string | null;
  /** Dispara quando a seleção pendente muda (apenas quando entityId é null). */
  onPendingAssetsChange?: (assets: PendingMediaAsset[]) => void;
  /** Dispara após upload/associação bem-sucedida (novo contrato). */
  onUploaded?: (assets: MediaAsset[]) => void;
  /** @deprecated Use onUploaded. Mantido para compatibilidade. */
  onUploadComplete?: (asset: MediaAsset) => void;
  /** @deprecated Mantido para compatibilidade. */
  onError?: (error: Error) => void;
  /** @deprecated Mantido para compatibilidade. */
  onDelete?: (assetId: string) => void;
  /** @deprecated Mantido para compatibilidade. */
  multiple?: boolean;
}
