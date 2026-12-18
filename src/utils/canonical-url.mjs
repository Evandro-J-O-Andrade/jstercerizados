const DEFAULT_SITE_URL = 'https://jsempregos.com.br';

/** Normalize an HTML route pathname to the site's trailing-slash policy. */
export function normalizeHtmlPath(pathname) {
  const input = String(pathname ?? '/').trim() || '/';
  const suffixAt = input.search(/[?#]/);
  const pathPart = suffixAt < 0 ? input : input.slice(0, suffixAt);
  const suffix = suffixAt < 0 ? '' : input.slice(suffixAt);
  const path = pathPart.startsWith('/') ? pathPart : `/${pathPart}`;
  if (path === '/') return `/${suffix}`;
  return `${path.replace(/\/+$/, '')}/${suffix}`;
}

/** Build an absolute canonical URL for an HTML route. */
export function buildCanonicalUrl(pathname, siteUrl = DEFAULT_SITE_URL) {
  const base = new URL(siteUrl);
  const path = String(pathname ?? '/').trim() || '/';
  const url = new URL(path.startsWith('/') ? path : `/${path}`, base);
  url.hash = '';
  url.pathname = normalizeHtmlPath(url.pathname);
  return url.toString();
}

/** Normalize sitemap URLs: HTML routes get a slash, static files keep theirs. */
export function normalizeSitemapUrl(location) {
  const url = new URL(String(location ?? ''));
  if (url.protocol !== 'https:') throw new Error('URL não-HTTPS');
  url.hash = '';
  const pathname = url.pathname || '/';
  const lastSegment = pathname.split('/').pop() || '';
  const isStaticFile = /\.[a-z0-9]+$/i.test(lastSegment);
  if (!isStaticFile) url.pathname = normalizeHtmlPath(pathname);
  return url.toString();
}

/** Add the slash only when an internal href matches a known published HTML route. */
export function normalizeInternalHtmlHref(href, knownHtmlPaths, siteUrl = DEFAULT_SITE_URL) {
  const value = String(href ?? '');
  if (!value.startsWith('/') || value.startsWith('//')) return value;

  const base = new URL(siteUrl);
  const url = new URL(value, base);
  if (url.origin !== base.origin) return value;

  const known = new Set((knownHtmlPaths || []).map(normalizeHtmlPath));
  const canonicalPath = normalizeHtmlPath(url.pathname);
  if (!known.has(canonicalPath)) return value;
  return `${canonicalPath}${url.search}${url.hash}`;
}
