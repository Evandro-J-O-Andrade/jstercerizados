import type { SeoMetadata, SeoRobotsPolicy } from '@/types/seo-metadata';

const PRIVATE_KEY =
  /(token|secret|password|credential|private|tenant_id|auth_user_id)/i;

export interface SeoResolution {
  title: string;
  description: string;
  canonicalPath: string;
  robotsPolicy: SeoRobotsPolicy;
  jsonLd: Record<string, unknown> | null;
}

export function normalizeCanonicalPath(path: string): string | null {
  const trimmed = path.trim();
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    /[?#\s]/.test(trimmed)
  )
    return null;
  return trimmed.length > 1 ? trimmed.replace(/\/+$/, '') : '/';
}

export function isIndexableSeo(
  metadata: Pick<
    SeoMetadata,
    'publicationStatus' | 'robotsPolicy' | 'canonicalPath'
  >,
): boolean {
  return (
    metadata.publicationStatus === 'published' &&
    metadata.robotsPolicy === 'index,follow' &&
    normalizeCanonicalPath(metadata.canonicalPath) !== null
  );
}

function stripPrivate(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stripPrivate);
  if (!value || typeof value !== 'object') return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key]) => !PRIVATE_KEY.test(key))
      .map(([key, entry]) => [key, stripPrivate(entry)]),
  );
}

export function sanitizeJsonLd(
  value: Record<string, unknown> | null | undefined,
): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  const safe = stripPrivate(value) as Record<string, unknown>;
  return typeof safe['@type'] === 'string' ? safe : null;
}

export function resolveSeo(
  metadata: SeoMetadata,
  jsonLd?: Record<string, unknown> | null,
): SeoResolution | null {
  const canonicalPath = normalizeCanonicalPath(metadata.canonicalPath);
  if (!canonicalPath || !isIndexableSeo(metadata)) return null;
  return {
    title: metadata.seoTitle.trim(),
    description: metadata.seoDescription.trim(),
    canonicalPath,
    robotsPolicy: metadata.robotsPolicy,
    jsonLd: sanitizeJsonLd(jsonLd),
  };
}
