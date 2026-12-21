import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';
import publicJobSlugAliases from '../src/config/public-job-slug-aliases.json' with { type: 'json' };
import {
  normalizeHtmlPath,
  normalizeSitemapUrl as normalizeLoc,
} from '../src/utils/canonical-url.mjs';
import { selectPublishedBlogPosts } from '../src/content/cms-blog-content.mjs';
import { isRegionalEditorialIndexable } from '../src/utils/regional-editorial.mjs';

const SITE_URL = 'https://jsempregos.com.br';
const TENANT_SLUG = 'js-empregos';
const OUT_DIR = path.join(process.cwd(), 'public');
const MAX_URLS_PER_SITEMAP = 50000;
const MAX_BYTES_PER_SITEMAP = 50 * 1024 * 1024;
function validSlug(slug) {
  return typeof slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim());
}
function canonicalJobSlug(slug) {
  return publicJobSlugAliases[slug] ?? slug;
}

function loadSeoRegistry() {
  const p = path.join(process.cwd(), 'src', 'seo', 'public-seo-registry.json');
  if (!fs.existsSync(p)) throw new Error(`Registry SEO ausente: ${p}`);
  const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

/**
 * Catálogo editorial local real, mantido como fallback offline/transição.
 * Quando blog_posts ou categorias ativas no tenant confirmam a inicialização
 * do CMS, somente os registros CMS publicados alimentam sitemap e prerender.
 * As datas locais vêm como 'YYYY-MM-DD' (sem timezone) e são usadas como estão.
 */
function loadLocalBlogArticles() {
  const p = path.join(process.cwd(), 'src', 'content', 'blog-posts.json');
  if (!fs.existsSync(p)) throw new Error(`Catálogo editorial do blog ausente: ${p}`);
  let parsed;
  try {
    parsed = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(`Catálogo editorial do blog inválido: ${e.message}`);
  }
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Catálogo editorial do blog deve ser um array não vazio.');
  }
  const seen = new Set();
  for (const item of parsed) {
    const slug = typeof item?.slug === 'string' ? item.slug.trim() : '';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(`Slug editorial inválido no catálogo do blog: ${JSON.stringify(item?.slug)}`);
    }
    if (seen.has(slug)) throw new Error(`Slug editorial duplicado no catálogo do blog: ${slug}`);
    seen.add(slug);
  }
  return parsed;
}

/**
 * Slugs dos conceitos editoriais de curso (páginas `noindex` de preview).
 * Um curso publicado com o mesmo slug não pode entrar no sitemap pela URL
 * do conceito: a exclusão mantém uma única fonte por URL.
 */
function loadCourseConcepts() {
  const p = path.join(process.cwd(), 'src', 'content', 'cursos-conceitos.json');
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadCourseConceitoSlugs() {
  return new Set(
    loadCourseConcepts()
      .map((item) => (typeof item?.slug === 'string' ? item.slug.trim() : ''))
      .filter((slug) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)),
  );
}

/**
 * Cursos efetivamente publicados (mesma allow-list do cliente:
 * `slug,title,summary` + `status = 'published'`). Conceitos editoriais
 * nunca entram aqui — não são oferta publicada.
 */
async function fetchPublishedCourses(supabase) {
  const { data, error } = await supabase.rpc('list_public_courses');
  if (error) throw error;
  return (data || []).filter(
    (r) =>
      typeof r.slug === 'string' &&
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug.trim()) &&
      typeof r.title === 'string' &&
      r.title.trim().length > 0,
  );
}

