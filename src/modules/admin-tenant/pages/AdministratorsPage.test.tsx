import { describe, expect, it } from 'vitest';
import {
  formatTenantAdministratorError,
  isEffectiveAdministratorAssignment,
  mapAdministratorRow,
} from './AdministratorsPage';

describe('jornada de administradores do tenant', () => {
  it('explica quando os RPCs da migration ainda não existem no Supabase', () => {
    expect(
      formatTenantAdministratorError(
        new Error(
          'Could not find the function public.list_tenant_administrators(p_tenant_id) in the schema cache',
        ),
      ),
    ).toContain('migration RPC');
  });

  it('mapeia somente campos reais de people para a listagem', () => {
    expect(
      mapAdministratorRow({
        id: 'person-1',
        full_name: 'Ana Gestora',
        email: 'ana@example.com',
        status: 'active',
        created_at: '2026-12-13T10:00:00Z',
      }),
    ).toEqual({
      id: 'person-1',
      name: 'Ana Gestora',
      email: 'ana@example.com',
      role: 'Administrador',
      status: 'active',
      joinedAt: '2026-12-13T10:00:00Z',
    });
  });

  it('aceita somente atribuição administrativa vigente no tenant correto', () => {
    expect(
      isEffectiveAdministratorAssignment(
        {
          person_id: 'person-1',
          tenant_id: 'tenant-1',
          expires_at: null,
          role: { name: 'tenant_admin', scope: 'tenant' },
        },
        'tenant-1',
        new Date('2026-12-13T12:00:00Z'),
      ),
    ).toBe(true);

    expect(
      isEffectiveAdministratorAssignment(
        {
          person_id: 'person-2',
          tenant_id: 'tenant-2',
          expires_at: null,
          role: { name: 'tenant_admin', scope: 'tenant' },
        },
        'tenant-1',
        new Date('2026-12-13T12:00:00Z'),
      ),
    ).toBe(false);

    expect(
      isEffectiveAdministratorAssignment(
        {
          person_id: 'person-3',
          tenant_id: 'tenant-1',
          expires_at: '2026-12-12T00:00:00Z',
          role: { name: 'tenant_admin', scope: 'tenant' },
        },
        'tenant-1',
        new Date('2026-12-13T12:00:00Z'),
      ),
    ).toBe(false);

    expect(
      isEffectiveAdministratorAssignment(
        {
          person_id: 'person-4',
          tenant_id: null,
          expires_at: null,
          role: { name: 'admin_master', scope: 'global' },
        },
        'tenant-1',
        new Date('2026-12-13T12:00:00Z'),
      ),
    ).toBe(true);
  });
});
