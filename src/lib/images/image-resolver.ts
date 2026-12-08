import { SERVICE_IMAGES } from '@/content/assets';
import { IMAGE_FALLBACKS } from '@/config/imageFallbacks';
import { SERVICE_IMAGE_MAP } from './service-image-map';

/**
 * Prioridades de resolução (não substitui SafeImage; apenas resolve src):
 * 1. URL/string válida (http(s) ou caminho /images/* proveniente de fonte confiável - ex.: media_assets)
 * 2. Mapeamento local explícito por slug/entity
 * 3. SERVICE_IMAGES legado (compatibilidade retroativa)
 * 4. fallback por categoria (IMAGE_FALLBACKS)
 * 5. fallback global (IMAGE_FALLBACKS.global)
 */

export const GALLERY_PLACEHOLDERS: string[] = [];

function isLocalImagePath(p: unknown): p is string {
  if (typeof p !== 'string') return false;
  const s = p.trim();
  if (s.length === 0) return false;
  if (s.startsWith('http://') || s.startsWith('https://')) return true;
  if (s.startsWith('/images/')) return true;
  return false;
}

export function resolveImagePath(
  input: unknown,
  opts?: {
    slug?: string;
    fallbackType?: keyof typeof IMAGE_FALLBACKS;
  },
): string {
  // 1. URL/caminho válido
  if (isLocalImagePath(input)) {
    return (input as string).trim();
  }

  // 2. Mapeamento local por slug
  if (opts?.slug) {
    const key = opts.slug;
    const mapped = SERVICE_IMAGE_MAP[key];
    if (mapped?.cover) {
      return mapped.cover;
    }
  }

  // 3. SERVICE_IMAGES legado
  if (opts?.slug) {
    const key = opts.slug as keyof typeof SERVICE_IMAGES;
    const legacy = SERVICE_IMAGES[key];
    if (typeof legacy === 'string' && legacy.trim().length > 0) {
      return legacy.trim();
    }
  }

  // 4. fallback por categoria
  if (opts?.fallbackType && IMAGE_FALLBACKS[opts.fallbackType]) {
    return IMAGE_FALLBACKS[opts.fallbackType];
  }

  // 5. fallback global
  return IMAGE_FALLBACKS.global;
}

export function resolveServiceCover(
  input: unknown,
  opts?: {
    slug?: string;
    fallbackType?: keyof typeof IMAGE_FALLBACKS;
  },
): string {
  // 1. URL/caminho válido (real image from DB/page content) - must take priority
  if (isLocalImagePath(input)) {
    return (input as string).trim();
  }

  // 2. Mapeamento local por slug
  if (opts?.slug) {
    const mapped = SERVICE_IMAGE_MAP[opts.slug];
    if (mapped?.cover) {
      return mapped.cover;
    }
  }

  // 3. SERVICE_IMAGES legado
  if (opts?.slug) {
    const key = opts.slug as keyof typeof SERVICE_IMAGES;
    const legacy = SERVICE_IMAGES[key];
    if (typeof legacy === 'string' && legacy.trim().length > 0) {
      return legacy.trim();
    }
  }

  // 4. fallback por categoria
  if (opts?.fallbackType && IMAGE_FALLBACKS[opts.fallbackType]) {
    return IMAGE_FALLBACKS[opts.fallbackType];
  }

  // 5. fallback global
  return IMAGE_FALLBACKS.global;
}

export function resolveServiceGallery(
  gallery: unknown,
  opts?: {
    slug?: string;
    fallbackType?: keyof typeof IMAGE_FALLBACKS;
  },
): string[] {
  // 1. Galeria válida vinda do banco (array de strings)
  if (Array.isArray(gallery)) {
    const valid = gallery
      .filter((g): g is string => typeof g === 'string')
      .map((g) => g.trim())
      .filter((g) => g.length > 0 && isLocalImagePath(g));
    if (valid.length > 0) {
      return valid;
    }
  }

  // 2. Mapeamento local confirmado
  if (opts?.slug) {
    const mapped = SERVICE_IMAGE_MAP[opts.slug];
    if (mapped?.gallery && mapped.gallery.length > 0) {
      return mapped.gallery;
    }
  }

  // 3. Fallbacks existentes (placeholders) - identificados como placeholders
  return [...GALLERY_PLACEHOLDERS];
}

/**
 * Resolve a imagem de banner panorâmico de um serviço.
 * Prioridade: 1) imagem do serviço (se for caminho local), 2) mapeamento SERVICE_IMAGE_MAP,
 * 3) fallback global. Nunca retorna SVG genérico como banner.
 */
export function resolveServiceBanner(
  input: unknown,
  opts?: {
    slug?: string;
    fallbackType?: keyof typeof IMAGE_FALLBACKS;
  },
): string {
  // 1. URL/caminho válido vindo do serviço
  if (isLocalImagePath(input)) {
    const inputPath = (input as string).trim();
    const mapped = opts?.slug ? SERVICE_IMAGE_MAP[opts.slug] : undefined;
    const isKnownUnavailableHero =
      mapped?.invalidHeroPaths?.includes(inputPath);

    if (!isKnownUnavailableHero) {
      return inputPath;
    }
  }

  // 2. Mapeamento local por slug
  if (opts?.slug) {
    const mapped = SERVICE_IMAGE_MAP[opts.slug];
    if (mapped?.banner) {
      return mapped.banner;
    }
  }

  // 3. Fallback global
  return IMAGE_FALLBACKS.global;
}

/**
 * Resolve o object-position para a cover de um serviço.
 * Retorna o valor do mapeamento ou um default sensível ('center 35%' para evitar corte de rostos).
 */
export function resolveServiceCoverObjectPosition(opts?: {
  slug?: string;
}): string {
  if (opts?.slug) {
    const mapped = SERVICE_IMAGE_MAP[opts.slug];
    if (mapped?.coverObjectPosition) {
      return mapped.coverObjectPosition;
    }
  }
  return 'center 35%';
}

/**
 * Resolve o object-position para o banner de um serviço.
 */
export function resolveServiceBannerObjectPosition(opts?: {
  slug?: string;
}): string {
  if (opts?.slug) {
    const mapped = SERVICE_IMAGE_MAP[opts.slug];
    if (mapped?.bannerObjectPosition) {
      return mapped.bannerObjectPosition;
    }
  }
  return 'center 30%';
}

/**
 * Resolve object-positions para a galeria de um serviço.
 * Retorna um mapa de URL -> objectPosition.
 */
export function resolveServiceGalleryObjectPositions(opts?: {
  slug?: string;
}): Record<string, string> {
  if (opts?.slug) {
    const mapped = SERVICE_IMAGE_MAP[opts.slug];
    if (mapped?.galleryObjectPositions) {
      return mapped.galleryObjectPositions;
    }
  }
  return {};
}
