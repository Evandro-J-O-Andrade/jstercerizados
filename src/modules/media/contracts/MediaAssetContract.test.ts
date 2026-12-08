import { describe, expect, it } from 'vitest';
import {
  getMediaPresentationMetadata,
  getMediaEditorialMetadata,
  isPublishableMediaAsset,
} from './MediaAssetContract';

describe('MediaAssetContract editorial publication', () => {
  it('reads optional presentation metadata without requiring schema changes', () => {
    expect(
      getMediaPresentationMetadata({
        metadata: {
          aspectRatio: '4:3',
          focalPoint: { x: 0.42, y: 0.28 },
          objectFit: 'cover',
          objectPosition: '42% 28%',
          caption: 'Imagem editorial',
          audioDescription: 'Profissionais em ambiente corporativo.',
          responsiveVariants: [{ src: '/images/card.webp', width: 640 }],
        },
      }),
    ).toEqual({
      aspectRatio: '4:3',
      focalPoint: { x: 0.42, y: 0.28 },
      objectFit: 'cover',
      objectPosition: '42% 28%',
      caption: 'Imagem editorial',
      audioDescription: 'Profissionais em ambiente corporativo.',
      responsiveVariants: [{ src: '/images/card.webp', width: 640 }],
    });
  });
  const baseAsset = {
    visibility: 'public' as const,
    bucketId: 'public-media',
    fileUrl: 'https://cdn.example.test/asset.webp',
    altText: 'Profissionais em atendimento',
    metadata: {
      purpose: 'hero',
      original_name: 'hero.webp',
      sha256: 'abc123',
      rightsStatus: 'verified',
    },
  };

  it('reads purpose and provenance metadata from JSONB-compatible fields', () => {
    expect(getMediaEditorialMetadata(baseAsset)).toMatchObject({
      purpose: 'hero',
      originalName: 'hero.webp',
      sha256: 'abc123',
      rightsStatus: 'verified',
    });
  });

  it('requires public storage, URL and contextual ALT', () => {
    expect(isPublishableMediaAsset(baseAsset)).toBe(true);
    expect(isPublishableMediaAsset({ ...baseAsset, altText: null })).toBe(
      false,
    );
    expect(isPublishableMediaAsset({ ...baseAsset, bucketId: 'bunker' })).toBe(
      false,
    );
  });

  it('allows explicitly decorative public assets without ALT', () => {
    expect(
      isPublishableMediaAsset({
        ...baseAsset,
        altText: null,
        metadata: { decorative: true },
      }),
    ).toBe(true);
  });
});
