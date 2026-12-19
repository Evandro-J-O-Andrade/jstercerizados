import { describe, expect, it } from 'vitest';
import {
  buildPublicJobPath,
  canonicalizePublicJobSlug,
  canonicalizePublicJobHref,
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

  it('gera detalhes e candidatura com o alias canônico e barra antes do fragmento', () => {
    expect(buildPublicJobPath('auxiliar-de-laminacao-poa-2026-11')).toBe(
      '/vagas/auxiliar-de-laminacao-poa/',
    );
    expect(
      buildPublicJobPath(
        'auxiliar-de-laminacao-poa-2026-11',
        '?origem=sobre#candidatura',
      ),
    ).toBe('/vagas/auxiliar-de-laminacao-poa/?origem=sobre#candidatura');
  });

  it('canonicaliza CTAs de conteúdo sem alterar URLs externas', () => {
    expect(
      canonicalizePublicJobHref(
        '/vagas/auxiliar-de-laminacao-poa-2026-11?origem=blog#candidatura',
      ),
    ).toBe('/vagas/auxiliar-de-laminacao-poa/?origem=blog#candidatura');
    expect(canonicalizePublicJobHref('/vagas?origem=footer')).toBe(
      '/vagas/?origem=footer',
    );
    expect(canonicalizePublicJobHref('https://example.com/vagas')).toBe(
      'https://example.com/vagas',
    );
  });
});
