import { describe, expect, it, vi } from 'vitest';

const invoke = vi.fn();
vi.mock('@/lib/supabase', () => ({
  getSupabaseClient: () => ({ functions: { invoke } }),
}));

import {
  createPublicSupportSession,
  isPublicSupportEnabled,
} from './public-support';

describe('public support session contract', () => {
  it('keeps public support disabled unless explicitly enabled', () => {
    expect(isPublicSupportEnabled()).toBe(false);
  });

  it('returns only the opaque session contract from the backend', async () => {
    invoke.mockResolvedValueOnce({
      data: {
        ok: true,
        room: { id: 'room-1' },
        visitorToken: 'opaque-token',
        visitorTokenExpiresAt: '2026-12-23T00:00:00Z',
        protocol: 'JSE-20261216-ABCD1234',
      },
      error: null,
    });

    await expect(
      createPublicSupportSession({
        subject: ' Dúvida ',
        name: ' Ana ',
        email: ' ana@example.com ',
      }),
    ).resolves.toEqual({
      roomId: 'room-1',
      visitorToken: 'opaque-token',
      expiresAt: '2026-12-23T00:00:00Z',
      protocol: 'JSE-20261216-ABCD1234',
    });
    expect(invoke).toHaveBeenCalledWith('public-support-session', {
      body: { subject: 'Dúvida', name: 'Ana', email: 'ana@example.com' },
    });
  });
});
