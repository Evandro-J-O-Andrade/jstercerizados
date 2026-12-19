import type { CmsContentKind } from '@/modules/cms/contracts/content-registry';

export type CmsStatus = 'draft' | 'scheduled' | 'published' | 'archived';

const STATUS_BY_DATABASE_VALUE: Record<string, CmsStatus> = {
  DRAFT: 'draft',
  SCHEDULED: 'scheduled',
  PUBLISHED: 'published',
  ARCHIVED: 'archived',
};

export function normalizeCmsStatus(value: unknown): CmsStatus | null {
  if (typeof value !== 'string') return null;
  return STATUS_BY_DATABASE_VALUE[value.trim().toUpperCase()] ?? null;
}

export function databaseCmsStatus(
  kind: CmsContentKind,
  status: CmsStatus,
): string {
  return kind === 'blog' || kind === 'news' ? status.toUpperCase() : status;
}
