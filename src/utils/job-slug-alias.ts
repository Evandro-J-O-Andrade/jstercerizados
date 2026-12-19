import aliases from '@/config/public-job-slug-aliases.json';
import { normalizeHtmlPath } from '@/utils/canonical-url';

const PUBLIC_JOB_SLUG_ALIASES: Readonly<Record<string, string>> = aliases;

export function canonicalizePublicJobSlug(slug: string): string {
  return PUBLIC_JOB_SLUG_ALIASES[slug] ?? slug;
}

/** Return a public vacancy route using its stable slug and trailing-slash policy. */
export function buildPublicJobPath(slug: string, suffix = ''): string {
  const canonicalSlug = canonicalizePublicJobSlug(slug);
  return normalizeHtmlPath(`/vagas/${encodeURIComponent(canonicalSlug)}${suffix}`);
}

/** Canonicalize an internal vacancy URL while preserving query and fragment. */
export function canonicalizePublicJobHref(href: string): string {
  if (!href.startsWith('/vagas')) return href;

  const suffixAt = href.search(/[?#]/);
  const pathname = suffixAt < 0 ? href : href.slice(0, suffixAt);
  const suffix = suffixAt < 0 ? '' : href.slice(suffixAt);
  if (pathname === '/vagas' || pathname === '/vagas/') {
    return normalizeHtmlPath(`/vagas${suffix}`);
  }
  if (!pathname.startsWith('/vagas/')) return href;

  const encodedSlug = pathname.slice('/vagas/'.length).replace(/\/+$/, '');
  if (!encodedSlug) return normalizeHtmlPath(`/vagas${suffix}`);
  try {
    return buildPublicJobPath(decodeURIComponent(encodedSlug), suffix);
  } catch {
    return href;
  }
}

export function getLegacyPublicJobSlug(canonicalSlug: string): string | null {
  const match = Object.entries(PUBLIC_JOB_SLUG_ALIASES).find(
    ([, currentSlug]) => currentSlug === canonicalSlug,
  );

  return match?.[0] ?? null;
}
