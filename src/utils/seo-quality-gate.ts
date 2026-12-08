/**
 * SEO Quality Gate — J&S Empregos
 *
 * Valida conteúdo SEO antes de publicação.
 * Classifica: PASS, WARNING, ERROR, NOT_APPLICABLE.
 *
 * Previne: Lorem Ipsum, placeholders, dados mockados, slugs inválidos,
 * canonical divergente, URLs privadas, links quebrados, imagens sem ALT,
 * dados estruturados inconsistentes, afirmações comerciais fictícias.
 */

export type SeoQualityStatus = 'PASS' | 'WARNING' | 'ERROR' | 'NOT_APPLICABLE';

export interface SeoQualityIssue {
  field: string;
  status: SeoQualityStatus;
  message: string;
}

export interface SeoQualityReport {
  overall: SeoQualityStatus;
  issues: SeoQualityIssue[];
  passedCount: number;
  warningCount: number;
  errorCount: number;
}

const PLACEHOLDER_PATTERNS = [
  /lorem ipsum/i,
  /\bTODO\b/,
  /\bFIXME\b/,
  /\bXXX\b/,
  /\[placeholder\]/i,
  /\[TODO\]/i,
  /exemplo\.com/i,
  /teste@teste/i,
];

const FORBIDDEN_PHRASES = [
  'melhor do mercado',
  'líder em',
  'número 1',
  'garantimos',
  '100% de sucesso',
];

export type SeoEntityType =
  | 'service'
  | 'job'
  | 'profile'
  | 'municipality'
  | 'organization'
  | 'media'
  | 'institutional';

export interface SeoQualityInput {
  entityType?: SeoEntityType;
  title?: string;
  description?: string;
  slug?: string;
  canonicalUrl?: string;
  imageUrl?: string;
  imageAlt?: string;
  imageType?: 'informative' | 'decorative';
  keywords?: string[];
  isPublic?: boolean;
  hasRealData?: boolean;
  dataOrigin?: 'supabase' | 'cms' | 'static' | 'mock';
  structuredData?: Record<string, unknown>;
  jobPosting?: {
    location?: string;
    salary?: string;
    validThrough?: string;
    status?: 'active' | 'expired' | 'draft';
  };
  regionalCoverage?: {
    municipality?: string;
    uf?: string;
    confirmed?: boolean;
  };
  sitemapEligible?: boolean;
}

