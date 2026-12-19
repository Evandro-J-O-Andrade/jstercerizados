import {
  slugify,
  generateJobGeoSlug,
  generateServiceRegionalSlug,
  generateProfileRegionalSlug,
  generateMunicipioSlug,
  generateMunicipioUrl,
  resolveSlugCollision,
  isValidGeoSlug,
  parseGeoSlug,
} from '../geo-slug';

describe('geo-slug', () => {
  describe('slugify', () => {
    it('normalizes accents', () => {
      expect(slugify('Arujá')).toBe('aruja');
      expect(slugify('Mogi das Cruzes')).toBe('mogi-das-cruzes');
      expect(slugify('Itaquaquecetuba')).toBe('itaquaquecetuba');
    });

    it('lowercases and trims', () => {
      expect(slugify('  Auxiliar de Limpeza  ')).toBe('auxiliar-de-limpeza');
    });

    it('removes special characters', () => {
      expect(slugify('Analista (RH)')).toBe('analista-rh');
    });
  });

  describe('generateJobGeoSlug', () => {
    it('generates correct slug for Arujá', () => {
      const result = generateJobGeoSlug({
        cargo: 'Analista de Recursos Humanos',
        municipio: 'Arujá',
        uf: 'SP',
      });
      expect(result.slug).toBe('analista-de-recursos-humanos-aruja-sp');
      expect(result.canonicalUrl).toBe(
        '/vagas/analista-de-recursos-humanos-aruja-sp/',
      );
      expect(result.candidateUrl).toBe(
        '/vagas/analista-de-recursos-humanos-aruja-sp/#candidatura',
      );
    });

    it('handles accented city names', () => {
      const result = generateJobGeoSlug({
        cargo: 'Auxiliar de Limpeza',
        municipio: 'Poá',
        uf: 'SP',
      });
      expect(result.slug).toBe('auxiliar-de-limpeza-poa-sp');
    });
  });

  describe('generateServiceRegionalSlug', () => {
    it('generates correct regional service URL', () => {
      const result = generateServiceRegionalSlug(
        'recrutamento-e-selecao',
        'Arujá',
        'SP',
      );
      expect(result).toBe('/servicos/recrutamento-e-selecao/aruja-sp');
    });
  });

  describe('generateProfileRegionalSlug', () => {
    it('generates correct regional profile URL', () => {
      const result = generateProfileRegionalSlug(
        'auxiliar-de-limpeza',
        'Poá',
        'SP',
      );
      expect(result).toBe('/banco-de-talentos/auxiliar-de-limpeza/poa-sp');
    });
  });

  describe('generateMunicipioSlug', () => {
    it('generates correct municipio slug', () => {
      expect(generateMunicipioSlug('Mogi das Cruzes', 'SP')).toBe(
        'mogi-das-cruzes-sp',
      );
    });
  });

  describe('generateMunicipioUrl', () => {
    it('generates correct municipio URL', () => {
      expect(generateMunicipioUrl('Arujá', 'SP')).toBe(
        '/onde-atuamos/aruja-sp',
      );
    });
  });

  describe('resolveSlugCollision', () => {
    it('returns base slug when no collision', () => {
      expect(resolveSlugCollision('auxiliar-de-limpeza-poa-sp', [])).toBe(
        'auxiliar-de-limpeza-poa-sp',
      );
    });

    it('resolves collision with numeric suffix', () => {
      expect(
        resolveSlugCollision('auxiliar-de-limpeza-poa-sp', [
          'auxiliar-de-limpeza-poa-sp',
        ]),
      ).toBe('auxiliar-de-limpeza-poa-sp-1');
    });

    it('resolves multiple collisions', () => {
      expect(
        resolveSlugCollision('auxiliar-de-limpeza-poa-sp', [
          'auxiliar-de-limpeza-poa-sp',
          'auxiliar-de-limpeza-poa-sp-1',
        ]),
      ).toBe('auxiliar-de-limpeza-poa-sp-2');
    });
  });

  describe('isValidGeoSlug', () => {
    it('validates correct slugs', () => {
      expect(isValidGeoSlug('analista-rh-aruja-sp')).toBe(true);
      expect(isValidGeoSlug('auxiliar-de-limpeza-poa-sp')).toBe(true);
    });

    it('rejects invalid slugs', () => {
      expect(isValidGeoSlug('')).toBe(false);
      expect(isValidGeoSlug('ab')).toBe(false);
      expect(isValidGeoSlug('slug--double')).toBe(false);
      expect(isValidGeoSlug('-leading')).toBe(false);
      expect(isValidGeoSlug('trailing-')).toBe(false);
      expect(isValidGeoSlug('UPPERCASE')).toBe(false);
    });
  });

  describe('parseGeoSlug', () => {
    it('parses valid geo slug', () => {
      const result = parseGeoSlug('analista-rh-folha-de-pagamento-aruja-sp');
      expect(result).toEqual({
        cargo: 'analista-rh-folha-de-pagamento',
        municipio: 'aruja',
        uf: 'sp',
      });
    });

    it('returns null for invalid slugs', () => {
      expect(parseGeoSlug('invalid')).toBeNull();
      expect(parseGeoSlug('no-uf')).toBeNull();
      expect(parseGeoSlug('')).toBeNull();
    });
  });
});
