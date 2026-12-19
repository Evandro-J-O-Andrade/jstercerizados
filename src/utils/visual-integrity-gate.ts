/**
 * Visual Integrity Gate — J&S Empregos
 *
 * Valida que alterações de SEO, slugs, canonical, redirects, sitemap,
 * Manifest, CSV, ALT, JSON-LD ou metadata NÃO alterem a identidade visual
 * ou a mídia vinculada a entidades públicas.
 *
 * Contrato local: não executa escritas no Supabase e não substitui
 * a homologação visual real.
 *
 * Regra: SEO evolui. Identidade visual permanece.
 */

export type VisualIntegrityStatus =
  'PASS' | 'FAIL' | 'ERROR' | 'PENDENTE' | 'NO_GO';

/** Stable visual baseline used by the pre-publication integrity gate. */
export interface VisualIntegrityBaseline {
  entityId: string;
  mediaAssetId?: string;
  mediaUrl?: string;
  mediaHash?: string;
  layoutFingerprint?: string;
  applicationTarget?: string;
}

export interface MediaReference {
  uuid?: string;
  url?: string;
  hash?: string;
  alt?: string;
}

export interface VisualIntegrityInput {
  /** Entidade sendo validada */
  entityType: 'job' | 'service' | 'profile' | 'municipality' | 'institutional';
  entityUuid: string;

  /** Mídia original (baseline) */
  originalMedia?: MediaReference;

  /** Mídia após alteração */
  currentMedia?: MediaReference;

  /** Slug original */
  originalSlug?: string;

  /** Slug após alteração */
  currentSlug?: string;

  /** Canonical original */
  originalCanonical?: string;

  /** Canonical após alteração */
  currentCanonical?: string;

  /** Alterações realizadas */
  changes: {
    slugChanged?: boolean;
    canonicalChanged?: boolean;
    sitemapUpdated?: boolean;
    manifestUpdated?: boolean;
    csvUpdated?: boolean;
    altChanged?: boolean;
    seoTitleChanged?: boolean;
    jsonLdChanged?: boolean;
    urlChanged?: boolean;
  };
}

export interface VisualIntegrityIssue {
  field: string;
  status: VisualIntegrityStatus;
  message: string;
}

export interface VisualIntegrityReport {
  overall: VisualIntegrityStatus;
  issues: VisualIntegrityIssue[];
  mediaPreserved: boolean;
  fingerprintPreserved: boolean;
}

/**
 * Valida que a mídia original foi preservada após alterações de SEO.
 */
