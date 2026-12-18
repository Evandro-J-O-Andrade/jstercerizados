const MIN_DESCRIPTION_LENGTH = 80;

function valueOf(record, ...keys) {
  for (const key of keys) {
    const value = record?.[key];
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return '';
}

function normalizeEditorialText(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Organic eligibility is distinct from commercial coverage and navigation.
 * A published regional description may reuse service copy when additional
 * published local facts (other covered services or real local vacancies) make
 * the page useful. This helper never removes commercial links.
 */
export function evaluateRegionalEditorialContent(area, service = {}, context = {}) {
  const description = valueOf(area, 'description');
  if (normalizeEditorialText(description).length < MIN_DESCRIPTION_LENGTH) {
    return {
      eligible: false,
      reason: 'missing_or_thin_regional_editorial',
      missingFields: ['description'],
    };
  }

  const serviceId = valueOf(service, 'id');
  const relatedServiceIds = Array.isArray(context?.relatedServiceIds)
    ? [...new Set(context.relatedServiceIds.filter((id) => typeof id === 'string' && id.trim()))]
    : [];
  const hasOtherPublishedService = relatedServiceIds.some((id) => id !== serviceId);
  const publishedJobIds = Array.isArray(context?.publishedJobIds)
    ? context.publishedJobIds.filter((id) => typeof id === 'string' && id.trim())
    : [];

  if (!hasOtherPublishedService && publishedJobIds.length === 0) {
    return { eligible: false, reason: 'insufficient_regional_context', missingFields: [] };
  }

  return { eligible: true, reason: null, missingFields: [] };
}

export function isRegionalEditorialIndexable(area, service = {}, context = {}) {
  return evaluateRegionalEditorialContent(area, service, context).eligible;
}
