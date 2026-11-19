import { describe, expect, it } from 'vitest';
import { isPubliclyExpired } from './useJobs';

const NOW = new Date('2026-11-19T12:00:00Z').getTime();

function job(overrides: {
  expires_at?: string | null;
  metadata?: Record<string, unknown>;
}) {
  return {
    expires_at: overrides.expires_at ?? null,
    metadata: overrides.metadata ?? {},
  };
}

describe('isPubliclyExpired', () => {
  it('sem prazo informado, a vaga continua pública', () => {
    expect(isPubliclyExpired(job({}), NOW)).toBe(false);
  });

  it('prazo no passado remove a vaga do portal', () => {
    expect(
      isPubliclyExpired(job({ expires_at: '2026-11-18T23:59:59Z' }), NOW),
    ).toBe(true);
  });

  it('prazo no futuro mantém a vaga disponível', () => {
    expect(
      isPubliclyExpired(job({ expires_at: '2026-12-01T00:00:00Z' }), NOW),
    ).toBe(false);
  });

  it('usa metadata.expires_at quando a coluna está vazia', () => {
    expect(
      isPubliclyExpired(job({ metadata: { expires_at: '2026-11-01' } }), NOW),
    ).toBe(true);
  });

  it('data inválida não expira a vaga', () => {
    expect(isPubliclyExpired(job({ expires_at: 'data-invalida' }), NOW)).toBe(
      false,
    );
  });
});
