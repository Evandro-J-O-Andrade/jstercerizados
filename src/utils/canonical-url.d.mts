export function normalizeHtmlPath(pathname: string): string;
export function buildCanonicalUrl(pathname: string, siteUrl?: string): string;
export function normalizeSitemapUrl(location: string): string;
export function normalizeInternalHtmlHref(
  href: string,
  knownHtmlPaths: readonly string[],
  siteUrl?: string,
): string;
