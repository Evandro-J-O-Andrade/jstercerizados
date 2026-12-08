/**
 * Image Map Contract — J&S Empregos
 *
 * Contrato de mapeamento de imagens para o Organic Growth Engine.
 * Mapeia ativos de mídia por UUID, entidade e contexto de utilização.
 */

export type ImagePurpose =
  | 'hero'
  | 'banner'
  | 'card'
  | 'gallery'
  | 'logo'
  | 'favicon'
  | 'og-image'
  | 'decorative';

export type ImageVisibility = 'public' | 'private';

export interface ImageMapEntry {
  mediaUuid: string;
  entityUuid: string;
  entityType: string;
  filename: string;
  objectKey: string;
  src: string;
  srcset?: string;
  alt: string;
  title?: string;
  description?: string;
  caption?: string;
  href?: string;
  pageUrl: string;
  city?: string;
  state?: string;
  purpose: ImagePurpose;
  sha256: string;
  width?: number;
  height?: number;
  mimeType: string;
  visibility: ImageVisibility;
  license?: string;
  source: string;
  indexable: boolean;
}

export interface ImageMapContract {
  version: string;
  generatedAt: string;
  entries: ImageMapEntry[];
  totalEntries: number;
  publicEntries: number;
  privateEntries: number;
}

export function isInformativeImage(entry: ImageMapEntry): boolean {
  return entry.purpose !== 'decorative' && entry.alt.trim().length > 0;
}

export function isDecorativeImage(entry: ImageMapEntry): boolean {
  return entry.purpose === 'decorative' || entry.alt.trim() === '';
}

export function validateImageMapEntry(entry: ImageMapEntry): string[] {
  const errors: string[] = [];

  if (!entry.mediaUuid) errors.push('mediaUuid ausente');
  if (!entry.entityUuid) errors.push('entityUuid ausente');
  if (!entry.src) errors.push('src ausente');
  if (!entry.sha256) errors.push('sha256 ausente');
  if (isInformativeImage(entry) && !entry.alt) {
    errors.push('ALT ausente para imagem informativa');
  }
  if (!entry.mimeType) errors.push('mimeType ausente');

  return errors;
}
