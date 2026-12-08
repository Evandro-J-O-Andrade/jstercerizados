/**
 * Link Discovery Map — J&S Empregos
 *
 * Mapeia links internos e suas relações semânticas.
 * Detecta links quebrados, páginas órfãs, âncoras inválidas.
 */

export type LinkType = 'internal' | 'external' | 'anchor' | 'social' | 'cta';

export type LinkStatus = 'valid' | 'broken' | 'redirect' | 'orphan';

export interface LinkEntry {
  sourceEntity: string;
  sourceUrl: string;
  anchorText: string;
  href: string;
  destinationUrl: string;
  destinationType: string;
  fragment?: string;
  canonicalDestination?: string;
  httpStatus?: number;
  isRedirect: boolean;
  semanticContext: string;
  regionalContext?: string;
}

export interface LinkDiscoveryReport {
  totalLinks: number;
  validLinks: number;
  brokenLinks: number;
  redirectLinks: number;
  orphanPages: string[];
  invalidAnchors: string[];
  entries: LinkEntry[];
}

export function classifyLink(href: string): LinkType {
  if (href.startsWith('#')) return 'anchor';
  if (href.startsWith('http') && !href.includes('jsempregos.com.br')) {
    return 'external';
  }
  if (
    href.includes('whatsapp') ||
    href.includes('facebook') ||
    href.includes('instagram')
  ) {
    return 'social';
  }
  if (href.includes('#orcamento') || href.includes('#candidatura')) {
    return 'cta';
  }
  return 'internal';
}

export function extractFragment(href: string): string | undefined {
  const hashIndex = href.indexOf('#');
  if (hashIndex === -1) return undefined;
  return href.substring(hashIndex + 1);
}

export function isTrackableLink(href: string): boolean {
  return !!href && href !== '#' && href !== 'javascript:void(0)';
}

export function validateLinkEntry(entry: LinkEntry): string[] {
  const errors: string[] = [];

  if (!entry.href) errors.push('href ausente');
  if (!entry.destinationUrl) errors.push('destinationUrl ausente');
  if (!entry.anchorText) errors.push('anchorText ausente');
  if (!isTrackableLink(entry.href)) errors.push('link não rastreável');
  if (entry.isRedirect && !entry.canonicalDestination) {
    errors.push('redirect sem canonical de destino');
  }

  return errors;
}
