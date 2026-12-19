import { describe, expect, it } from 'vitest';
import { databaseCmsStatus, normalizeCmsStatus } from './cms-status';

describe('CMS status boundary', () => {
  it('normalizes installed PostgreSQL enum values for the UI', () => {
    expect(normalizeCmsStatus('PUBLISHED')).toBe('published');
    expect(normalizeCmsStatus('DRAFT')).toBe('draft');
    expect(normalizeCmsStatus('SCHEDULED')).toBe('scheduled');
    expect(normalizeCmsStatus('ARCHIVED')).toBe('archived');
    expect(normalizeCmsStatus('unknown')).toBeNull();
  });

  it('writes the installed uppercase values only for blog/news tables', () => {
    expect(databaseCmsStatus('blog', 'published')).toBe('PUBLISHED');
    expect(databaseCmsStatus('news', 'draft')).toBe('DRAFT');
    expect(databaseCmsStatus('course', 'published')).toBe('published');
  });
});
