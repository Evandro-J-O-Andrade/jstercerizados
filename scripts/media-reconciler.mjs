import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

/**
 * Reconciliador de mídia (Kilo lane) — SOMENTE LEITURA sobre o banco/Storage.
 *
 * Fontes reais (sem tabela paralela):
 *   - public.media_assets      (metadados: bucket, path, file_url, file_hash…)
 *   - storage.objects via API  (bytes guardados no "bunker" do Storage)
 *   - public/** versionado     (cópia estática do deploy = fallback público)
 *   - people.avatar_url        (referências de avatar, somente IDs/contagem)
 *
 * O que faz:
 *   - baixa os bytes das mídias PÚBLICAS e recalcula o SHA-256 real,
 *     conferindo com file_hash armazenado (não confia no formato do texto);
 *   - classifica: objeto ausente, hash divergente/ausente, duplicidade real,
 *     objeto órfão no Storage, arquivo só no código, avatar não vinculado,
 *     alt_text ausente;
 *   - emite (com --write-manifest) um manifest público determinístico e
 *     idempotente (sem timestamps): public/media-manifest.json — catálogo de
 *     referência das mídias elegíveis (URLs apontam para o Storage; NÃO é
 *     cópia independente). Se o Storage cair, o manifest permite saber QUAIS
 *     imagens deveriam estar lá; recuperação real exige cópia estática/CDN
 *     versionada separada (fora deste script).
 *
 * MANIFEST PÚBLICO — fail-closed por publicação (correção 13/12/2026):
 *   Bucket público NÃO é divulgação autorizada. Só entra no manifest a mídia
 *   efetivamente selecionada pelas views públicas instaladas para o tenant
 *   público (js-empregos), com objeto existente e hash verificado:
 *     - entity_type='service' de serviço PUBLICADO (public_services_v1);
 *     - logo/hero SELECIONADO de empresa pública (public_companies_by_type:
 *       empresa active + relacionamento active + não-teste; logo = primary
 *       ou altText~logo, hero = altText/título~hero, LIMIT 1 por regra);
 *     - logo SELECIONADO de empresa com vaga publicada (public_jobs_v1).
 *   Mídia de vaga (entity_type='job') entra somente quando a vaga PUBLICADA
 *   a referencia em jobs.metadata.imagem_url (contrato real de leitura:
 *   RLS de vagas publicadas + mapper editorial) e os gates editoriais
 *   passam (sem approved_for_publication=false, sem arte promocional).
 *   Sem prova de publicação (inclusive quando as consultas de
 *   elegibilidade falham), a mídia fica fora; a escrita do manifest é
 *   recusada nesses casos. O manifest (v2) não carrega id da mídia,
 *   tenant_id, storedHash nem metadados internos — mas preserva os
 *   metadados EDITORIAIS públicos (alt_text, title, description,
 *   dimensões), que permanecem completos na fonte (media_assets).
 *   Classes separadas no resumo: privadas (bucket não público),
 *   restritas em bucket público (não elegíveis), editoriais públicas
 *   elegíveis e assets estruturais só no código (codeOnlyFiles).
 *
 * O que NUNCA faz:
 *   - nenhuma escrita no banco/Storage (registro de code-only é operação
 *     privilegiada separada, fora deste script);
 *   - nunca busca bytes, replica ou inclui bucket privado (private-documents
 *     ou qualquer bucket fora de PUBLIC_BUCKETS) em manifest público;
 *   - nunca altera public/images/vagas/** (módulo congelado — excluído do scan);
 *   - nunca imprime valores de chave (somente o tipo: secret/publishable).
 *
 * Uso:
 *   node scripts/media-reconciler.mjs [--write-manifest] [--no-fetch]
 *        [--out=public/media-manifest.json]
 * Exit: 1 quando há objeto ausente ou hash divergente (modo check).
 */

export const PUBLIC_BUCKETS = new Set(['public-media', 'avatars', 'services-images']);
/** Tenant público do site (mesmo slug dos demais scripts de SEO). */
export const TENANT_SLUG = 'js-empregos';
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.svg', '.gif', '.avif']);