function loadDotEnv(file) {
  const p = path.join(process.cwd(), file);
  if (!fs.existsSync(p)) return;
  const text = fs.readFileSync(p, 'utf8');
  for (const line of text.split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    const key = m[1];
    let val = m[2];
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1);
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadDotEnv('.env');
loadDotEnv('.env.local');

const SUPABASE_URL = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL || '';
const SUPABASE_KEY = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || '';

/**
 * A configured Supabase source is authoritative for dynamic SEO URLs. If that
 * source is temporarily unreachable, stop before writing reduced sitemaps over
 * the last known artifacts. Static-only generation remains allowed when no
 * Supabase configuration exists at all.
 */
export function shouldAbortGeneratedSeoWrite({
  hasSupabaseConfig,
  dynamicFetchFailures,
}) {
  return Boolean(
    hasSupabaseConfig &&
      Array.isArray(dynamicFetchFailures) &&
      dynamicFetchFailures.length > 0,
  );
}

function toDate(v) {
  if (!v) return null;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function encodeAssetPath(p) {
  return String(p).split('/').map((seg) => {
    try { return encodeURIComponent(decodeURIComponent(seg)); }
    catch { return encodeURIComponent(seg); }
  }).join('/');
}

/**
 * Resolve uma imagem editorial real para URL absoluta HTTPS do sitemap
 * de imagens. Caminhos locais só entram se o arquivo existir em
 * `public/` (fail-closed: nada de placeholder nem og-image genérica
 * repetida em todas as páginas). URLs remotas HTTPS (Storage público)
 * são aceitas como estão, com espaços codificados pelo parser de URL.
 */
function toSitemapImageUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return null;
  const v = value.trim();
  if (/^https:\/\//i.test(v)) {
    try { return new URL(v).toString(); } catch { return null; }
  }
  if (v.startsWith('/')) {
    const localPath = path.join(OUT_DIR, decodeURIComponent(v));
    if (!fs.existsSync(localPath)) return null;
    return `${SITE_URL}${encodeAssetPath(v)}`;
  }
  return null;
}

function urlEntry(loc, lastmod, images) {
  const canonical = normalizeLoc(loc);
  const lines = ['  <url>', `    <loc>${esc(canonical)}</loc>`];
  if (lastmod) lines.push(`    <lastmod>${lastmod}</lastmod>`);
  const imageList = (Array.isArray(images) ? images : images ? [images] : [])
    .map(toSitemapImageUrl)
    .filter(Boolean);
  for (const imageUrl of [...new Set(imageList)]) {
    lines.push('    <image:image>', `      <image:loc>${esc(imageUrl)}</image:loc>`, '    </image:image>');
  }
  lines.push('  </url>');
  return lines.join('\n');
}

function wrapUrlset(entries, comment) {
  const body = entries.length ? `\n${entries.join('\n\n')}\n` : '\n';
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${comment ? `  <!-- ${comment} -->\n` : ''}${body}</urlset>\n`;
}

function wrapIndex(items) {
  const body = items.map(i => `  <sitemap>\n    <loc>${esc(normalizeLoc(i.loc))}</loc>${i.lastmod ? `\n    <lastmod>${i.lastmod}</lastmod>` : ''}\n  </sitemap>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

function dedupeEntries(entries, label, issues) {
  const seen = new Set();
  const out = [];
  for (const e of entries) {
    if (seen.has(e.loc)) { issues.push(`URL duplicada removida (${label}): ${e.loc}`); continue; }
    seen.add(e.loc);
    out.push(e);
  }
  return out;
}

function chunkEntries(entries) {
  if (!entries.length) return [entries];
  const chunks = [];
  let cur = [];
  for (const e of entries) {
    cur.push(e);
    const xml = wrapUrlset(cur.map(x => x.xml));
    if (cur.length > MAX_URLS_PER_SITEMAP || Buffer.byteLength(xml, 'utf8') > MAX_BYTES_PER_SITEMAP) {
      const last = cur.pop();
      if (cur.length) chunks.push(cur);
      cur = last ? [last] : [];
    }
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

/**
 * Arte promocional com texto (cartaz/banner do anunciante) nunca é
 * fotografia editorial: mesma regra do prerender
 * (`isSourceArtMetadata`) e do cliente (`src/utils/job-media.ts`).
 * Espelhado aqui porque os scripts rodam isolados.
 */
function isSourceArtMetadata(metadata) {
  if (!metadata || typeof metadata !== 'object') return false;
  if (metadata.image_contains_text === true) return true;
  const kinds = new Set(['poster', 'ad_art', 'banner_art', 'cartaz']);
  const origins = new Set(['banner_fornecido_pelo_proprietario', 'cartaz_anunciante']);
  const kind = typeof metadata.image_kind === 'string' ? metadata.image_kind.toLowerCase() : '';
  const origin = typeof metadata.source === 'string' ? metadata.source.toLowerCase() : '';
  const purpose = typeof metadata.media_purpose === 'string' ? metadata.media_purpose.toLowerCase() : '';
  return kinds.has(kind) || origins.has(origin) || kinds.has(purpose);
}
const JOB_SOCIAL_IMAGE = {
  'auxiliar-de-laminacao-poa-2026-11': '/images/vagas/auxiliar-de-laminacao/og-auxiliar-de-laminacao.jpg',
};

async function fetchPublishedJobs(supabase, tenantId) {
  const select = 'id,slug,published_at,updated_at,created_at,expires_at,status,metadata,city,state';
  let q = supabase.from('jobs').select(select).eq('status', 'published').not('slug', 'is', null);
  if (tenantId) q = q.eq('tenant_id', tenantId);
  const { data, error } = await q;
  if (error) throw error;
  return (data || [])
    .filter(r => typeof r.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug.trim()))
    .filter(r => !isPublishedJobExpired(r));
}

function isPublishedJobExpired(job, now = Date.now()) {
  const metadata = job?.metadata && typeof job.metadata === 'object' ? job.metadata : {};
  const expiresAt = job?.expires_at || metadata.expires_at || metadata.expiresAt;
  if (!expiresAt) return false;
  const expiresAtMs = new Date(expiresAt).getTime();
  // Match the public UI contract: an invalid date is not silently treated as
  // an expired vacancy; valid dates at/before now are not current opportunities.
  return Number.isFinite(expiresAtMs) && expiresAtMs <= now;
}

async function fetchPublishedServices(supabase) {
  const { data, error } = await supabase.from('public_services_v1').select('id,slug,published_at,status,hero_image_url,card_image_url,description,short_description');
  if (error) throw error;
  return (data || [])
    .filter(r => typeof r.slug === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug.trim()))
    .filter(r => !r.status || String(r.status) === 'published');
}

// Slug de município/UF — mesma regra de src/utils/geo-slug.ts
// (generateServiceRegionalSlug): remove acentos, minúsculas, hífens simples.
const GEO_ACCENT_MAP = { á: 'a', à: 'a', ã: 'a', â: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ó: 'o', ò: 'o', õ: 'o', ô: 'o', ö: 'o', ú: 'u', ù: 'u', û: 'u', ü: 'u', ç: 'c', ñ: 'n' };
function slugifyGeo(text) {
  return String(text || '')
    .split('')
    .map((ch) => GEO_ACCENT_MAP[ch.toLowerCase()] || ch.toLowerCase())
    .join('')
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

/**
 * Cobertura regional APROVADA da J&S a partir de `service_areas` publicadas.
 *
 * ATENÇÃO (correção 12/12/2026): `company_locations` NÃO é fonte regional —
 * são endereços de empresas clientes (4 company_id distintos, 20×4=80
 * combinações técnicas sem valor comercial). Fonte válida é exclusivamente
 * a linha `service_areas` publicada no CMS ligando UM serviço publicado a
 * UM município/UF atendido. Sem service_id ou sem city/UF válidos: null —
 * nunca inferir cobertura.
 */
function parseServiceArea(row) {
  if (!row || typeof row !== 'object') return null;
  const serviceId = typeof row.service_id === 'string' ? row.service_id.trim() : '';
  const city = typeof row.city === 'string' ? row.city.trim() : '';
  const uf = typeof row.uf === 'string' ? row.uf.trim().toUpperCase() : '';
  if (!serviceId || !city || !/^[A-Z]{2}$/.test(uf)) return null;
  if (typeof row.status !== 'string' || row.status !== 'published') return null;
  const municipioSlug = slugifyGeo(city);
  if (!municipioSlug) return null;
  return {
    serviceId,
    city,
    uf,
    region: `${city}/${uf}`,
    slug: `${municipioSlug}-${uf.toLowerCase()}`,
    publishedAt: row.published_at || null,
    isHeadquarters: row.is_headquarters === true,
    headline: typeof row.headline === 'string' && row.headline.trim() ? row.headline.trim() : null,
    description: typeof row.description === 'string' && row.description.trim() ? row.description.trim() : null,
    seoTitle: typeof row.seo_title === 'string' && row.seo_title.trim() ? row.seo_title.trim() : null,
    seoDescription: typeof row.seo_description === 'string' && row.seo_description.trim() ? row.seo_description.trim() : null,
  };
}

async function fetchPublishedServiceAreas(supabase, tenantId) {
  if (!tenantId) return [];
  const { data, error } = await supabase
    .from('public_regional_coverage_v1')
    .select('area_id,municipality_id,service_id,city,uf,slug,is_headquarters,published_at,headline,description,seo_title,seo_description');
  if (error) throw error;
  const seen = new Set();
  const areas = [];
  for (const row of data || []) {
    // The public view is already scoped to the canonical tenant and applies
    // publication-date, active-tenant, service, municipality, and description
    // gates. Add the normalized status expected by the shared parser without
    // trusting any client-supplied status field.
    const area = parseServiceArea({ ...row, status: 'published' });
    if (!area) continue;
    const key = `${area.serviceId}|${area.slug}`;
    if (seen.has(key)) continue;
    seen.add(key);
    areas.push(area);
  }
  return areas.sort((a, b) => `${a.serviceId}|${a.slug}`.localeCompare(`${b.serviceId}|${b.slug}`));
}

/**
 * Páginas regionais reais: UMA URL por linha `service_areas` publicada cujo
 * serviço também está publicado — nunca produto cartesiano. A rota
 * /servicos/:slug/:municipio já existe no app (ServicoRegional) e resolve o
 * serviço pelo slug na mesma view pública.
 */
function normalizeRegionalUf(value) {
  const normalized = slugifyGeo(value);
  return normalized === 'sao-paulo' ? 'SP' : String(value || '').trim().toUpperCase();
}

function regionalLocationSlug(city, uf) {
  const citySlug = slugifyGeo(city);
  const state = normalizeRegionalUf(uf);
  return citySlug && /^[A-Z]{2}$/.test(state) ? `${citySlug}-${state.toLowerCase()}` : '';
}

function buildRegionalItems(services, areas, jobs = []) {
  const items = [];
  const publishedById = new Map();
  for (const svc of services || []) {
    if (!svc || typeof svc.id !== 'string' || !svc.id) continue;
    // Defesa em profundidade: a lista já vem filtrada de
    // fetchPublishedServices, mas um rascunho nunca gera regional.
    if (svc.status && String(svc.status) !== 'published') continue;
    if (typeof svc.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(svc.slug.trim())) continue;
    publishedById.set(svc.id, svc);
  }
  const validAreas = (areas || []).filter((area) =>
    area && typeof area.serviceId === 'string' && typeof area.slug === 'string' && area.slug,
  );
  const areasByRegion = new Map();
  for (const area of validAreas) {
    const key = area.slug.toLowerCase();
    const group = areasByRegion.get(key) || [];
    group.push(area);
    areasByRegion.set(key, group);
  }
  const jobIdsByRegion = new Map();
  for (const job of jobs || []) {
    if (!job || String(job.status || '').toLowerCase() !== 'published') continue;
    if (typeof job.city !== 'string' || !job.city.trim()) continue;
    const regionSlug = regionalLocationSlug(job.city, job.state);
    const jobId = typeof job.id === 'string' && job.id.trim()
      ? job.id.trim()
      : (typeof job.slug === 'string' ? job.slug.trim() : '');
    if (!regionSlug || !jobId || isPublishedJobExpired(job)) continue;
    const current = jobIdsByRegion.get(regionSlug) || [];
    current.push(jobId);
    jobIdsByRegion.set(regionSlug, current);
  }

  const seenPaths = new Set();
  for (const area of validAreas) {
    if (!area || typeof area.serviceId !== 'string' || typeof area.slug !== 'string' || !area.slug) continue;
    const svc = publishedById.get(area.serviceId);
    if (!svc) continue;
    const regionalAreas = areasByRegion.get(area.slug.toLowerCase()) || [];
    const relatedServiceIds = [...new Set(regionalAreas
      .map((regionalArea) => regionalArea.serviceId)
      .filter((serviceId) => publishedById.has(serviceId)))];
    const context = {
      relatedServiceIds,
      publishedJobIds: jobIdsByRegion.get(area.slug.toLowerCase()) || [],
    };
    if (!isRegionalEditorialIndexable(area, svc, context)) continue;
    const pagePath = `/servicos/${svc.slug.trim()}/${area.slug}`;
    if (seenPaths.has(pagePath)) continue;
    seenPaths.add(pagePath);
    items.push({
      path: pagePath,
      lastmod: toDate(area.publishedAt || svc.published_at) || null,
      region: area.region,
      serviceSlug: svc.slug.trim(),
      ...((svc.hero_image_url || svc.card_image_url) ? { image: svc.hero_image_url || svc.card_image_url } : {}),
    });
  }
  items.sort((a, b) => a.path.localeCompare(b.path));
  return items.filter((item, idx) => idx === 0 || item.path !== items[idx - 1].path);
}

function countRegionalEditorialBlocked(services, areas, jobs = []) {
  const publishedById = new Map();
  for (const service of services || []) {
    if (!service || typeof service.id !== 'string' || !service.id) continue;
    if (service.status && String(service.status) !== 'published') continue;
    if (typeof service.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(service.slug.trim())) continue;
    publishedById.set(service.id, service);
  }
  const candidates = new Set((areas || [])
    .filter((area) => area && typeof area.serviceId === 'string' && typeof area.slug === 'string' && area.slug)
    .filter((area) => publishedById.has(area.serviceId))
    .map((area) => `/servicos/${publishedById.get(area.serviceId).slug.trim()}/${area.slug}`));
  const eligible = new Set(buildRegionalItems(services, areas, jobs).map((item) => item.path));
  return Math.max(0, candidates.size - eligible.size);
}

function csvEscape(value) {
  const s = value == null ? '' : String(value);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/**
 * CSV de inventário construído das MESMAS entries dos sitemaps publicados.
 * Colunas históricas preservadas primeiro; `image_urls`, `www_alias` e
 * `http_validation` são acréscimos ao final (compatíveis com consumidores
 * atuais). O alias www é registrado como variante do canônico — nunca
 * como URL indexável. Status HTTP não é sondado na geração: fica
 * explicitamente "não verificado".
 */
function buildSeoInventoryCsv(groups, generatedAt) {
  const header = 'url,canonical,page_type,region,publish_status,lastmod,generated_at,image_urls,www_alias,http_validation';
  const lines = [header];
  for (const group of groups) {
    for (const entry of group.entries || []) {
      const imageUrls = (entry.images || []).join('|');
      const wwwAlias = String(entry.loc || '').replace('://jsempregos.com.br', '://www.jsempregos.com.br');
      lines.push([
        csvEscape(entry.loc),
        csvEscape(entry.loc),
        csvEscape(group.type),
        csvEscape(entry.region || ''),
        'published',
        csvEscape(entry.lastmod || ''),
        csvEscape(generatedAt),
        csvEscape(imageUrls),
        csvEscape(wwwAlias),
        'não verificado',
      ].join(','));
    }
  }
  return `${lines.join('\n')}\n`;
}

/**
 * Publicações de blog no banco (complementares ao catálogo editorial local).
 * `tenant_id` é aplicado quando o tenant canônico é resolvido, para não vazar
 * artigo de outro tenant no sitemap público.
 */
async function fetchPublishedBlogPosts(supabase, tenantId) {
  const baseQuery = (select) => supabase
    .from('blog_posts')
    .select(select)
    .eq('status', 'PUBLISHED')
    .not('slug', 'is', null);
  let { data, error } = await baseQuery('slug,tenant_id,published_at,updated_at,created_at,status,cover_image_url,content_kind');
  if (error && /content_kind/i.test(error.message || '')) {
    const fallback = await baseQuery('slug,tenant_id,published_at,updated_at,created_at,status,cover_image_url');
    data = (fallback.data || []).map((row) => ({ ...row, content_kind: 'ARTICLE' }));
    error = fallback.error;
  }
  if (error) throw error;
  return (data || []).filter(r => {
    if (typeof r.slug !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(r.slug.trim())) return false;
    // Sem tenant resolvido não é possível escopar com segurança.
    if (tenantId && r.tenant_id !== tenantId) return false;
    if (!['ARTICLE', 'NEWS'].includes(String(r.content_kind || '').toUpperCase())) return false;
    return true;
  });
}

function editorialPath(post) {
  const slug = String(post?.slug || '').trim();
  return String(post?.content_kind || 'ARTICLE').toUpperCase() === 'NEWS'
    ? `/noticias/${slug}`
    : `/blog/${slug}`;
}

async function resolveTenantId(supabase) {
  const { data, error } = await supabase.from('tenants').select('id,slug').eq('slug', TENANT_SLUG).maybeSingle();
  if (error) {
    console.warn('[sitemap] tenant lookup failed:', error.message);
    return null;
  }
  return data?.id || null;
}

/**
 * Imagem editorial principal por página estática (arquivos reais já
 * usados nas páginas, via HERO_ASSETS/SERVICE_IMAGES). Páginas sem
 * entrada aqui não ganham <image:loc> — nunca a og-image genérica.
 * `toSitemapImageUrl` ainda exige que o arquivo exista em `public/`.
 */
const STATIC_PAGE_IMAGES = {
  '/': ['/images/home/banners/banner-principal.webp'],
  '/sobre': ['/images/sobre/banner-js-empregos.jpg', '/images/sobre/ceo.png'],
  '/servicos': ['/images/hero/servicos-hero.webp'],
  '/contato': ['/images/contato/fallbacks/contato.png'],
  '/trabalhe-conosco': ['/images/trabalhe-conosco/trabalhe-conosco.webp'],
  '/suporte': ['/images/suporte/hero/suporte.webp'],
};

function buildStaticPages() {
  const reg = loadSeoRegistry();
  const pages = Array.isArray(reg.staticPages) ? reg.staticPages : [];
  return pages
    .filter(p => p && p.indexable && p.sitemap === 'pages' && typeof p.path === 'string')
    .map(p => {
      const pagePath = p.path === '/' ? '/' : String(p.path).replace(/\/+$/, '') || '/';
      return {
        path: pagePath,
        // Sem data de conteúdo real, `lastmod` é OMITIDO: repetir a data de geração
        // anunciaria uma modificação inexistente a cada build.
        lastmod: toDate(p.lastmod) || null,
        images: STATIC_PAGE_IMAGES[pagePath] || [],
      };
    });
}

function write(file, content) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, file), content, 'utf8');
  console.log('wrote', file);
}

function buildRobots() {
  return `# ROBOTS.TXT - J&S Empregos LTDA
# Controle de indexação para motores de busca
#
# Observação: robots.txt NÃO é controle de acesso. Áreas privadas continuam
# protegidas por autenticação, RBAC e RLS — este arquivo apenas evita crawling.
# Content-Signal: search=yes, ai-input=yes, ai-train=no

Sitemap: ${SITE_URL}/sitemap.xml
Sitemap: ${SITE_URL}/sitemap-index.xml

User-agent: *
Allow: /

# Áreas privadas / autenticação
# Regras por prefixo (sem barra final) bloqueiam /rota, /rota/ e /rota/sub.
Disallow: /login
Disallow: /entrar
Disallow: /cadastro
Disallow: /recuperar-senha
Disallow: /redefinir-senha
Disallow: /auth/
Disallow: /onboarding
Disallow: /primeiro-acesso/
Disallow: /minha-conta
Disallow: /selecionar-tenant

# Áreas administrativas / dashboard
Disallow: /dashboard
Disallow: /candidato/
Disallow: /admin/

# APIs e internos
Disallow: /api/
Disallow: /supabase/

# Parâmetros de sessão/autenticação
Disallow: /*?session=*
Disallow: /*?code=*
Disallow: /*?token=*
Disallow: /*?error=*
Disallow: /*?redirect_to=*
`;
}

function makeSitemapFiles(prefix, label, items, fallbackDate, issues) {
  const normalized = items.map(i => ({
    loc: normalizeLoc(`${SITE_URL}${i.path}`),
    lastmod: i.lastmod ?? null,
    images: [...new Set((i.images || (i.image ? [i.image] : []))
      .map(toSitemapImageUrl)
      .filter(Boolean))],
  }));
  const deduped = dedupeEntries(normalized, prefix, issues);
  const chunks = chunkEntries(deduped.map(i => ({ ...i, xml: urlEntry(i.loc, i.lastmod, i.images) })));
  const files = [];
  if (chunks.length === 1) {
    const name = `${prefix}.xml`;
    write(name, wrapUrlset(chunks[0].map(x => x.xml), label));
    const lm = chunks[0].map(x => x.lastmod).filter(Boolean).sort().at(-1) || fallbackDate;
    files.push({
      loc: `${SITE_URL}/${name}`,
      lastmod: lm,
      urls: chunks[0].map(x => x.loc),
      // `lastmod` real por URL: o sitemap consolidado reaproveita estas datas em
      // vez de repetir a data de geração em todas as linhas.
      entries: chunks[0].map(x => ({ loc: x.loc, lastmod: x.lastmod, images: x.images })),
    });
  } else {
    for (let i = 0; i < chunks.length; i++) {
      const name = `${prefix}-${i + 1}.xml`;
      write(name, wrapUrlset(chunks[i].map(x => x.xml), `${label} (parte ${i + 1})`));
      const lm = chunks[i].map(x => x.lastmod).filter(Boolean).sort().at(-1) || fallbackDate;
      files.push({
        loc: `${SITE_URL}/${name}`,
        lastmod: lm,
        urls: chunks[i].map(x => x.loc),
        entries: chunks[i].map(x => ({ loc: x.loc, lastmod: x.lastmod, images: x.images })),
      });
    }
  }
  return files;
}

async function main() {
  const fallbackDate = new Date().toISOString().slice(0, 10);
  let jobs = [];
  let services = [];
  let blogArticles = [];
  let blogSourceAvailable = false;
  let courses = [];
  const warnings = [];
  const issues = [];
  const dynamicFetchFailures = [];

  let tenantId = null;
  let regionalAreas = [];
  if (SUPABASE_URL && SUPABASE_KEY) {
    const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    try {
      tenantId = await resolveTenantId(supabase);
      if (!tenantId) warnings.push(`Tenant '${TENANT_SLUG}' not resolved; skipping job URLs to avoid cross-tenant leakage.`);
      else jobs = await fetchPublishedJobs(supabase, tenantId);
    } catch (e) {
      const message = `Jobs fetch failed: ${e.message}`;
      warnings.push(message);
      dynamicFetchFailures.push(message);
    }
    try {
      services = await fetchPublishedServices(supabase);
    } catch (e) {
      const message = `Services fetch failed: ${e.message}`;
      warnings.push(message);
      dynamicFetchFailures.push(message);
    }
    try {
      if (tenantId) {
        blogArticles = await fetchPublishedBlogPosts(supabase, tenantId);
        if (blogArticles.length > 0) {
          blogSourceAvailable = true;
        } else {
          const { data: categories, error: categoryError } = await supabase
            .from('blog_categories')
            .select('id')
            .eq('tenant_id', tenantId)
            .eq('active', true)
            .limit(1);
          if (categoryError) throw categoryError;
          blogSourceAvailable = Array.isArray(categories) && categories.length > 0;
        }
      }
    } catch (e) {
      const message = `Blog fetch failed: ${e.message}`;
      warnings.push(message);
      dynamicFetchFailures.push(message);
    }
    try {
      courses = await fetchPublishedCourses(supabase);
    } catch (e) {
      const message = `Courses fetch failed: ${e.message}`;
      warnings.push(message);
      dynamicFetchFailures.push(message);
    }
    try {
      // Sem tenant resolvido não há escopo seguro: zero regional (nunca
      // inferir cobertura de outro tenant; company_locations é endereço de
      // cliente, jamais fonte regional).
      regionalAreas = tenantId ? await fetchPublishedServiceAreas(supabase, tenantId) : [];
      if (tenantId && !regionalAreas.length) {
        warnings.push('Nenhuma service_area publicada para o tenant; nenhuma página regional gerada.');
      }
      const semEditorialPronto = countRegionalEditorialBlocked(services, regionalAreas, jobs);
      if (semEditorialPronto > 0) {
        warnings.push(`${semEditorialPronto} página(s) regional(is) sem descrição e contexto factual complementar da localidade; a cobertura e os links comerciais permanecem disponíveis, mas as URLs ficam fora do sitemap e do CSV.`);
      }
    } catch (e) {
      const message = `Service areas fetch failed: ${e.message}`;
      warnings.push(message);
      dynamicFetchFailures.push(message);
    }
  } else {
    warnings.push('Supabase credentials missing; dynamic job/service URLs omitted (static pages only).');
  }

  if (
    shouldAbortGeneratedSeoWrite({
      hasSupabaseConfig: Boolean(SUPABASE_URL && SUPABASE_KEY),
      dynamicFetchFailures,
    })
  ) {
    throw new Error(
      `Supabase configurado, mas fonte dinâmica indisponível; nenhum artefato SEO foi sobrescrito: ${dynamicFetchFailures.join(' | ')}`,
    );
  }

  const staticItems = buildStaticPages();
  // Imagem da vaga: mídia editorial do CMS (metadata.imagem_url) quando
  // não é arte promocional do anunciante; senão o banner social já
  // aprovado no prerender. Sem imagem real aprovada, sem <image:loc>.
  const jobItems = jobs.map(j => {
    const slug = canonicalJobSlug(j.slug);
    const imagemUrl = isSourceArtMetadata(j.metadata)
      ? ''
      : (typeof j.metadata?.imagem_url === 'string' ? j.metadata.imagem_url.trim() : '');
    const image = imagemUrl || JOB_SOCIAL_IMAGE[j.slug] || JOB_SOCIAL_IMAGE[slug] || null;
    return {
      path: normalizeHtmlPath(`/vagas/${slug}`),
      lastmod: toDate(j.updated_at || j.published_at || j.created_at) || fallbackDate,
      ...(image ? { image } : {}),
    };
  });
  // `public_services_v1` não expõe `updated_at`: a data de publicação é a única
  // data real disponível e é a usada como `lastmod`.
  const serviceItems = services.map(s => {
    const image = s.hero_image_url || s.card_image_url || null;
    return {
      path: `/servicos/${s.slug}`,
      lastmod: toDate(s.published_at) || null,
      ...(image ? { image } : {}),
    };
  });

  // O CMS é autoritativo quando a consulta publicada termina com sucesso;
  // conteúdo local real fica como fallback somente quando a fonte não está disponível.
  const localArticles = blogSourceAvailable ? [] : loadLocalBlogArticles();
  const selectedBlogPosts = selectPublishedBlogPosts(localArticles, blogArticles, blogSourceAvailable)
    .filter((post) => validSlug(post.slug));
  const localBlogItems = selectedBlogPosts.filter((post) => !blogSourceAvailable).map(a => {
    const imageBlock = (a.blocks || []).find(b => b && b.type === 'image' && typeof b.src === 'string');
    // Imagem do sitemap = hero visível da página (arte sem texto), não a capa
    // com título impresso usada como imagem social.
    const image = a.cardImage || a.coverImage || a.cover_image || imageBlock?.src || null;
    return {
      path: `/blog/${a.slug}`,
      lastmod: toDate(a.updatedDate) || toDate(a.date) || fallbackDate,
      ...(image ? { image } : {}),
    };
  });
  const remoteBlogItems = selectedBlogPosts.filter((post) => blogSourceAvailable).map(b => ({
    path: editorialPath(b),
    lastmod: toDate(b.updated_at || b.published_at || b.created_at) || fallbackDate,
    ...(b.cover_image_url ? { image: b.cover_image_url } : {}),
  }));
  const blogItems = blogSourceAvailable ? remoteBlogItems : localBlogItems;

  // Cursos: registros publicados pela RPC pública são a fonte autoritativa.
  // Um slug publicado vence o conceito local com o mesmo slug; não há URL
  // paralela nem duplicação. Sem data real na allow-list pública, o lastmod é
  // omitido em vez de ser inventado.
  const courseMedia = new Map(
    loadCourseConcepts().filter((item) => validSlug(item?.slug) && typeof item.coverImage === 'string')
      .map((item) => [item.slug, item.coverImage]),
  );
  const courseItems = courses.map((c) => {
    const slug = String(c.slug).trim();
    const image = courseMedia.get(slug);
    return { path: `/cursos/${slug}`, lastmod: null, ...(image ? { image } : {}) };
  });

  const regionalItems = buildRegionalItems(services, regionalAreas, jobs);

  const pageFiles = makeSitemapFiles('sitemap-pages', 'Páginas públicas', staticItems, fallbackDate, issues);
  const jobFiles = makeSitemapFiles('sitemap-vagas', `Vagas publicadas (tenant: ${TENANT_SLUG})`, jobItems, fallbackDate, issues);
  const serviceFiles = makeSitemapFiles('sitemap-servicos', `Serviços publicados (tenant: ${TENANT_SLUG})`, serviceItems, fallbackDate, issues);
  const blogFiles = makeSitemapFiles('sitemap-blog', `Artigos publicados (tenant: ${TENANT_SLUG})`, blogItems, fallbackDate, issues);
  const regionalFiles = regionalItems.length
    ? makeSitemapFiles('sitemap-regional', `Serviços regionais publicados (tenant: ${TENANT_SLUG})`, regionalItems, fallbackDate, issues)
    : [];
  if (!regionalItems.length) {
    for (const staleRegionalFile of fs.readdirSync(OUT_DIR).filter((name) => /^sitemap-regional(?:-\d+)?\.xml$/.test(name))) {
      fs.unlinkSync(path.join(OUT_DIR, staleRegionalFile));
    }
  }
  // Sem curso publicado, nenhum sitemap de cursos é referenciado no índice
  // (arquivo vazio só geraria ruído no Search Console).
  const courseFiles = courseItems.length
    ? makeSitemapFiles('sitemap-cursos', 'Cursos publicados', courseItems, fallbackDate, issues)
    : [];

  // Sitemap principal = SITEMAPINDEX (decisão aprovada no gate 15/11/2026).
// `sitemap.xml` aponta para os sitemaps especializados em vez de repetir todas
// as URLs num único urlset: evita duplicação de conteúdo entre sitemap raiz e
// filhos e mantém a arquitetura upstream. O `lastmod` de cada especializado
// continua vindo da fonte real (não da data de geração).
  const categoryFiles = [...pageFiles, ...jobFiles, ...serviceFiles, ...blogFiles, ...regionalFiles, ...courseFiles];
  const indexItems = categoryFiles.map(f => ({ loc: f.loc, lastmod: f.lastmod }));
  const indexXml = wrapIndex(indexItems);
  write('sitemap.xml', indexXml);
  // Compatibilidade: `sitemap-index.xml` circulou em versões anteriores e em
  // tooling auxiliar. É gerado a partir da MESMA string raiz (mesmos filhos e
  // mesmas datas), portanto nunca diverge do `sitemap.xml` canônico.
  write('sitemap-index.xml', indexXml);

  // Alias de compatibilidade: `sitemap-paginas.xml` circulou em versões antigas e
  // em tooling auxiliar. É gerado a partir da MESMA fonte (mesmos URLs e datas)
  // para nunca divergir do sitemap canônico `sitemap-pages.xml`.
  const paginasAlias = pageFiles
    .flatMap(f => f.entries ?? [])
    .map(e => urlEntry(e.loc, e.lastmod, e.images))
    .join('\n\n');
  write(
    'sitemap-paginas.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n  <!-- Alias de compatibilidade de sitemap-pages.xml (mesma fonte gerada) -->\n\n${paginasAlias}\n</urlset>\n`,
  );

  write('robots.txt', buildRobots());

  // Inventário CSV servido — derivado das MESMAS entries publicadas acima
  // (nunca de uma segunda contagem), para sitemap e CSV não divergirem.
  const regionalRegionByLoc = new Map(
    regionalItems.map((i) => [normalizeLoc(`${SITE_URL}${i.path}`), i.region]),
  );
  const inventoryGroups = [
    { type: 'page', entries: pageFiles.flatMap((f) => f.entries || []) },
    { type: 'job', entries: jobFiles.flatMap((f) => f.entries || []) },
    { type: 'service', entries: serviceFiles.flatMap((f) => f.entries || []) },
    { type: 'article', entries: blogFiles.flatMap((f) => f.entries || []) },
    { type: 'course', entries: courseFiles.flatMap((f) => f.entries || []) },
    {
      type: 'service-regional',
      entries: regionalFiles.flatMap((f) => (f.entries || []).map((e) => ({
        ...e,
        region: regionalRegionByLoc.get(e.loc) || '',
      }))),
    },
  ];
  const generatedAt = new Date().toISOString();
  write('seo-inventory.csv', buildSeoInventoryCsv(inventoryGroups, generatedAt));

  const allUrls = [...pageFiles, ...jobFiles, ...serviceFiles, ...blogFiles, ...regionalFiles, ...courseFiles].flatMap(f => f.urls);
  const unique = new Set(allUrls);
  if (unique.size !== allUrls.length) issues.push(`Duplicatas canônicas detectadas entre sitemaps: ${allUrls.length - unique.size}`);
  for (const u of allUrls) {
    if (!u.startsWith('https://')) issues.push(`URL não-HTTPS: ${u}`);
  }

  const summary = {
    tenant: TENANT_SLUG,
    site: SITE_URL,
    generatedAt: new Date().toISOString(),
    counts: { pages: staticItems.length, jobs: jobItems.length, services: serviceItems.length, blog: blogItems.length, blogLocal: blogSourceAvailable ? 0 : localBlogItems.length, blogRemote: blogSourceAvailable ? remoteBlogItems.length : 0, courses: courseItems.length, regional: regionalItems.length, regionalAreas: regionalAreas.length, regionalEditorialBlocked: countRegionalEditorialBlocked(services, regionalAreas, jobs), sitemapFiles: indexItems.length, urlsUnique: unique.size },
    blogSource: blogSourceAvailable ? 'supabase-cms' : 'local-fallback',
    warnings,
    issues,
  };
  fs.writeFileSync(path.join(process.cwd(), 'scripts', '.seo-generate-last.json'), JSON.stringify(summary, null, 2), 'utf8');
  console.log(JSON.stringify(summary, null, 2));
  if (warnings.length) console.warn('WARNINGS:', warnings.join(' | '));
  if (issues.length) console.warn('ISSUES:', issues.join(' | '));
}

import { fileURLToPath } from 'node:url';
const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  main().catch(e => { console.error(e); process.exit(1); });
}

export { main, buildStaticPages, fetchPublishedJobs, fetchPublishedServices, fetchPublishedBlogPosts, editorialPath, fetchPublishedCourses, loadCourseConceitoSlugs, fetchPublishedServiceAreas, buildRegionalItems, countRegionalEditorialBlocked, parseServiceArea, slugifyGeo, buildSeoInventoryCsv, loadLocalBlogArticles, resolveTenantId, loadDotEnv, normalizeLoc, urlEntry, toSitemapImageUrl, isSourceArtMetadata, SITE_URL, TENANT_SLUG, OUT_DIR };
