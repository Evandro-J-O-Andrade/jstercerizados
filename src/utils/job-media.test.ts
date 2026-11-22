import { describe, expect, it } from 'vitest';
import { editorialJobImage, isSourceArtImage } from './job-media';

describe('isSourceArtImage', () => {
  it('reconhece o cartaz promocional fornecido pelo anunciante', () => {
    expect(
      isSourceArtImage({
        source: 'banner_fornecido_pelo_proprietario',
        imagem_url: 'https://cdn.example/cartaz.jpeg',
      }),
    ).toBe(true);
  });

  it('reconhece arte declarada como cartaz ou com texto', () => {
    expect(isSourceArtImage({ image_kind: 'poster' })).toBe(true);
    expect(isSourceArtImage({ image_contains_text: true })).toBe(true);
  });

  it('trata fotografia editorial aprovada como utilizável', () => {
    expect(
      isSourceArtImage({ image_kind: 'photo', media_purpose: 'hero' }),
    ).toBe(false);
    expect(isSourceArtImage({ source: 'oficial' })).toBe(false);
    expect(isSourceArtImage(null)).toBe(false);
  });
});

describe('editorialJobImage', () => {
  it('descarta a arte com texto mesmo quando existe URL', () => {
    expect(
      editorialJobImage(
        { source: 'banner_fornecido_pelo_proprietario' },
        'https://cdn.example/cartaz.jpeg',
      ),
    ).toBeUndefined();
  });

  it('preserva a imagem editorial aprovada', () => {
    expect(
      editorialJobImage(
        { image_kind: 'photo' },
        'https://cdn.example/foto.webp',
      ),
    ).toBe('https://cdn.example/foto.webp');
  });

  it('descarta mídia com publicação negada no metadado', () => {
    expect(
      editorialJobImage(
        { image_kind: 'photo', approved_for_publication: false },
        'https://cdn.example/foto.webp',
      ),
    ).toBeUndefined();
  });

  it('sem URL devolve undefined sem lançar erro', () => {
    expect(editorialJobImage({}, null)).toBeUndefined();
  });
});
