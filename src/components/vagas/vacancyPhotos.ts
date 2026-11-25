import {
  VACANCY_MEDIA_MANIFEST,
  type VacancyMediaPurpose,
  type VacancyPhoto,
} from './vacancyMediaManifest';

export type { VacancyPhoto } from './vacancyMediaManifest';

const PUBLIC_VACANCY_ORIGIN = 'https://jsempregos.com.br';

/** Banner institucional do portal (fotografia sem texto). */
export const VACANCY_PORTAL_BANNER =
  '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp';

export interface VacancyPhotoResolution {
  photo: VacancyPhoto | null;
  illustrative: boolean;
}

/**
 * Identifica URLs do acervo para que campos de mídia da vaga ou da empresa
 * também passem pela seleção editorial de finalidade, slug e aprovação.
 */
export function isVacancyPhotoUrl(url: string): boolean {
  try {
    const path = decodeURIComponent(
      new URL(url, PUBLIC_VACANCY_ORIGIN).pathname,
    )
      .replace(/\\/g, '/')
      .toLowerCase();

    const segments: string[] = [];
    for (const segment of path.split('/')) {
      if (segment === '..') segments.pop();
      else if (segment && segment !== '.') segments.push(segment);
    }
    if (segments.length < 2) return false;

    const assetPath = segments.slice(-2).join('/');
    return VACANCY_MEDIA_MANIFEST.some(({ src }) =>
      src.endsWith(`/${assetPath}`),
    );
  } catch {
    return false;
  }
}

/** URLs locais e canônicas têm a mesma identidade por origem e pathname. */
export function isSameVacancyMediaUrl(
  imageUrl: string,
  otherUrl: string | null | undefined,
): boolean {
  const candidate = otherUrl?.trim();
  if (!candidate) return false;
  if (imageUrl === candidate) return true;

  try {
    const image = new URL(imageUrl, PUBLIC_VACANCY_ORIGIN);
    const other = new URL(candidate, PUBLIC_VACANCY_ORIGIN);
    return (
      image.origin !== 'null' &&
      image.origin === other.origin &&
      decodeURI(image.pathname) === decodeURI(other.pathname)
    );
  } catch {
    return false;
  }
}

export function resolveVacancyPhoto(
  input: {
    slug?: string | null;
    category?: string | null;
  },
  purpose: VacancyMediaPurpose = 'hero',
  excludedSource?: string,
): VacancyPhotoResolution {
  const slug = input.slug?.trim();
  const category = input.category?.trim();
  const approved = VACANCY_MEDIA_MANIFEST.filter(
    (photo) =>
      photo.approvedForPublication &&
      photo.purposes.includes(purpose) &&
      photo.source !== excludedSource,
  );

  let photo: VacancyPhoto | null = null;
  if (slug) {
    const bySlug = approved.filter((entry) => entry.slugs?.includes(slug));
    photo =
      bySlug.find((entry) =>
        entry.src.toLowerCase().includes(`/${slug}/`.toLowerCase()),
      ) ??
      bySlug[0] ??
      null;
  }
  if (!photo && category) {
    photo =
      approved.find((entry) => entry.categoryFallback === category) ?? null;
  }

  return { photo, illustrative: photo?.illustrative ?? false };
}
