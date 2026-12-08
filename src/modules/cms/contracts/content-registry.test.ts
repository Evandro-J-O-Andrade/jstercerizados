import { describe, expect, it } from 'vitest';
import {
  isPublicContentRecord,
  projectPublicContent,
} from './content-registry';

describe('content registry', () => {
  it('accepts only published records from registered content kinds', () => {
    expect(
      isPublicContentRecord('service', { id: 's1', status: 'published' }),
    ).toBe(true);
    expect(
      isPublicContentRecord('service', { id: 's1', status: 'draft' }),
    ).toBe(false);
    expect(
      isPublicContentRecord('unknown', { id: 's1', status: 'published' }),
    ).toBe(false);
  });

  it('projects only explicitly public fields', () => {
    expect(
      projectPublicContent('company', {
        id: 'c1',
        name: 'J&S Empregos LTDA',
        status: 'published',
        tenant_id: 'private',
        tax_id: 'private',
      }),
    ).toEqual({ id: 'c1', name: 'J&S Empregos LTDA' });
  });
});
