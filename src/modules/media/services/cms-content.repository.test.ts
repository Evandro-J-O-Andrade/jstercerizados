import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/supabase', () => ({ getSupabaseClient: vi.fn() }));

import { getSupabaseClient } from '@/lib/supabase';
import { cmsContentRepository } from './cms-content.repository';

function makeQuery(result: { data: unknown; error: unknown }) {
  const query = {
    update: vi.fn(),
    eq: vi.fn(),
    select: vi.fn(),
    maybeSingle: vi.fn().mockResolvedValue(result),
  };
  query.update.mockReturnValue(query);
  query.eq.mockReturnValue(query);
  query.select.mockReturnValue(query);
  return query;
}

describe('CmsContentRepository.updateStatus', () => {
  beforeEach(() => vi.resetAllMocks());

  it('writes the installed CMS enum and returns only a database-confirmed status', async () => {
    const query = makeQuery({
      data: { id: 'post-1', status: 'PUBLISHED' },
      error: null,
    });
    vi.mocked(getSupabaseClient).mockReturnValue({
      from: vi.fn(() => query),
    } as never);

    const result = await cmsContentRepository.updateStatus(
      'tenant-1',
      { id: 'post-1', kind: 'blog' },
      'published',
    );

    expect(query.update).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'PUBLISHED',
        published_at: expect.any(String),
      }),
    );
    expect(query.update.mock.calls[0][0]).not.toHaveProperty('updated_at');
    expect(query.select).toHaveBeenCalledWith('id,status');
    expect(result).toBe('published');
  });

  it('does not report success when RLS returns no updated row', async () => {
    const query = makeQuery({ data: null, error: null });
    vi.mocked(getSupabaseClient).mockReturnValue({
      from: vi.fn(() => query),
    } as never);

    await expect(
      cmsContentRepository.updateStatus(
        'tenant-1',
        { id: 'post-1', kind: 'blog' },
        'published',
      ),
    ).rejects.toThrow(/não confirmou/i);
  });
});

describe('CmsContentRepository complete authenticated catalog', () => {
  beforeEach(() => vi.resetAllMocks());

  it('imports all 21 original records and makes the second execution idempotent', async () => {
    const { readFileSync } = await import('node:fs');
    const draftCatalog = JSON.parse(
      readFileSync('src/content/blog-posts-rascunhos.json', 'utf8'),
    );
    const categories: Array<Record<string, unknown>> = [];
    const posts: Array<Record<string, unknown>> = [];
    const writes: number[] = [];

    vi.mocked(getSupabaseClient).mockReturnValue({
      from: vi.fn((table: string) => ({
        select: vi.fn(() => ({
          eq: vi.fn(() =>
            table === 'blog_categories'
              ? Promise.resolve({ data: categories, error: null })
              : { in: vi.fn(async () => ({ data: posts, error: null })) },
          ),
        })),
        insert: vi.fn((rows: Array<Record<string, unknown>>) => ({
          select: vi.fn(async () => {
            const target = table === 'blog_categories' ? categories : posts;
            const records = rows.map((row, index) => ({
              ...row,
              id: table + '-' + index,
            }));
            target.push(...records);
            if (table === 'blog_posts') writes.push(rows.length);
            return { data: records, error: null };
          }),
        })),
      })),
    } as never);

    const first = await cmsContentRepository.importApprovedCompleteBlogCatalog(
      'tenant-1',
      draftCatalog,
    );
    expect(first.articlesImported).toBe(21);
    expect(new Set(posts.map((post) => post.slug)).size).toBe(21);
    expect(
      posts.every(
        (post) => post.status === 'PUBLISHED' && post.tenant_id === 'tenant-1',
      ),
    ).toBe(true);

    const second = await cmsContentRepository.importApprovedCompleteBlogCatalog(
      'tenant-1',
      draftCatalog,
    );
    expect(second.articlesAlreadyPublished).toBe(21);
    expect(second.articlesImported).toBe(0);
    expect(writes).toEqual([21]);
  });
});
