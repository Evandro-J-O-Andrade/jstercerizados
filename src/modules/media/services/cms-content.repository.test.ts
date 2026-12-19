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
