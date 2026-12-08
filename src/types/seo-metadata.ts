/**
 * SEO Metadata Registry — J&S Empregos
 *
 * Contrato canônico de metadados SEO por entidade.
 * Proposta de schema — não é uma migration autorizada.
 * O Codex deve verificar se já existe estrutura equivalente no Supabase.
 */

export type SeoEntityType =
  | 'home'
  | 'sobre'
  | 'faq'
  | 'service'
  | 'job'
  | 'profile'
  | 'municipality'
  | 'organization'
  | 'media'
  | 'institutional'
  | 'blog'
  | 'news'
  | 'course'
  | 'platform';

export type SeoRobotsPolicy =
  'index,follow' | 'noindex,follow' | 'index,nofollow' | 'noindex,nofollow';

export type SeoPublicationStatus =
  'draft' | 'review' | 'published' | 'archived';

export interface SeoMetadata {
  id: string;
  tenantId: string;
  entityId: string;
  entityType: SeoEntityType;
  locale: string;

  // Core metadata
  seoTitle: string;
  seoDescription: string;
  canonicalPath: string;
  robotsPolicy: SeoRobotsPolicy;

  // Open Graph
  ogTitle?: string;
  ogDescription?: string;
  ogMediaId?: string;
  ogImageAlt?: string;

  // Twitter Cards
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';

  // Editorial
  editorialTopics?: string[];
  schemaType?: string;
  schemaConfig?: Record<string, unknown>;

  // Publication
  publicationStatus: SeoPublicationStatus;
  revision: number;
  createdAt: string;
  updatedAt: string;

  // Audit
  createdBy?: string;
  updatedBy?: string;
}

export interface SeoMetadataInput {
  tenantId: string;
  entityId: string;
  entityType: SeoEntityType;
  locale?: string;
  seoTitle: string;
  seoDescription: string;
  canonicalPath: string;
  robotsPolicy?: SeoRobotsPolicy;
  ogTitle?: string;
  ogDescription?: string;
  ogMediaId?: string;
  ogImageAlt?: string;
  twitterCard?: 'summary' | 'summary_large_image' | 'app' | 'player';
  editorialTopics?: string[];
  schemaType?: string;
  schemaConfig?: Record<string, unknown>;
  publicationStatus?: SeoPublicationStatus;
}

export interface SeoMetadataResolution {
  metadata: SeoMetadata | null;
  source: 'entity' | 'module' | 'global' | 'fallback';
  resolvedAt: string;
}

export interface SeoGlobalIdentity {
  companyName: string;
  tradingName: string;
  domain: string;
  locale: string;
  logoUrl?: string;
  socialProfiles?: {
    facebook?: string;
    instagram?: string;
    linkedin?: string;
    youtube?: string;
    whatsapp?: string;
  };
  googleBusinessProfile?: {
    placeId?: string;
    reviewUrl?: string;
    mapsUrl?: string;
  };
  technologyProvider?: {
    name: string;
    url: string;
  };
}
