import { describe, expect, it } from 'vitest';
import { jsonLd, pageSchema } from '../../../scripts/prerender-public-seo.mjs';

describe('SEO JSON-LD serializer', () => {
  it('escapes script-sensitive characters without changing parsed data', () => {
    const value = { description: '</script>&\u2028\u2029' };
    const serialized = jsonLd(value);

    expect(serialized).not.toMatch(/[<>&\u2028\u2029]/u);
    expect(JSON.parse(serialized)).toEqual(value);
  });

  it('rejects primitive roots and oversized payloads', () => {
    expect(() => jsonLd('unsafe')).toThrow();
    expect(() => jsonLd({ description: 'x'.repeat(1024 * 1024) })).toThrow();
  });

  it('preserves the complete public organization identity in prerender', () => {
    const schema = pageSchema({
      path: '/',
      kind: 'page',
      name: 'J&S Empregos LTDA',
      title: 'J&S Empregos LTDA',
      description: 'Assessoria em RH',
    });
    const organization = schema['@graph'].find(
      (node: Record<string, unknown>) =>
        node['@id'] === 'https://jsempregos.com.br/#organization',
    );
    expect(organization).toMatchObject({
      name: 'J&S Empregos LTDA',
      telephone: '+5511968380592',
      email: 'comercial@jsempregos.com.br',
      sameAs: expect.arrayContaining([
        'https://www.instagram.com/jsempregos_/',
        'https://linkedin.com/company/jsempregos',
      ]),
    });
    expect(organization?.contactPoint).toBeDefined();
    expect(organization?.address).toMatchObject({
      addressLocality: 'Poá',
      addressRegion: 'SP',
    });
  });
});