export function sha256Hex(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function normalizeHash(value) {
  if (value == null) return null;
  const v = String(value).trim().toLowerCase();
  const clean = v.startsWith('sha256:') ? v.slice('sha256:'.length) : v;
  return /^[a-f0-9]{64}$/.test(clean) ? clean : null;
}

function storageKey(bucket, storagePath) {
  return `${bucket}\n${storagePath}`;
}

function baseName(p) {
  return String(p || '').split('/').filter(Boolean).pop() || '';
}

function containsCI(haystack, needle) {
  return String(haystack || '').toLowerCase().includes(needle);
}

/** Espelho dos gates editoriais de vaga (src/utils/job-media.ts). */
const SOURCE_ART_KINDS = new Set(['poster', 'ad_art', 'banner_art', 'cartaz']);
const SOURCE_ART_ORIGINS = new Set(['banner_fornecido_pelo_proprietario', 'cartaz_anunciante']);

/** Normalização canônica idêntica a readString do job-media.ts. */
function readStringNorm(md, key) {
  const v = md && md[key];
  return typeof v === 'string' && v.trim() ? v.trim() : null;
}

function isSourceArtMetadata(md) {
  if (!md || typeof md !== 'object') return false;
  if (md.image_contains_text === true) return true;
  const kind = readStringNorm(md, 'image_kind');
  if (kind && SOURCE_ART_KINDS.has(kind.toLowerCase())) return true;
  const origin = readStringNorm(md, 'source');
  if (origin && SOURCE_ART_ORIGINS.has(origin.toLowerCase())) return true;
  const mp = readStringNorm(md, 'media_purpose');
  if (mp && SOURCE_ART_KINDS.has(mp.toLowerCase())) return true;
  return false;
}

export function jobImageGatePasses(jobMetadata, assetMetadata) {
  if (jobMetadata && jobMetadata.approved_for_publication === false) return false;
  if (assetMetadata && assetMetadata.approved_for_publication === false) return false;
  return !isSourceArtMetadata(jobMetadata) && !isSourceArtMetadata(assetMetadata);
}

function sortValue(v) {
  return v == null ? Number.POSITIVE_INFINITY : Number(v);
}

function createdValue(v) {
  return v ? String(v) : '9999-12-31T23:59:59Z';
}

/** Ordem da view de logo: is_primary DESC, sort_order ASC, created_at ASC. */
function logoOrder(a, b) {
  return (
    Number(b.is_primary === true) - Number(a.is_primary === true) ||
    sortValue(a.sort_order) - sortValue(b.sort_order) ||
    createdValue(a.created_at).localeCompare(createdValue(b.created_at))
  );
}

/** Ordem da view de hero: sort_order ASC, created_at ASC. */
function heroOrder(a, b) {
  return (
    sortValue(a.sort_order) - sortValue(b.sort_order) ||
    createdValue(a.created_at).localeCompare(createdValue(b.created_at))
  );
}

function pickFirst(candidates, order) {
  return [...candidates].sort(order)[0] || null;
}

export function isHashVerified(row) {
  const computed = normalizeHash(row.computedHash);
  const stored = normalizeHash(row.file_hash);
  return Boolean(computed && stored && computed === stored);
}

/**
 * Elegibilidade de divulgação pública, espelhando as views públicas
 * instaladas (ver cabeçalho). Pura: recebe o contexto já resolvido das
 * consultas de publicação e carimba row.manifestEligibility
 * ({ eligible, channel|null, reason|null }). Default = negado.
 */
export function computeManifestEligibility(rows = [], ctx = {}) {
  const tenantId = ctx.tenantId || null;
  const publishedServiceIds = new Set(ctx.publishedServiceIds || []);
  const publicCompanyIds = new Set(ctx.publicCompanyIds || []);
  const companyIdsWithPublishedJobs = new Set(ctx.companyIdsWithPublishedJobs || []);
  const jobImageByUrl = new Map();
  for (const ref of ctx.publishedJobPublicImages || []) {
    if (ref && ref.imageUrl && ref.jobId) jobImageByUrl.set(ref.imageUrl, ref);
  }

  const selected = new Map(); // media id -> channel (primeiro canal vence)
  const companyRowsOf = (companyId) =>
    rows.filter(
      (r) =>
        r.entity_type === 'company' &&
        r.entity_id === companyId &&
        tenantId &&
        r.tenant_id === tenantId,
    );

  for (const companyId of publicCompanyIds) {
    const mine = companyRowsOf(companyId);
    const logo = pickFirst(
      mine.filter((r) => r.is_primary === true || containsCI(r.alt_text, 'logo')),
      logoOrder,
    );
    if (logo && !selected.has(logo.id)) selected.set(logo.id, 'company-logo');
    const hero = pickFirst(
      mine.filter((r) => containsCI(r.alt_text, 'hero') || containsCI(r.title, 'hero')),
      heroOrder,
    );
    if (hero && !selected.has(hero.id)) selected.set(hero.id, 'company-hero');
  }
  for (const companyId of companyIdsWithPublishedJobs) {
    const logo = pickFirst(
      companyRowsOf(companyId).filter(
        (r) => r.is_primary === true || containsCI(r.alt_text, 'logo'),
      ),
      logoOrder,
    );
    if (logo && !selected.has(logo.id)) selected.set(logo.id, 'company-logo-via-published-job');
  }

  for (const row of rows) {
    if (!PUBLIC_BUCKETS.has(row.bucket_id)) {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'private-bucket' };
    } else if (row.source === 'storage-list') {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'unverified-storage-object' };
    } else if (!tenantId) {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'tenant-unknown' };
    } else if (row.tenant_id !== tenantId) {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'other-tenant' };
    } else if (row.entity_type === 'service' && publishedServiceIds.has(row.entity_id)) {
      row.manifestEligibility = { eligible: true, channel: 'service-gallery', reason: null };
    } else if (row.entity_type === 'service') {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'service-not-published' };
    } else if (row.entity_type === 'company' && selected.has(row.id)) {
      row.manifestEligibility = { eligible: true, channel: selected.get(row.id), reason: null };
    } else if (row.entity_type === 'company') {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'company-media-not-selected-by-public-view' };
    } else if (row.entity_type === 'job') {
      const ref = row.file_url ? jobImageByUrl.get(row.file_url) : null;
      if (ref && ref.jobId === row.entity_id && jobImageGatePasses(ref.metadata, row.metadata)) {
        row.manifestEligibility = { eligible: true, channel: 'job-image-published', reason: null };
      } else if (ref && ref.jobId === row.entity_id) {
        row.manifestEligibility = { eligible: false, channel: null, reason: 'job-image-editorial-gate-denied' };
      } else {
        row.manifestEligibility = { eligible: false, channel: null, reason: 'job-image-not-published' };
      }
    } else {
      row.manifestEligibility = { eligible: false, channel: null, reason: 'entity-type-not-public' };
    }
  }
  return rows;
}

