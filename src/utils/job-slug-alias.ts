import aliases from '@/config/public-job-slug-aliases.json';

const PUBLIC_JOB_SLUG_ALIASES: Readonly<Record<string, string>> = aliases;

export function canonicalizePublicJobSlug(slug: string): string {
  return PUBLIC_JOB_SLUG_ALIASES[slug] ?? slug;
}

export function getLegacyPublicJobSlug(canonicalSlug: string): string | null {
  const match = Object.entries(PUBLIC_JOB_SLUG_ALIASES).find(
    ([, currentSlug]) => currentSlug === canonicalSlug,
  );

  return match?.[0] ?? null;
}
