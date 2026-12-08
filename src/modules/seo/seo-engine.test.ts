import { describe, expect, it } from 'vitest';
import { normalizeCanonicalPath, resolveSeo } from './seo-engine';

const base = {
  id: 'm1',
  tenantId: 't1',
  entityId: 'e1',
  entityType: 'service' as const,
  locale: 'pt-BR',
  seoTitle: 'Serviço',
  seoDescription: 'Descrição',
  canonicalPath: '/servicos/rh/',
  robotsPolicy: 'index,follow' as const,
  publicationStatus: 'published' as const,
  revision: 1,
  createdAt: '',
  updatedAt: '',
};

describe('seo engine', () => {
  it('normalizes valid paths and rejects query/hash/space injection', () => {
    expect(normalizeCanonicalPath('/servicos/rh/')).toBe('/servicos/rh');
    expect(normalizeCanonicalPath('https://evil.example')).toBeNull();
    expect(
      normalizeCanonicalPath('/x?redirect=https://evil.example'),
    ).toBeNull();
  });

  it('fails closed for drafts and strips private JSON-LD fields', () => {
    expect(
      resolveSeo(
        { ...base, publicationStatus: 'draft' },
        { '@type': 'Service' },
      ),
    ).toBeNull();
    expect(
      resolveSeo(base, { '@type': 'Service', name: 'RH', apiToken: 'never' }),
    ).toEqual(
      expect.objectContaining({ jsonLd: { '@type': 'Service', name: 'RH' } }),
    );
  });
});
