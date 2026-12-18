export interface RegionalEditorialArea {
  headline?: string | null;
  description?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
}

export interface RegionalEditorialService {
  id?: string | null;
  description?: string | null;
  shortDescription?: string | null;
  short_description?: string | null;
}

export interface RegionalEditorialContext {
  relatedServiceIds?: readonly string[];
  publishedJobIds?: readonly string[];
}

export type RegionalEditorialEvaluation = {
  eligible: boolean;
  reason: 'missing_or_thin_regional_editorial' | 'insufficient_regional_context' | null;
  missingFields: string[];
};

export function evaluateRegionalEditorialContent(
  area: RegionalEditorialArea | null | undefined,
  service?: RegionalEditorialService | null,
  context?: RegionalEditorialContext,
): RegionalEditorialEvaluation;

export function isRegionalEditorialIndexable(
  area: RegionalEditorialArea | null | undefined,
  service?: RegionalEditorialService | null,
  context?: RegionalEditorialContext,
): boolean;
