import type { IntegrationConnection } from '@/modules/integracoes/types';

export const GOOGLE_CAPABILITIES = {
  calendar: ['https://www.googleapis.com/auth/calendar.events'],
  meet: ['https://www.googleapis.com/auth/calendar.events'],
  places: [],
  businessProfile: ['https://www.googleapis.com/auth/business.manage'],
  searchConsole: ['https://www.googleapis.com/auth/webmasters.readonly'],
  indexing: ['https://www.googleapis.com/auth/indexing'],
  analytics: ['https://www.googleapis.com/auth/analytics.readonly'],
  gmail: ['https://www.googleapis.com/auth/gmail.send'],
  drive: ['https://www.googleapis.com/auth/drive.readonly'],
  gemini: [],
} as const;

export type GoogleCapability = keyof typeof GOOGLE_CAPABILITIES;
export type GoogleCapabilityStatus =
  'available' | 'paused' | 'error' | 'revoked' | 'missing';

export interface GoogleCapabilityView {
  capability: GoogleCapability;
  status: GoogleCapabilityStatus;
  requiredScopes: readonly string[];
  nextAction: 'none' | 'authorize' | 'repair' | 'review-billing';
}

function statusFor(
  connection: IntegrationConnection | undefined,
): GoogleCapabilityStatus {
  if (!connection) return 'missing';
  if (connection.status === 'active') return 'available';
  return connection.status;
}

export function resolveGoogleCapabilities(
  connections: readonly IntegrationConnection[],
): GoogleCapabilityView[] {
  return (Object.keys(GOOGLE_CAPABILITIES) as GoogleCapability[]).map(
    (capability) => {
      const connection = connections.find(
        (item) =>
          item.provider_code === `google_${capability}` ||
          item.provider_code === capability,
      );
      const status = statusFor(connection);
      return {
        capability,
        status,
        requiredScopes: GOOGLE_CAPABILITIES[capability],
        nextAction:
          status === 'missing'
            ? capability === 'places' || capability === 'gemini'
              ? 'review-billing'
              : 'authorize'
            : status === 'error' || status === 'revoked'
              ? 'repair'
              : 'none',
      };
    },
  );
}