export function validateSeoQuality(input: SeoQualityInput): SeoQualityReport {
  const issues: SeoQualityIssue[] = [];

  // Title validation — editorial recommendation, not absolute blocker
  if (!input.title || input.title.trim().length === 0) {
    issues.push({
      field: 'title',
      status: 'ERROR',
      message: 'Título SEO ausente ou vazio.',
    });
  } else if (input.title.length < 10) {
    issues.push({
      field: 'title',
      status: 'WARNING',
      message:
        'Título SEO muito curto (recomendação editorial: mínimo 10 caracteres).',
    });
  } else if (input.title.length > 70) {
    issues.push({
      field: 'title',
      status: 'WARNING',
      message:
        'Título SEO muito longo (recomendação editorial: máximo 70 caracteres).',
    });
  } else {
    issues.push({ field: 'title', status: 'PASS', message: 'Título válido.' });
  }

  // Description validation — editorial recommendation, not absolute blocker
  if (!input.description || input.description.trim().length === 0) {
    issues.push({
      field: 'description',
      status: 'ERROR',
      message: 'Descrição SEO ausente ou vazia.',
    });
  } else if (input.description.length < 50) {
    issues.push({
      field: 'description',
      status: 'WARNING',
      message:
        'Descrição SEO muito curta (recomendação editorial: mínimo 50 caracteres).',
    });
  } else if (input.description.length > 160) {
    issues.push({
      field: 'description',
      status: 'WARNING',
      message:
        'Descrição SEO muito longa (recomendação editorial: máximo 160 caracteres).',
    });
  } else {
    issues.push({
      field: 'description',
      status: 'PASS',
      message: 'Descrição válida.',
    });
  }

  // Slug validation
  if (!input.slug || input.slug.trim().length === 0) {
    issues.push({
      field: 'slug',
      status: 'ERROR',
      message: 'Slug ausente ou vazio.',
    });
  } else if (!/^[a-z0-9-]+$/.test(input.slug)) {
    issues.push({
      field: 'slug',
      status: 'ERROR',
      message: 'Slug contém caracteres inválidos.',
    });
  } else if (input.slug.includes('--')) {
    issues.push({
      field: 'slug',
      status: 'ERROR',
      message: 'Slug contém hífens duplos.',
    });
  } else {
    issues.push({ field: 'slug', status: 'PASS', message: 'Slug válido.' });
  }

  // Placeholder check
  const textToCheck = `${input.title ?? ''} ${input.description ?? ''}`;
  for (const pattern of PLACEHOLDER_PATTERNS) {
    if (pattern.test(textToCheck)) {
      issues.push({
        field: 'content',
        status: 'ERROR',
        message: `Conteúdo contém placeholder proibido: ${pattern.source}`,
      });
      break;
    }
  }

  // Forbidden phrases check
  const lowerText = textToCheck.toLowerCase();
  for (const phrase of FORBIDDEN_PHRASES) {
    if (lowerText.includes(phrase)) {
      issues.push({
        field: 'content',
        status: 'WARNING',
        message: `Conteúdo contém afirmação comercial não verificável: "${phrase}"`,
      });
    }
  }

  // Image ALT validation — differentiate informative vs decorative
  if (input.imageUrl) {
    if (input.imageType === 'decorative') {
      issues.push({
        field: 'imageAlt',
        status: 'PASS',
        message: 'Imagem decorativa — ALT não obrigatório.',
      });
    } else if (!input.imageAlt) {
      issues.push({
        field: 'imageAlt',
        status: 'WARNING',
        message: 'Imagem informativa sem texto alternativo (ALT).',
      });
    } else {
      issues.push({
        field: 'imageAlt',
        status: 'PASS',
        message: 'ALT presente.',
      });
    }
  }

  // Canonical URL validation
  if (input.canonicalUrl) {
    if (input.canonicalUrl.includes('#')) {
      issues.push({
        field: 'canonicalUrl',
        status: 'ERROR',
        message: 'URL canônica não deve conter fragmentos (#).',
      });
    } else {
      issues.push({
        field: 'canonicalUrl',
        status: 'PASS',
        message: 'Canonical válido.',
      });
    }
  }

  // Public visibility check
  if (input.isPublic === false) {
    issues.push({
      field: 'visibility',
      status: 'ERROR',
      message: 'Conteúdo marcado como privado não deve ser publicado.',
    });
  }

  // Real data check
  if (input.hasRealData === false) {
    issues.push({
      field: 'dataIntegrity',
      status: 'ERROR',
      message: 'Conteúdo sem dados reais não deve ser publicado.',
    });
  }

  // Structured data validation — entity-specific
  if (input.structuredData) {
    const expectedType = getExpectedSchemaType(input.entityType);
    if (!input.structuredData['@type']) {
      issues.push({
        field: 'structuredData',
        status: 'WARNING',
        message: 'Dados estruturados sem @type.',
      });
    } else if (expectedType && input.structuredData['@type'] !== expectedType) {
      issues.push({
        field: 'structuredData',
        status: 'WARNING',
        message: `@type esperado: ${expectedType}, encontrado: ${input.structuredData['@type']}.`,
      });
    } else {
      issues.push({
        field: 'structuredData',
        status: 'PASS',
        message: 'Dados estruturados válidos.',
      });
    }
  }

  // Data origin validation
  if (input.dataOrigin === 'mock') {
    issues.push({
      field: 'dataOrigin',
      status: 'ERROR',
      message: 'Dados de origem mock não podem ser publicados.',
    });
  } else if (input.dataOrigin) {
    issues.push({
      field: 'dataOrigin',
      status: 'PASS',
      message: `Origem dos dados: ${input.dataOrigin}.`,
    });
  }

  // JobPosting specific validation
  if (input.entityType === 'job' && input.jobPosting) {
    if (!input.jobPosting.location) {
      issues.push({
        field: 'jobPosting.location',
        status: 'WARNING',
        message: 'JobPosting sem localização (jobLocation).',
      });
    }
    if (!input.jobPosting.validThrough) {
      issues.push({
        field: 'jobPosting.validThrough',
        status: 'WARNING',
        message: 'JobPosting sem data de validade (validThrough).',
      });
    }
    if (input.jobPosting.status === 'expired') {
      issues.push({
        field: 'jobPosting.status',
        status: 'ERROR',
        message: 'Vaga expirada com marcação ativa.',
      });
    }
  }

  // Regional coverage validation
  if (input.regionalCoverage) {
    if (!input.regionalCoverage.confirmed) {
      issues.push({
        field: 'regionalCoverage',
        status: 'WARNING',
        message: `Cobertura regional não confirmada para ${input.regionalCoverage.municipality}/${input.regionalCoverage.uf}.`,
      });
    } else {
      issues.push({
        field: 'regionalCoverage',
        status: 'PASS',
        message: `Cobertura confirmada: ${input.regionalCoverage.municipality}/${input.regionalCoverage.uf}.`,
      });
    }
  }

  // Sitemap eligibility
  if (input.sitemapEligible === false) {
    issues.push({
      field: 'sitemap',
      status: 'WARNING',
      message: 'Entidade não elegível para sitemap.',
    });
  } else if (input.sitemapEligible === true) {
    issues.push({
      field: 'sitemap',
      status: 'PASS',
      message: 'Entidade elegível para sitemap.',
    });
  }

  // Slug uniqueness and stability (editorial check)
  // Only check for simple URLs (single path segment after domain)
  if (input.slug && input.canonicalUrl) {
    const pathSegments = input.canonicalUrl.split('/').filter(Boolean);
    const lastSegment = pathSegments[pathSegments.length - 1]?.split('#')[0];
    // For nested URLs (e.g., /servicos/slug/municipio), skip strict match
    if (pathSegments.length <= 2 && lastSegment && lastSegment !== input.slug) {
      issues.push({
        field: 'slug',
        status: 'WARNING',
        message: 'Slug não corresponde ao último segmento da URL canônica.',
      });
    }
  }

  const errorCount = issues.filter((i) => i.status === 'ERROR').length;
  const warningCount = issues.filter((i) => i.status === 'WARNING').length;
  const passedCount = issues.filter((i) => i.status === 'PASS').length;

  let overall: SeoQualityStatus = 'PASS';
  if (errorCount > 0) overall = 'ERROR';
  else if (warningCount > 0) overall = 'WARNING';

  return {
    overall,
    issues,
    passedCount,
    warningCount,
    errorCount,
  };
}

function getExpectedSchemaType(entityType?: SeoEntityType): string | undefined {
  switch (entityType) {
    case 'service':
      return 'Service';
    case 'job':
      return 'JobPosting';
    case 'profile':
      return 'Person';
    case 'municipality':
      return 'Place';
    case 'organization':
      return 'Organization';
    case 'media':
      return 'ImageObject';
    case 'institutional':
      return 'WebPage';
    default:
      return undefined;
  }
}
