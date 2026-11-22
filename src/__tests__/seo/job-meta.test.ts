import { describe, expect, it } from 'vitest';
import { buildJobMeta } from '@/seo/job-seo.mjs';

describe('metadados individuais de vaga', () => {
  it('usa cargo e localidade reais e cria uma descrição breve', () => {
    const meta = buildJobMeta({ title: 'Auxiliar de Laminação', city: 'Poá', state: 'SP', brand: 'J&S Empregos LTDA' });
    expect(meta.title).toBe('Auxiliar de Laminação em Poá, SP | J&S Empregos LTDA');
    expect(meta.description).toContain('Auxiliar de Laminação');
    expect(meta.description).toContain('Poá, SP');
    expect(meta.description.length).toBeLessThanOrEqual(160);
  });

  it('não inventa localidade, salário ou empresa', () => {
    const meta = buildJobMeta({ title: 'Auxiliar', brand: 'J&S Empregos LTDA' });
    expect(meta.title).toBe('Auxiliar | J&S Empregos LTDA');
    expect(meta.description).not.toContain('Poá');
  });
});
