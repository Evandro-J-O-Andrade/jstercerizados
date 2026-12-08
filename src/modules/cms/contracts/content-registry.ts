export type CmsContentKind =
  | 'company'
  | 'partner'
  | 'job'
  | 'service'
  | 'course'
  | 'blog'
  | 'news'
  | 'faq'
  | 'media';

export type CmsPublicationStatus = 'draft' | 'published' | 'archived';

export interface ContentRegistryEntry {
  kind: CmsContentKind;
  sourceTable: string;
  publicFields: readonly string[];
  privateFields: readonly string[];
}

export const CONTENT_REGISTRY: Readonly<
  Record<CmsContentKind, ContentRegistryEntry>
> = {
  company: {
    kind: 'company',
    sourceTable: 'companies',
    publicFields: ['id', 'name', 'slug', 'description', 'logo_url'],
    privateFields: ['tenant_id', 'tax_id'],
  },
  partner: {
    kind: 'partner',
    sourceTable: 'companies',
    publicFields: ['id', 'name', 'slug', 'description', 'logo_url'],
    privateFields: ['tenant_id', 'tax_id'],
  },
  job: {
    kind: 'job',
    sourceTable: 'jobs',
    publicFields: [
      'id',
      'title',
      'slug',
      'description',
      'city',
      'state',
      'published_at',
      'status',
    ],
    privateFields: ['tenant_id', 'salary_min', 'salary_max'],
  },
  service: {
    kind: 'service',
    sourceTable: 'services',
    publicFields: [
      'id',
      'name',
      'slug',
      'description',
      'status',
      'published_at',
    ],
    privateFields: ['tenant_id'],
  },
  course: {
    kind: 'course',
    sourceTable: 'courses',
    publicFields: [
      'id',
      'title',
      'slug',
      'description',
      'status',
      'published_at',
    ],
    privateFields: ['tenant_id'],
  },
  blog: {
    kind: 'blog',
    sourceTable: 'blog_posts',
    publicFields: [
      'id',
      'title',
      'slug',
      'excerpt',
      'content',
      'status',
      'published_at',
    ],
    privateFields: ['tenant_id'],
  },
  news: {
    kind: 'news',
    sourceTable: 'blog_posts',
    publicFields: [
      'id',
      'title',
      'slug',
      'excerpt',
      'content',
      'status',
      'published_at',
    ],
    privateFields: ['tenant_id'],
  },
  faq: {
    kind: 'faq',
    sourceTable: 'faqs',
    publicFields: ['id', 'question', 'answer', 'status', 'published_at'],
    privateFields: ['tenant_id'],
  },
  media: {
    kind: 'media',
    sourceTable: 'media_assets',
    publicFields: [
      'id',
      'public_url',
      'alt_text',
      'caption',
      'width',
      'height',
    ],
    privateFields: ['tenant_id', 'storage_path'],
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getContentDefinition(
  kind: string,
): ContentRegistryEntry | null {
  return Object.prototype.hasOwnProperty.call(CONTENT_REGISTRY, kind)
    ? CONTENT_REGISTRY[kind as CmsContentKind]
    : null;
}

export function isPublicContentRecord(kind: string, value: unknown): boolean {
  const definition = getContentDefinition(kind);
  if (!definition || !isRecord(value)) return false;
  return value.status === 'published' && typeof value.id === 'string';
}

export function projectPublicContent(
  kind: string,
  value: unknown,
): Record<string, unknown> | null {
  const definition = getContentDefinition(kind);
  if (!definition || !isPublicContentRecord(kind, value)) return null;
  const record = value as Record<string, unknown>;
  return Object.fromEntries(
    definition.publicFields
      .filter((field) => Object.prototype.hasOwnProperty.call(record, field))
      .map((field) => [field, record[field]]),
  );
}
