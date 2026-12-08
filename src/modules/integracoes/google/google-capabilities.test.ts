import { describe, expect, it } from 'vitest';
import { resolveGoogleCapabilities } from './google-capabilities';

describe('Google Integration Hub capability view', () => {
  it('never returns credentials and marks absent capabilities honestly', () => {
    const result = resolveGoogleCapabilities([]);
    expect(result.find((item) => item.capability === 'calendar')).toMatchObject(
      { status: 'missing', nextAction: 'authorize' },
    );
    expect(JSON.stringify(result)).not.toMatch(/token|secret|password/i);
  });

  it('maps connection lifecycle status without treating paused/revoked as healthy', () => {
    const result = resolveGoogleCapabilities([
      {
        id: '1',
        tenant_id: 't1',
        provider_code: 'google_calendar',
        display_name: 'Calendar',
        status: 'revoked',
        external_account_id: null,
        config: {},
        last_synced_at: null,
        last_error_at: null,
        created_at: '',
        updated_at: '',
      },
    ]);
    expect(result.find((item) => item.capability === 'calendar')).toMatchObject(
      { status: 'revoked', nextAction: 'repair' },
    );
  });
});