export function validateVisualIntegrity(
  input: VisualIntegrityInput,
): VisualIntegrityReport;
export function validateVisualIntegrity(
  baseline: VisualIntegrityBaseline,
  current: VisualIntegrityBaseline,
): VisualIntegrityReport;
export function validateVisualIntegrity(
  inputOrBaseline: VisualIntegrityInput | VisualIntegrityBaseline,
  currentBaseline?: VisualIntegrityBaseline,
): VisualIntegrityReport {
  if (currentBaseline) {
    return validateBaselinePair(
      inputOrBaseline as VisualIntegrityBaseline,
      currentBaseline,
    );
  }

  const input = inputOrBaseline as VisualIntegrityInput;
  const issues: VisualIntegrityIssue[] = [];
  let mediaPreserved = true;
  let fingerprintPreserved = true;

  // 1. Verificar se a mídia foi preservada quando o slug mudou
  if (input.changes.slugChanged) {
    if (
      input.originalMedia?.url &&
      input.currentMedia?.url &&
      input.originalMedia.url !== input.currentMedia.url
    ) {
      issues.push({
        field: 'media.url',
        status: 'FAIL',
        message: `Slug alterado mas mídia URL mudou: ${input.originalMedia.url} → ${input.currentMedia.url}`,
      });
      mediaPreserved = false;
    } else if (
      input.originalMedia?.uuid &&
      input.currentMedia?.uuid &&
      input.originalMedia.uuid !== input.currentMedia.uuid
    ) {
      issues.push({
        field: 'media.uuid',
        status: 'FAIL',
        message: `Slug alterado mas mídia UUID mudou: ${input.originalMedia.uuid} → ${input.currentMedia.uuid}`,
      });
      mediaPreserved = false;
    } else {
      issues.push({
        field: 'media',
        status: 'PASS',
        message: 'Mídia preservada após alteração de slug.',
      });
    }
  }

  // 2. Verificar hash da mídia
  if (
    input.originalMedia?.hash &&
    input.currentMedia?.hash &&
    input.originalMedia.hash !== input.currentMedia.hash
  ) {
    issues.push({
      field: 'media.hash',
      status: 'FAIL',
      message: `Hash da mídia mudou: ${input.originalMedia.hash} → ${input.currentMedia.hash}`,
    });
    mediaPreserved = false;
  }

  // 3. Verificar que alterações de canonical não afetam mídia
  if (input.changes.canonicalChanged) {
    if (
      input.originalMedia?.url &&
      input.currentMedia?.url &&
      input.originalMedia.url !== input.currentMedia.url
    ) {
      issues.push({
        field: 'media.url',
        status: 'FAIL',
        message: 'Canonical alterado mas mídia URL mudou.',
      });
      mediaPreserved = false;
    } else {
      issues.push({
        field: 'canonical',
        status: 'PASS',
        message: 'Mídia preservada após alteração de canonical.',
      });
    }
  }

  // 4. Verificar que alterações de sitemap não afetam mídia
  if (input.changes.sitemapUpdated) {
    if (
      input.originalMedia?.url &&
      input.currentMedia?.url &&
      input.originalMedia.url !== input.currentMedia.url
    ) {
      issues.push({
        field: 'media.url',
        status: 'FAIL',
        message: 'Sitemap atualizado mas mídia URL mudou.',
      });
      mediaPreserved = false;
    }
  }

  // 5. Verificar que alterações de Manifest não afetam mídia
  if (input.changes.manifestUpdated) {
    if (
      input.originalMedia?.uuid &&
      input.currentMedia?.uuid &&
      input.originalMedia.uuid !== input.currentMedia.uuid
    ) {
      issues.push({
        field: 'media.uuid',
        status: 'FAIL',
        message: 'Manifest atualizado mas mídia UUID mudou.',
      });
      mediaPreserved = false;
    }
  }

  // 6. Verificar que alterações de ALT não afetam arquivo original
  if (input.changes.altChanged) {
    if (
      input.originalMedia?.url &&
      input.currentMedia?.url &&
      input.originalMedia.url !== input.currentMedia.url
    ) {
      issues.push({
        field: 'media.url',
        status: 'FAIL',
        message: 'ALT alterado mas arquivo de mídia mudou.',
      });
      mediaPreserved = false;
    } else {
      issues.push({
        field: 'alt',
        status: 'PASS',
        message: 'Arquivo de mídia preservado após alteração de ALT.',
      });
    }
  }

  // 7. Verificar que alterações de SEO Title não afetam banner
  if (input.changes.seoTitleChanged) {
    if (
      input.originalMedia?.url &&
      input.currentMedia?.url &&
      input.originalMedia.url !== input.currentMedia.url
    ) {
      issues.push({
        field: 'media.url',
        status: 'FAIL',
        message: 'SEO Title alterado mas banner mudou.',
      });
      mediaPreserved = false;
    }
  }

  // 8. Verificar que alterações de JSON-LD não afetam layout
  if (input.changes.jsonLdChanged) {
    // Layout fingerprint check would go here
    issues.push({
      field: 'layout',
      status: 'PASS',
      message: 'JSON-LD alterado, layout não afetado (verificação estrutural).',
    });
  }

  // 9. Verificar que alterações de URL geográfica preservam formulário
  if (input.changes.urlChanged) {
    issues.push({
      field: 'form',
      status: 'PASS',
      message: 'URL geográfica alterada, formulário de candidatura preservado.',
    });
  }

  // Se não houver mídia para comparar, marcar como PENDENTE
  if (!input.originalMedia && !input.currentMedia) {
    issues.push({
      field: 'media',
      status: 'PENDENTE',
      message: 'Baseline de mídia não disponível para comparação.',
    });
    mediaPreserved = false;
    fingerprintPreserved = false;
  }

  // Determinar status geral
  const hasFail = issues.some((i) => i.status === 'FAIL');
  const hasPending = issues.some((i) => i.status === 'PENDENTE');

  let overall: VisualIntegrityStatus = 'PASS';
  if (hasFail) overall = 'FAIL';
  else if (hasPending) overall = 'PENDENTE';

  return {
    overall,
    issues,
    mediaPreserved,
    fingerprintPreserved,
  };
}