/** Razão de exclusão do manifest público; null = incluído. */
export function manifestExclusionReason(row) {
  if (!PUBLIC_BUCKETS.has(row.bucket_id)) return 'private-bucket';
  const e = row.manifestEligibility;
  if (!e || e.eligible !== true) return (e && e.reason) || 'eligibility-unknown';
  if (row.objectExists !== true) return 'object-missing-or-unverified';
  if (!isHashVerified(row)) return 'hash-not-verified';
  return null;
}

/**
 * Classificação pura (testável sem rede/banco).
 * rows: itens de media_assets enriquecidos com computedHash e objectExists
 *       (boolean|null; null = desconhecido, resolvido pela listagem).
 * storageObjects: [{ bucket, path }]
 * localFiles: [{ path, hash }] — path relativo a public/ (posix), sem vagas/.
 * peopleAvatars: [{ id, avatarUrl }]
 */
export function classifyMedia({ rows = [], storageObjects = [], localFiles = [], peopleAvatars = [] } = {}) {
  const listed = new Set(storageObjects.map((o) => storageKey(o.bucket, o.path)));
  const referenced = new Set(rows.map((r) => storageKey(r.bucket_id, r.storage_path)));

  const missingObject = [];
  const hashMismatch = [];
  const hashMissing = [];
  const missingAlt = [];
  let privateRows = 0;

  for (const r of rows) {
    const isPublic = PUBLIC_BUCKETS.has(r.bucket_id);
    if (!isPublic) privateRows += 1;

    const exists = r.objectExists ?? listed.has(storageKey(r.bucket_id, r.storage_path));
    if (isPublic && exists === false) missingObject.push(r.id || `${r.bucket_id}/${r.storage_path}`);

    const stored = normalizeHash(r.file_hash);
    const computed = normalizeHash(r.computedHash);
    if (isPublic && computed && stored && computed !== stored) {
      hashMismatch.push({ id: r.id || null, bucket: r.bucket_id, path: r.storage_path, storedHash: stored, computedHash: computed });
    }
    if (isPublic && !stored) hashMissing.push(r.id || `${r.bucket_id}/${r.storage_path}`);
    if (isPublic && !(r.alt_text && String(r.alt_text).trim())) {
      missingAlt.push(r.id || `${r.bucket_id}/${r.storage_path}`);
    }
  }

  const byHash = new Map();
  for (const r of rows) {
    const h = normalizeHash(r.computedHash) || normalizeHash(r.file_hash);
    if (!h) continue;
    if (!byHash.has(h)) byHash.set(h, []);
    byHash.get(h).push(r);
  }
  const duplicateGroups = [...byHash.entries()]
    .filter(([, items]) => items.length > 1)
    .map(([hash, items]) => ({
      hash,
      assetIds: items.map((r) => r.id || null),
      storagePaths: items.map((r) => `${r.bucket_id}/${r.storage_path}`),
    }))
    .sort((a, b) => a.hash.localeCompare(b.hash));

  const orphanObjects = storageObjects
    .filter((o) => !referenced.has(storageKey(o.bucket, o.path)))
    .map((o) => `${o.bucket}/${o.path}`)
    .sort();

  const rowHashes = new Set(rows.map((r) => normalizeHash(r.computedHash) || normalizeHash(r.file_hash)).filter(Boolean));
  const codeOnlyFiles = localFiles
    .filter((f) => {
      const h = normalizeHash(f.hash);
      if (h && rowHashes.has(h)) return false;
      const bn = baseName(f.path);
      return !rows.some((r) => baseName(r.storage_path) === bn || String(r.file_url || '').includes(bn));
    })
    .map((f) => f.path)
    .sort();

  const avatarUrls = peopleAvatars.map((p) => String(p.avatarUrl || '')).filter(Boolean);
  const unlinkedAvatarObjects = storageObjects
    .filter((o) => o.bucket === 'avatars' && !referenced.has(storageKey(o.bucket, o.path)))
    .filter((o) => !avatarUrls.some((u) => u.includes(o.path) || u.includes(baseName(o.path))))
    .map((o) => `${o.bucket}/${o.path}`)
    .sort();

  const excludedByReason = {};
  const channels = {};
  let manifestEligible = 0;
  for (const r of rows) {
    const reason = manifestExclusionReason(r);
    if (reason) {
      excludedByReason[reason] = (excludedByReason[reason] || 0) + 1;
    } else {
      manifestEligible += 1;
      const ch = r.manifestEligibility.channel;
      channels[ch] = (channels[ch] || 0) + 1;
    }
  }

  return {
    summary: {
      rows: rows.length,
      manifestEligible,
      publicBucketNotEligible: rows.filter(
        (r) => PUBLIC_BUCKETS.has(r.bucket_id) && r.manifestEligibility && r.manifestEligibility.eligible !== true,
      ).length,
      manifestExcluded: rows.length - manifestEligible,
      manifestExcludedByReason: excludedByReason,
      manifestChannels: channels,
      publicRows: rows.length - privateRows,
      privateRows,
      storedObjects: storageObjects.length,
      missingObject: missingObject.length,
      hashMismatch: hashMismatch.length,
      hashMissing: hashMissing.length,
      missingAlt: missingAlt.length,
      duplicateGroups: duplicateGroups.length,
      duplicateAssets: duplicateGroups.reduce((n, g) => n + g.assetIds.length, 0),
      orphanObjects: orphanObjects.length,
      codeOnlyFiles: codeOnlyFiles.length,
      unlinkedAvatarObjects: unlinkedAvatarObjects.length,
      peopleWithAvatarUrl: avatarUrls.length,
    },
    findings: { missingObject, hashMismatch, hashMissing, missingAlt, orphanObjects, codeOnlyFiles, unlinkedAvatarObjects },
    duplicateGroups,
  };
}

