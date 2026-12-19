import { describe, expect, it } from 'vitest';

// @ts-expect-error O gerador MJS exporta apenas helpers puros para os contratos de SEO.
import { shouldAbortGeneratedSeoWrite } from '../../../scripts/generate-seo-files.mjs';

describe('gerador SEO — indisponibilidade dinâmica', () => {
  it('aborta antes de sobrescrever artefatos quando o Supabase configurado falha', () => {
    expect(
      shouldAbortGeneratedSeoWrite({
        hasSupabaseConfig: true,
        dynamicFetchFailures: [
          'Services fetch failed: TypeError: fetch failed',
        ],
      }),
    ).toBe(true);
  });

  it('não bloqueia o modo estático quando o Supabase não está configurado', () => {
    expect(
      shouldAbortGeneratedSeoWrite({
        hasSupabaseConfig: false,
        dynamicFetchFailures: ['Supabase credentials missing'],
      }),
    ).toBe(false);
  });
});
