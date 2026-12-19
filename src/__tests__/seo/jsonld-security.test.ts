import { describe, expect, it } from 'vitest';
import { jsonLd } from '../../../scripts/prerender-public-seo.mjs';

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
});
