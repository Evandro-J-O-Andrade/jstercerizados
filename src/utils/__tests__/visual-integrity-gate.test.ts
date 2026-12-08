import { describe, expect, it } from 'vitest';
import { validateVisualIntegrity } from '../visual-integrity-gate';

const baseline = {
  entityId: 'job-1',
  mediaAssetId: 'media-hero-1',
  mediaUrl: '/images/vagas/auxiliar-de-laminacao/banner.webp',
  mediaHash: 'sha256:approved',
  layoutFingerprint: 'vaga-detail-v1',
  applicationTarget: '#candidatura',
};

describe('visual integrity gate', () => {
  it('allows SEO changes when media, layout and application target remain stable', () => {
    const result = validateVisualIntegrity(baseline, {
      ...baseline,
      mediaUrl: '/images/vagas/auxiliar-de-laminacao/banner.webp?seo=1',
    });

    expect(result.overall).toBe('PASS');
  });

  it('blocks a media replacement even when the entity remains the same', () => {
    const result = validateVisualIntegrity(baseline, {
      ...baseline,
      mediaAssetId: 'media-generic-fallback',
      mediaUrl: '/images/vagas/institucional/banner.webp',
    });

    expect(result.overall).toBe('ERROR');
    expect(result.issues.some((issue) => issue.field === 'mediaIdentity')).toBe(
      true,
    );
  });

  it('blocks a layout or application-form regression', () => {
    const result = validateVisualIntegrity(baseline, {
      ...baseline,
      layoutFingerprint: 'vaga-detail-v2',
      applicationTarget: '#apply',
    });

    expect(result.overall).toBe('ERROR');
    expect(
      result.issues.some((issue) => issue.field === 'layoutFingerprint'),
    ).toBe(true);
    expect(
      result.issues.some((issue) => issue.field === 'applicationTarget'),
    ).toBe(true);
  });

  it('fails closed when no stable media identity exists', () => {
    const result = validateVisualIntegrity(
      { entityId: 'job-1' },
      { entityId: 'job-1' },
    );

    expect(result.overall).toBe('ERROR');
  });
});
