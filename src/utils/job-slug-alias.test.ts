import { describe, expect, it } from 'vitest';
import {
  canonicalizePublicJobSlug,
  getLegacyPublicJobSlug,
} from './job-slug-alias';

describe('aliases públicos de vagas', () => {
  it('converte o slug datado para o canonical estável', () => {
    expect(
      canonicalizePublicJobSlug('auxiliar-de-laminacao-poa-2026-11'),
    ).toBe('auxiliar-de-laminacao-poa');
  });

  it('encontra o slug legado durante a janela de migração do banco', () => {
    expect(getLegacyPublicJobSlug('auxiliar-de-laminacao-poa')).toBe(
      'auxiliar-de-laminacao-poa-2026-11',
    );
  });

  it('preserva slugs sem alias', () => {
    expect(canonicalizePublicJobSlug('analista-de-rh')).toBe('analista-de-rh');
    expect(getLegacyPublicJobSlug('analista-de-rh')).toBeNull();
  });
});
