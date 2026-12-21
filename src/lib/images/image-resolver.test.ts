import {
  resolveCompanyLogoManifestFallback,
  resolveServiceBanner,
  resolveServiceCover,
  resolveServiceGallery,
} from './image-resolver';
import { afterEach, beforeEach, vi } from 'vitest';

const companyId = '3110bd3c-5bc4-442d-99f3-e116a40ca81f';
const logoUrl =
  'https://okxqfyoqbhcmflpurfrw.supabase.co/storage/v1/object/public/public-media/company/3110bd3c-5bc4-442d-99f3-e116a40ca81f/logo/logo.png';
const manifestAsset = {
  entityType: 'company',
  entityId: companyId,
  channel: 'company-logo',
  bucket: 'public-media',
  storagePath: `company/${companyId}/logo/logo.png`,
  fileUrl: logoUrl,
  mimeType: 'image/png',
  sha256: 'a'.repeat(64),
};

describe('image-resolver', () => {
  beforeEach(() => {
    // Keep this unit contract deterministic when the full regression job does
    // not load the public Vite environment. The URL is public configuration,
    // not a credential, and the resolver still rejects every other origin.
    vi.stubEnv('VITE_SUPABASE_URL', 'https://okxqfyoqbhcmflpurfrw.supabase.co');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('uses only an exact eligible company-logo manifest entry as fallback', () => {
    const manifest = {
      version: 2,
      tenantSlug: 'js-empregos',
      assets: [manifestAsset],
    };

    expect(resolveCompanyLogoManifestFallback(manifest, companyId)).toBe(
      logoUrl,
    );
    expect(
      resolveCompanyLogoManifestFallback(manifest, 'other-company'),
    ).toBeNull();
    expect(
      resolveCompanyLogoManifestFallback(
        { ...manifest, tenantSlug: 'other-tenant' },
        companyId,
      ),
    ).toBeNull();
  });

  it.each([
    { ...manifestAsset, entityType: 'service' },
    { ...manifestAsset, channel: 'company-hero' },
    { ...manifestAsset, bucket: 'private-documents' },
    { ...manifestAsset, fileUrl: 'http://example.com/logo.png' },
    {
      ...manifestAsset,
      fileUrl: logoUrl.replace('/logo/logo.png', '/logo/other.png'),
    },
    {
      ...manifestAsset,
      fileUrl: logoUrl.replace(
        'okxqfyoqbhcmflpurfrw.supabase.co',
        'example.com',
      ),
    },
    { ...manifestAsset, mimeType: 'image/svg+xml' },
    { ...manifestAsset, storagePath: `company/${companyId}/../logo.png` },
    { ...manifestAsset, sha256: 'not-a-hash' },
  ])('rejects a manifest entry outside the public logo contract', (asset) => {
    expect(
      resolveCompanyLogoManifestFallback(
        { version: 2, tenantSlug: 'js-empregos', assets: [asset] },
        companyId,
      ),
    ).toBeNull();
  });

  it('slug mapeado com capa e galeria', () => {
    const cover = resolveServiceCover(undefined, { slug: 'limpeza' });
    const gallery = resolveServiceGallery(undefined, { slug: 'limpeza' });
    expect(cover).toBe('/images/servicos/limpeza/limpeza.jpg');
    expect(gallery.length).toBeGreaterThan(0);
    expect(gallery[0]).toBe('/images/servicos/limpeza/limpeza.jpg');
  });

  it('caminho existente com extensões diferentes', () => {
    const cover = resolveServiceCover(undefined, { slug: 'facilities' });
    expect(cover).toContain('.webp');
  });

  it('slug sem mapeamento', () => {
    const cover = resolveServiceCover(undefined, { slug: 'slug-inexistente' });
    // cai para fallback global
    expect(cover).toContain('fallback');
  });

  it('URL de galeria proveniente do banco', () => {
    const gallery = resolveServiceGallery(
      [
        'https://example.com/img.jpg',
        '/images/servicos/limpeza/limpeza.jpg',
        '',
      ],
      { slug: 'limpeza' },
    );
    // quando array válido não vazio, retorna o array filtrado (prioridade 1)
    expect(gallery.length).toBe(2);
    expect(gallery).toContain('/images/servicos/limpeza/limpeza.jpg');
    expect(gallery).toContain('https://example.com/img.jpg');
  });

  it('URL real deve ter prioridade sobre mapeamento por slug', () => {
    const realUrl = '/images/servicos/processo-de-rh/processo-de-rh.jpg';
    const cover = resolveServiceCover(realUrl, { slug: 'processo-de-rh' });
    expect(cover).toBe(realUrl);
  });

  it('falha de carregamento e fallback (via resolve)', () => {
    const cover = resolveServiceCover('', { fallbackType: 'servicos' });
    expect(cover).toContain('/images/servicos/fallbacks/servicos.png');
  });

  it('compatibilidade com caminhos explícitos legados', () => {
    const cover = resolveServiceCover('/images/servicos/solucao-rh.jfif');
    expect(cover).toBe('/images/servicos/solucao-rh.jfif');
  });

  it.each([
    [
      'limpeza-de-fachada',
      '/images/servicos/limpeza-fachada.svg',
      '/images/servicos/limpeza-de-fachada/limpeza-de-fachada.webp',
    ],
    [
      'limpeza-de-vidros',
      '/images/servicos/limpeza-vidros.svg',
      '/images/servicos/limpeza-de-vidros/limpeza-de-vidros.jpg',
    ],
    [
      'faxina-diarista',
      '/images/servicos/faxina.svg',
      '/images/servicos/faxina-diarista/faxina.webp',
    ],
    [
      'limpeza-pos-obra',
      '/images/servicos/limpeza-pos-obra.svg',
      '/images/servicos/limpeza-pos-obra/limpeza-pos-obra-banner.jpg',
    ],
    [
      'limpeza-pre-mudanca',
      '/images/servicos/limpeza-pre-mudanca.svg',
      '/images/servicos/limpeza-pre-mudanca/limpeza-pre-mudanca.jpg',
    ],
    [
      'limpeza-pos-mudanca',
      '/images/servicos/limpeza-pos-mudanca.svg',
      '/images/servicos/limpeza-pos-mudanca/limpeza-pos-mudanca.webp',
    ],
  ])(
    'substitui hero CMS ausente por fotografia do mesmo serviço: %s',
    (slug, missingCmsPath, expectedLocalPath) => {
      expect(resolveServiceBanner(missingCmsPath, { slug })).toBe(
        expectedLocalPath,
      );
    },
  );

  it('mantém a URL CMS válida como prioridade para o banner', () => {
    const cmsUrl = 'https://cdn.example.com/limpeza-de-fachada.webp';
    expect(resolveServiceBanner(cmsUrl, { slug: 'limpeza-de-fachada' })).toBe(
      cmsUrl,
    );
  });

  it('mantém vazia a galeria sem imagens reais nem mapeamento aprovado', () => {
    const gallery = resolveServiceGallery([], { slug: 'slug-inexistente' });
    expect(gallery).toEqual([]);
  });
});