/**
 * Manifest público determinístico (idempotente: sem timestamps), v2.
 * Fail-closed: só entra mídia com elegibilidade de publicação carimbada
 * (computeManifestEligibility), objeto existente e hash verificado.
 * Shape mínimo: sem id da mídia, sem tenant_id, sem storedHash.
 * manifestVersion = SHA-256 do conteúdo → muda só quando o conteúdo muda.
 */
export function buildManifest(rows = []) {
  const assets = rows
    .filter((r) => manifestExclusionReason(r) === null)
    .map((r) => ({
      entityType: r.entity_type || null,
      entityId: r.entity_id || null,
      channel: r.manifestEligibility.channel,
      bucket: r.bucket_id,
      storagePath: r.storage_path,
      fileUrl: r.file_url || null,
      sha256: normalizeHash(r.computedHash),
      mimeType: r.mime_type || null,
      width: r.width ?? null,
      height: r.height ?? null,
      altText: r.alt_text || null,
      title: r.title || null,
      description: r.description || null,
    }))
    .sort((a, b) =>
      `${a.entityType}/${a.entityId}/${a.bucket}/${a.storagePath}`.localeCompare(
        `${b.entityType}/${b.entityId}/${b.bucket}/${b.storagePath}`,
      ),
    );
  const manifestVersion = sha256Hex(Buffer.from(JSON.stringify(assets), 'utf8'));
  return {
    version: 2,
    generatedFrom: 'media_assets:public-eligible',
    tenantSlug: TENANT_SLUG,
    manifestVersion,
    assets,
  };
}

