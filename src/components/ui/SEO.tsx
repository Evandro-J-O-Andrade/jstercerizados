import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { SEO_CONFIG } from '@/config';
import { APP_CONFIG } from '@/config';
import {
  buildBreadcrumbSchema,
  buildJobPostingSchema,
  getOrganizationSchema,
  buildWebSiteSchema,
  buildWebPageSchema,
  buildFaqPageSchema,
  SITE_URL,
} from '@/utils/schema';
import type { BreadcrumbItem } from '@/types/seo';
import type { FaqSchemaItem } from '@/utils/schema';
import { buildCanonicalUrl } from '@/utils/canonical-url';

export interface ServiceSchemaInput {
  name: string;
  description: string;
  slug?: string;
  image?: string;
  providerName?: string;
  areaServed?: { '@type': 'City'; name: string };
}

/**
 * Dados editoriais autorais para o schema BlogPosting.
 *
 * Só deve ser informado por conteúdo de fato editorial (blog/artigo). Páginas de
 * vaga usam `jobPosting` e recebem `type="Article"` apenas para `og:type=article`,
 * sem emitir BlogPosting.
 */
export interface ArticleSchemaInput {
  headline: string;
  description?: string;
  image?: string;
  datePublished?: string;
  dateModified?: string;
  authorName?: string;
  slug?: string;
  /**
   * Tipo de `Article` emitido. Guias e artigos do blog usam `BlogPosting`
   * (default); notícias e reportagens usam `NewsArticle`, que descreve
   * acontecimento com data e editoria. A escolha segue a natureza real do
   * conteúdo — não é decorativa.
   */
  schemaType?: 'BlogPosting' | 'NewsArticle';
  /** Editoria seccional (ex.: "Notícias de Emprego"), usada por `NewsArticle`. */
  articleSection?: string;
}

interface SEOProps {
  title?: string;
  description?: string;
  keywords?: string[];
  image?: string;
  imageAlt?: string;
  noindex?: boolean;
  type?: 'WebSite' | 'Organization' | 'FAQPage' | 'Service' | 'Article' | 'WebPage';
  breadcrumbs?: BreadcrumbItem[];
  service?: ServiceSchemaInput;
  article?: ArticleSchemaInput;
  faqItems?: FaqSchemaItem[];
  // Compat: se true e type Service, evita emitir LD-JSON aqui (página pode ter contrato próprio)
  suppressJsonLd?: boolean;
  jobPosting?: {
    title: string;
    description: string;
    datePosted?: string;
    validThrough?: string;
    hiringOrgName?: string;
    hiringOrgUrl?: string;
    hiringOrgLogo?: string;
    city?: string;
    state?: string;
    employmentType?: string;
    workLocationType?: string;
    salaryMin?: number;
    salaryMax?: number;
    salaryUnit?: string;
    benefits?: string[];
    requirements?: string;
    responsibilities?: string;
    image?: string;
    slug: string;
  };
  /** Preferred canonical path when the rendered route differs by an alias. */
  canonicalPath?: string;
}

/** Codifica cada segmento sem duplicar escapes já existentes (assets com espaço). */
function encodeAssetPath(path: string): string {
  return path
    .split('/')
    .map((segment) => {
      try {
        return encodeURIComponent(decodeURIComponent(segment));
      } catch {
        return encodeURIComponent(segment);
      }
    })
    .join('/');
}

function toAbsoluteUrl(value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  const base = APP_CONFIG.url.replace(/\/$/, '');
  const path = value.startsWith('/') ? value : `/${value}`;
  return `${base}${encodeAssetPath(path)}`;
}

