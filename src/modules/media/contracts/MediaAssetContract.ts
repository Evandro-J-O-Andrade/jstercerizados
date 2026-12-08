/**
 * MediaAssetContract — Contrato do ativo
 *
 * Define a representação lógica de um ativo de mídia, independente do local
 * onde é consumido. A classificação de acesso é validada no backend.
 */

export type MediaVisibility = 'public' | 'private' | 'internal';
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
  | 'candidate'
  | 'person';

export type MediaPurpose =
  | 'logo'
  | 'hero'
  | 'card'
  | 'gallery'
  | 'cover'
  | 'avatar'
  | 'cv'
  | 'workplace'
  | 'banner';

export interface MediaAssetContract {
  id: string;
  tenantId: string;
  entityType: MediaEntityType;
  entityId: string;
  purpose: MediaPurpose;
  bucketId: string;
  storagePath: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  fileSize: number | null;
  fileHash: string | null;
  width: number | null;
  height: number | null;
  visibility: MediaVisibility;
  isPrimary: boolean;
  sortOrder: number;
  altText: string | null;
  title: string | null;
  description: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string | null;
}

export interface MediaAssetEditorialMetadata {
  purpose?: MediaPurpose | string;
  originalName?: string;
  sha256?: string;
  provenance?: string;
  rightsStatus?: 'verified' | 'pending' | 'restricted';
  decorative?: boolean;
}

export type MediaObjectFit =
  'cover' | 'contain' | 'fill' | 'none' | 'scale-down';

export interface MediaAssetPresentationMetadata {
  /** Proporção declarada para o consumidor visual, por exemplo `4:3` ou `16:9`. */
  aspectRatio?: string;
  focalPoint?: { x: number; y: number };
  objectFit?: MediaObjectFit;
  objectPosition?: string;
  caption?: string;
  audioDescription?: string;
  responsiveVariants?: Array<{
    src: string;
    width?: number;
    height?: number;
    media?: string;
  }>;
}

/**
 * Lê a apresentação visual opcional do JSONB sem exigir novas colunas ou
 * migration. Valores inválidos são descartados para que o consumidor possa
 * aplicar seu padrão seguro.
 */
export function getMediaPresentationMetadata(
  asset: Pick<MediaAssetContract, 'metadata'>,
): MediaAssetPresentationMetadata {
  const metadata = asset.metadata ?? {};
  const focalPoint = metadata.focalPoint;
  const variants = metadata.responsiveVariants;
  const objectFit = metadata.objectFit;

  const isValidFocalPoint = (fp: unknown): fp is { x: number; y: number } =>
    fp !== null &&
    typeof fp === 'object' &&
    'x' in fp &&
    'y' in fp &&
    typeof (fp as Record<string, unknown>).x === 'number' &&
    typeof (fp as Record<string, unknown>).y === 'number';

  return {
    aspectRatio:
      typeof metadata.aspectRatio === 'string' && metadata.aspectRatio.trim()
        ? metadata.aspectRatio.trim()
        : undefined,
    focalPoint: isValidFocalPoint(focalPoint)
      ? { x: focalPoint.x, y: focalPoint.y }
      : undefined,
    objectFit:
      objectFit === 'cover' ||
      objectFit === 'contain' ||
      objectFit === 'fill' ||
      objectFit === 'none' ||
      objectFit === 'scale-down'
        ? objectFit
        : undefined,
    objectPosition:
      typeof metadata.objectPosition === 'string'
        ? metadata.objectPosition.trim() || undefined
        : undefined,
    caption:
      typeof metadata.caption === 'string'
        ? metadata.caption.trim() || undefined
        : undefined,
    audioDescription:
      typeof metadata.audioDescription === 'string'
        ? metadata.audioDescription.trim() || undefined
        : undefined,
    responsiveVariants: Array.isArray(variants)
      ? variants.filter(
          (
            variant,
          ): variant is {
            src: string;
            width?: number;
            height?: number;
            media?: string;
          } =>
            Boolean(variant) &&
            typeof variant === 'object' &&
            typeof variant.src === 'string' &&
            Boolean(variant.src.trim()),
        )
      : undefined,
  };
}

/**
 * Lê metadados editoriais sem presumir colunas que podem não existir no
 * schema remoto. O contrato real de purpose pode estar no JSONB metadata.
 */
export function getMediaEditorialMetadata(
  asset: Pick<MediaAssetContract, 'metadata'>,
): MediaAssetEditorialMetadata {
  const metadata = asset.metadata ?? {};
  const rightsStatus = metadata.rightsStatus;

  return {
    purpose:
      typeof metadata.purpose === 'string' ? metadata.purpose : undefined,
    originalName:
      typeof metadata.original_name === 'string'
        ? metadata.original_name
        : undefined,
    sha256: typeof metadata.sha256 === 'string' ? metadata.sha256 : undefined,
    provenance:
      typeof metadata.provenance === 'string' ? metadata.provenance : undefined,
    rightsStatus:
      rightsStatus === 'verified' ||
      rightsStatus === 'pending' ||
      rightsStatus === 'restricted'
        ? rightsStatus
        : undefined,
    decorative:
      typeof metadata.decorative === 'boolean'
        ? metadata.decorative
        : undefined,
  };
}

/**
 * Publicação local fail-closed: só aceita mídia pública com URL e ALT, salvo
 * quando o ativo foi explicitamente marcado como decorativo.
 */
export function isPublishableMediaAsset(
  asset: Pick<
    MediaAssetContract,
    'visibility' | 'bucketId' | 'fileUrl' | 'altText' | 'metadata'
  >,
): boolean {
  const editorial = getMediaEditorialMetadata(asset);

  return (
    asset.visibility === 'public' &&
    asset.bucketId === 'public-media' &&
    Boolean(asset.fileUrl?.trim()) &&
    (editorial.decorative === true || Boolean(asset.altText?.trim()))
  );
}

export function validateMediaAsset(
  asset: Partial<MediaAssetContract>,
): string[] {
  const errors: string[] = [];
  if (!asset.id) errors.push('id é obrigatório');
  if (!asset.tenantId) errors.push('tenantId é obrigatório');
  if (!asset.entityType) errors.push('entityType é obrigatório');
  if (!asset.entityId) errors.push('entityId é obrigatório');
  if (!asset.bucketId) errors.push('bucketId é obrigatório');
  if (!asset.storagePath) errors.push('storagePath é obrigatório');
  if (!asset.fileName) errors.push('fileName é obrigatório');
  if (!asset.mimeType) errors.push('mimeType é obrigatório');
  return errors;
}

export function isPrivateAsset(asset: MediaAssetContract): boolean {
  return asset.visibility === 'private';
}

export function requiresSignedUrl(asset: MediaAssetContract): boolean {
  return isPrivateAsset(asset) || asset.bucketId === 'private-documents';
}