function loadDotEnv(file) {
  const p = path.join(process.cwd(), file);
  if (!fs.existsSync(p)) return;
  const text = fs.readFileSync(p, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (!(m[1] in process.env)) process.env[m[1]] = val;
  }
}

function publicObjectUrl(baseUrl, bucket, storagePath) {
  const encoded = String(storagePath).split('/').map(encodeURIComponent).join('/');
  return `${baseUrl.replace(/\/$/, '')}/storage/v1/object/public/${bucket}/${encoded}`;
}

async function restGet(url, key) {
  const res = await fetch(url, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  return res;
}

async function listBucket(url, key, bucket) {
  const objects = [];
  const queue = [''];
  while (queue.length && objects.length < 10000) {
    const prefix = queue.shift();
    const res = await fetch(`${url}/storage/v1/object/list/${bucket}`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ prefix, limit: 1000, offset: 0 }),
    });
    if (!res.ok) return { objects, error: `HTTP ${res.status}` };
    const items = await res.json().catch(() => []);
    for (const item of items) {
      const full = `${prefix}${item.name || ''}`;
      if (item.id == null && item.metadata == null) queue.push(`${full}/`);
      else objects.push({ bucket, path: full });
    }
  }
  return { objects, error: null };
}

function scanLocalPublic() {
  const root = path.join(process.cwd(), 'public');
  const files = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (IMAGE_EXTS.has(path.extname(entry.name).toLowerCase())) {
        const rel = path.relative(root, full).split(path.sep).join('/');
        if (rel.startsWith('images/vagas/')) continue; // módulo congelado
        files.push({ path: rel, full });
      }
    }
  };
  if (fs.existsSync(root)) walk(root);
  return files.map((f) => ({ path: f.path, hash: sha256Hex(fs.readFileSync(f.full)) }));
}