export function SEO({
  title,
  description,
  keywords,
  image,
  imageAlt,
  noindex = false,
  type = 'WebPage',
  breadcrumbs,
  jobPosting,
  service,
  article,
  faqItems,
  suppressJsonLd = false,
  canonicalPath,
}: SEOProps) {
  const location = useLocation();
  const baseUrl = APP_CONFIG.url.replace(/\/$/, '');
  const pathname = location.pathname || '/';
  const url = buildCanonicalUrl(canonicalPath ?? pathname, baseUrl);
  const pageTitle = title ?? SEO_CONFIG.title;
  const pageDesc = description ?? SEO_CONFIG.description;
  const pageKeywords = keywords ?? SEO_CONFIG.keywords;
  const pageImage = toAbsoluteUrl(image ?? '/images/brand/og-image.jpg');
  const pageImageAlt = imageAlt || (image ? pageTitle : SEO_CONFIG.title);
  const ogType = type === 'Article' || jobPosting ? 'article' : (type === 'Service' ? 'website' : 'website');

  useEffect(() => {
    document.title = pageTitle;

    const updateMeta = (name: string, content: string) => {
      let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('name', name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    const updateProperty = (property: string, content: string) => {
      let el = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute('property', property);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    updateMeta('description', pageDesc);
    updateMeta('robots', noindex ? 'noindex, nofollow' : 'index, follow');
    updateProperty('og:title', pageTitle);
    updateProperty('og:description', pageDesc);
    updateProperty('og:url', url);
    updateProperty('og:image', pageImage);
    updateProperty('og:image:alt', pageImageAlt);
    updateProperty('og:type', ogType);
    updateProperty('og:site_name', SEO_CONFIG.openGraph.siteName);
    updateProperty('og:locale', SEO_CONFIG.openGraph.locale);
    updateMeta('twitter:card', 'summary_large_image');
    updateMeta('twitter:title', pageTitle);
    updateMeta('twitter:description', pageDesc);
    updateMeta('twitter:image', pageImage);
    updateMeta('twitter:image:alt', pageImageAlt);
    if (SEO_CONFIG.twitter?.site) updateMeta('twitter:site', SEO_CONFIG.twitter.site);

    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', url);
  }, [pageTitle, pageDesc, pageKeywords, pageImage, pageImageAlt, noindex, ogType, url]);

  const graph: unknown[] = [];

  const org = getOrganizationSchema();
  delete (org as Record<string, unknown>)['@context'];
  (org as Record<string, unknown>)['@id'] = SITE_URL + '/#organization';
  graph.push(org);

  const site = buildWebSiteSchema() as unknown as Record<string, unknown>;
  delete site['@context'];
  site['@id'] = SITE_URL + '/#website';
  site['publisher'] = { '@id': SITE_URL + '/#organization' };
  graph.push(site);

  const pageNode = buildWebPageSchema({ url, name: pageTitle, description: pageDesc, type: type === 'FAQPage' ? 'FAQPage' : 'WebPage' }) as Record<string, unknown>;
  if (type === 'FAQPage' && faqItems) {
    pageNode.mainEntity = buildFaqPageSchema(faqItems).mainEntity;
  }
  graph.push(pageNode);

  if (breadcrumbs && breadcrumbs.length > 0) {
    const bc = buildBreadcrumbSchema(breadcrumbs) as unknown as Record<string, unknown>;
    delete bc['@context'];
    graph.push(bc);
  }

  if (type === 'Service' && service) {
    const svc: Record<string, unknown> = {
      '@type': 'Service',
      name: service.name,
      description: service.description,
      url: url,
      provider: { '@id': SITE_URL + '/#organization' },
    };
    if (service.image) svc.image = service.image;
    if (service.areaServed) svc.areaServed = service.areaServed;
    graph.push(svc);
  }

  if (jobPosting) {
    const jp = buildJobPostingSchema(jobPosting) as unknown as Record<string, unknown> | null;
    if (jp) {
      delete jp['@context'];
      graph.push(jp);
    }
  }

  // BlogPosting apenas para conteúdo editorial de fato.
  //
  // Uma página de vaga passa `type="Article"` só para obter `og:type=article`,
  // mas já emite `JobPosting` com os dados reais da vaga; sem a guarda
  // `!jobPosting` o graph sairia com dois tipos concorrentes para a mesma URL
  // (BlogPosting + JobPosting), o que é inconsistente para o indexador.
  if ((article || type === 'Article') && !jobPosting) {
    const artSource = article || {
      headline: pageTitle,
      description: pageDesc,
      image: pageImage,
    };
    const art: Record<string, unknown> = {
      '@type': artSource.schemaType || 'BlogPosting',
      headline: artSource.headline || pageTitle,
      description: artSource.description || pageDesc,
      url,
      mainEntityOfPage: { '@type': 'WebPage', '@id': url },
      publisher: { '@id': SITE_URL + '/#organization' },
    };
    if (artSource.articleSection) {
      art.articleSection = artSource.articleSection;
    }
    if (artSource.image || pageImage) art.image = [toAbsoluteUrl(artSource.image || pageImage)];
    if (artSource.datePublished) art.datePublished = artSource.datePublished;
    if (artSource.dateModified || artSource.datePublished) {
      art.dateModified = artSource.dateModified || artSource.datePublished;
    }
    if (artSource.authorName) {
      art.author = { '@type': 'Person', name: artSource.authorName };
    }
    graph.push(art);
  }

  if (suppressJsonLd) return null;

  const schemaOrg = { '@context': 'https://schema.org', '@graph': graph };

  return (
    <script
      type="application/ld+json"
      data-seo-runtime="1"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaOrg).replace(/</g, '\\u003c') }}
    />
  );
}