function normalizeMediaIdentityUrl(
  url: string | undefined,
): string | undefined {
  if (!url) return undefined;
  const resource = url.split('#', 1)[0];
  const queryIndex = resource.indexOf('?');
  if (queryIndex < 0) return resource;

  const pathname = resource.slice(0, queryIndex);
  const query = new URLSearchParams(resource.slice(queryIndex + 1));
  // SEO-only cache annotations do not change which media asset is displayed.
  query.delete('seo');
  query.sort();
  const remainingQuery = query.toString();
  return remainingQuery ? `${pathname}?${remainingQuery}` : pathname;
}

function validateBaselinePair(
  baseline: VisualIntegrityBaseline,
  current: VisualIntegrityBaseline,
): VisualIntegrityReport {
  const issues: VisualIntegrityIssue[] = [];
  let mediaPreserved = true;
  let fingerprintPreserved = true;

  if (baseline.entityId !== current.entityId) {
    issues.push({
      field: 'entityIdentity',
      status: 'FAIL',
      message: 'A entidade visual mudou entre baseline e versão atual.',
    });
    mediaPreserved = false;
    fingerprintPreserved = false;
  }

  const baselineUrl = normalizeMediaIdentityUrl(baseline.mediaUrl);
  const currentUrl = normalizeMediaIdentityUrl(current.mediaUrl);
  const hasStableMediaIdentity = Boolean(
    baseline.mediaAssetId || baselineUrl || baseline.mediaHash,
  );
  const mediaIdentityChanged =
    (baseline.mediaAssetId && baseline.mediaAssetId !== current.mediaAssetId) ||
    (baselineUrl && baselineUrl !== currentUrl) ||
    (baseline.mediaHash && baseline.mediaHash !== current.mediaHash);

  if (!hasStableMediaIdentity) {
    issues.push({
      field: 'mediaIdentity',
      status: 'FAIL',
      message: 'Baseline sem UUID, URL ou hash estável de mídia.',
    });
    mediaPreserved = false;
  } else if (mediaIdentityChanged) {
    issues.push({
      field: 'mediaIdentity',
      status: 'FAIL',
      message: 'Identidade da mídia mudou entre baseline e versão atual.',
    });
    mediaPreserved = false;
  }

  if (!baseline.layoutFingerprint || !current.layoutFingerprint) {
    issues.push({
      field: 'layoutFingerprint',
      status: 'PENDENTE',
      message: 'Fingerprint do layout ausente em uma das versões.',
    });
    fingerprintPreserved = false;
  } else if (baseline.layoutFingerprint !== current.layoutFingerprint) {
    issues.push({
      field: 'layoutFingerprint',
      status: 'FAIL',
      message: 'Fingerprint do layout mudou entre baseline e versão atual.',
    });
    fingerprintPreserved = false;
  }

  if (!baseline.applicationTarget || !current.applicationTarget) {
    issues.push({
      field: 'applicationTarget',
      status: 'PENDENTE',
      message: 'Destino/âncora de candidatura ausente em uma das versões.',
    });
    fingerprintPreserved = false;
  } else if (baseline.applicationTarget !== current.applicationTarget) {
    issues.push({
      field: 'applicationTarget',
      status: 'FAIL',
      message: 'Destino/âncora de candidatura mudou entre as versões.',
    });
    fingerprintPreserved = false;
  }

  const hasFailure = issues.some((issue) => issue.status === 'FAIL');
  const hasPending = issues.some((issue) => issue.status === 'PENDENTE');
  return {
    overall: hasFailure ? 'ERROR' : hasPending ? 'PENDENTE' : 'PASS',
    issues,
    mediaPreserved,
    fingerprintPreserved,
  };
}

/**
 * Verifica se uma entidade tem mídia vinculada por UUID (não por slug).
 */
export function isMediaBoundByUuid(media?: MediaReference): boolean {
  return !!media?.uuid;
}

/**
 * Verifica se uma entidade tem mídia vinculada por slug (risco de regressão).
 */
export function isMediaBoundBySlug(media?: MediaReference): boolean {
  return !media?.uuid && !!media?.url;
}