async function main() {
  const args = process.argv.slice(2);
  loadDotEnv('.env');
  loadDotEnv('.env.local');

  const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
  const secretKey = process.env.SUPABASE_SECRET_KEY || '';
  const publishableKey =
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';
  const key = secretKey || publishableKey;
  const keyKind = secretKey ? 'secret' : publishableKey ? 'publishable' : 'none';
  const doFetch = !args.includes('--no-fetch');
  const outArg = args.find((a) => a.startsWith('--out='));
  const outPath = outArg ? outArg.slice('--out='.length) : 'public/media-manifest.json';

  const notes = [];
  let rows = [];
  let storageObjects = [];
  let hashColumnPresent = false;
  let eligibilityReady = false;

  if (!supabaseUrl || !key) {
    notes.push('Supabase não configurado (URL/chave ausentes): inventário local apenas.');
  } else {
    const fullSelect =
      'id,tenant_id,bucket_id,storage_path,file_url,file_hash,file_name,mime_type,file_size_bytes,width,height,alt_text,title,description,entity_type,entity_id,is_primary,sort_order,metadata,created_at,updated_at';
    const minimalSelect =
      'id,tenant_id,bucket_id,storage_path,file_url,file_name,mime_type,width,height,alt_text,title,description,entity_type,entity_id,is_primary,sort_order,metadata,created_at,updated_at';
    let res = await restGet(`${supabaseUrl}/rest/v1/media_assets?select=${encodeURIComponent(fullSelect)}&limit=1000`, key);
    if (res.status === 400) {
      hashColumnPresent = false;
      notes.push('select completo rejeitado (coluna ausente?): retry com select mínimo (sem file_hash).');
      res = await restGet(`${supabaseUrl}/rest/v1/media_assets?select=${encodeURIComponent(minimalSelect)}&limit=1000`, key);
    }
    if (res.ok) {
      rows = await res.json();
      if (res.status === 200 && !notes.some((n) => n.includes('retry com select mínimo'))) hashColumnPresent = true;
      if (rows.length === 0) notes.push('media_assets visível nesta chave: 0 linhas (RLS por tenant).');
    } else {
      notes.push(`media_assets REST HTTP ${res.status} (sem linhas).`);
    }

    for (const bucket of PUBLIC_BUCKETS) {
      const listed = await listBucket(supabaseUrl, key, bucket).catch(() => ({ objects: [], error: 'network' }));
      if (listed.error) notes.push(`listagem do bucket ${bucket} indisponível (${listed.error}).`);
      storageObjects.push(...listed.objects);
    }

    if (rows.length === 0 && storageObjects.length > 0) {
      notes.push('fallback: linhas sintetizadas a partir da listagem pública do Storage.');
      rows = storageObjects.map((o) => ({
        id: null,
        bucket_id: o.bucket,
        storage_path: o.path,
        file_url: publicObjectUrl(supabaseUrl, o.bucket, o.path),
        source: 'storage-list',
      }));
    }
  }

  // Bytes reais → hash calculado (somente buckets públicos).
  if (doFetch && supabaseUrl) {
    for (const row of rows) {
      if (!PUBLIC_BUCKETS.has(row.bucket_id)) { row.objectExists = null; continue; }
      const url = row.file_url || publicObjectUrl(supabaseUrl, row.bucket_id, row.storage_path);
      try {
        const res = await fetch(url);
        if (!res.ok) { row.objectExists = false; continue; }
        row.computedHash = sha256Hex(Buffer.from(await res.arrayBuffer()));
        row.objectExists = true;
        if (!row.file_url) row.file_url = url;
      } catch {
        row.objectExists = null;
      }
    }
  }

  let peopleAvatars = [];
  if (supabaseUrl && key) {
    try {
      const res = await restGet(`${supabaseUrl}/rest/v1/people?select=${encodeURIComponent('id,avatar_url')}&limit=1000`, key);
      if (res.ok) peopleAvatars = (await res.json()).map((p) => ({ id: p.id, avatarUrl: p.avatar_url }));
      else notes.push(`people.avatar_url indisponível nesta chave (HTTP ${res.status}).`);
    } catch {
      notes.push('people.avatar_url indisponível (rede).');
    }
  }

  // Elegibilidade de publicação (fail-closed): qualquer consulta que falhe
  // derruba eligibilityReady e a escrita do manifest é recusada.
  if (supabaseUrl && key && rows.length > 0) {
    const getJson = async (table, select, extra = '') => {
      const r = await restGet(`${supabaseUrl}/rest/v1/${table}?select=${encodeURIComponent(select)}&limit=1000${extra}`, key);
      return r.ok ? { ok: true, rows: await r.json() } : { ok: false, rows: [], status: r.status };
    };
    const tenantRes = await getJson('tenants', 'id,slug', `&slug=eq.${TENANT_SLUG}`);
    const tenantId = tenantRes.ok && tenantRes.rows[0] ? tenantRes.rows[0].id : null;
    if (!tenantId) {
      notes.push(`tenant público ${TENANT_SLUG} não resolvido (HTTP ${tenantRes.status || 'indefinido'}).`);
    } else {
      const [svcRes, compRes, relRes, jobRes] = await Promise.all([
        getJson('services', 'id,status,tenant_id', `&tenant_id=eq.${tenantId}&status=eq.published`),
        getJson('companies', 'id,status,tenant_id,metadata', `&tenant_id=eq.${tenantId}`),
        getJson('company_relationships', 'company_id,status,tenant_id', `&tenant_id=eq.${tenantId}&status=eq.active`),
        getJson('jobs', 'id,status,tenant_id,company_id,metadata', `&tenant_id=eq.${tenantId}&status=eq.published`),
      ]);
      const failed = [
        ['services', svcRes], ['companies', compRes], ['company_relationships', relRes], ['jobs', jobRes],
      ].filter(([, r]) => !r.ok);
      if (failed.length > 0) {
        notes.push(`elegibilidade indisponível: ${failed.map(([t, r]) => `${t} HTTP ${r.status}`).join(', ')}.`);
      } else {
        const activeRelCompanies = new Set(relRes.rows.map((r) => r.company_id));
        computeManifestEligibility(rows, {
          tenantId,
          publishedServiceIds: svcRes.rows.map((r) => r.id),
          publicCompanyIds: compRes.rows
            .filter((c) => c.status === 'active' && String(c.metadata?.is_test ?? 'false') !== 'true' && activeRelCompanies.has(c.id))
            .map((c) => c.id),
          companyIdsWithPublishedJobs: jobRes.rows.map((r) => r.company_id).filter(Boolean),
          publishedJobPublicImages: jobRes.rows
            .filter((r) => r.metadata && typeof r.metadata.imagem_url === 'string' && r.metadata.imagem_url)
            .map((r) => ({ jobId: r.id, imageUrl: r.metadata.imagem_url, metadata: r.metadata || {} })),
        });
        eligibilityReady = true;
      }
    }
  }
  if (!eligibilityReady) {
    for (const row of rows) {
      if (!row.manifestEligibility) {
        row.manifestEligibility = { eligible: false, channel: null, reason: 'eligibility-unknown' };
      }
    }
  }

  const localFiles = scanLocalPublic();
  const report = classifyMedia({ rows, storageObjects, localFiles, peopleAvatars });
  const manifest = buildManifest(rows);

  let writeRefused = false;
  if (args.includes('--write-manifest')) {
    const refusals = [];
    if (!eligibilityReady) refusals.push('elegibilidade de publicação não comprovada');
    if (!hashColumnPresent) refusals.push('file_hash indisponível no select');
    if (!doFetch) refusals.push('bytes não verificados (--no-fetch)');
    if (rows.length === 0) refusals.push('nenhuma linha media_assets visível');
    if (refusals.length > 0) {
      writeRefused = true;
      notes.push(`manifest NÃO escrito (fail-closed): ${refusals.join('; ')}.`);
    } else {
      const dest = path.join(process.cwd(), outPath);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, `${JSON.stringify(manifest, null, 2)}\n`);
      notes.push(`manifest escrito: ${outPath} (${manifest.assets.length} assets, version ${manifest.manifestVersion.slice(0, 12)}…)`);
    }
  }

  console.log(JSON.stringify({
    keyKind,
    eligibilityReady,
    writeRefused,
    rowsVisible: rows.length,
    storageObjectsListed: storageObjects.length,
    localFilesScanned: localFiles.length,
    summary: report.summary,
    findings: report.findings,
    duplicateGroups: report.duplicateGroups,
    manifestAssets: manifest.assets.length,
    manifestVersion: manifest.manifestVersion,
    notes,
  }, null, 2));

  if (writeRefused) process.exit(2);
  if (report.summary.missingObject > 0 || report.summary.hashMismatch > 0) process.exit(1);
}

const isMain = process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;
if (isMain) {
  main().catch((e) => { console.error('media-reconciler:', e.message); process.exit(2); });
}
