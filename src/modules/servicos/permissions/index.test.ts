import { describe, expect, it } from 'vitest';
import { SERVICOS_PERMISSIONS } from './index';

describe('permissões de áreas de atendimento', () => {
  it('expõe o contrato RBAC final sem reutilizar services.*', () => {
    expect(SERVICOS_PERMISSIONS.serviceAreasCreate).toBe(
      'service_areas.create',
    );
    expect(SERVICOS_PERMISSIONS.serviceAreasUpdate).toBe(
      'service_areas.update',
    );
    expect(SERVICOS_PERMISSIONS.serviceAreasDelete).toBe(
      'service_areas.delete',
    );
    expect(SERVICOS_PERMISSIONS.serviceAreasPublish).toBe(
      'service_areas.publish',
    );
  });
});
