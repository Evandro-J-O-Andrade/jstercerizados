import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import publicJobSlugAliases from '../src/config/public-job-slug-aliases.json' with { type: 'json' };
import { buildJobMeta } from '../src/seo/job-seo.mjs';
import {
  normalizeInternalHtmlHref,
  normalizeHtmlPath,
  normalizeSitemapUrl as normalizeLoc,
} from '../src/utils/canonical-url.mjs';
import {
  decodeCmsBlogArticle,
  getArticleGallery,
  isCmsBlogArticleEnvelope,
  selectPublishedBlogPosts,
} from '../src/content/cms-blog-content.mjs';
import { isRegionalEditorialIndexable } from '../src/utils/regional-editorial.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC_DIR = path.join(ROOT, 'public');
function canonicalJobSlug(slug) { return publicJobSlugAliases[slug] ?? slug; }
function canonicalJobPath(slug) {
  return normalizeHtmlPath(`/vagas/${canonicalJobSlug(slug)}`);
}
function canonicalizePublicJobHref(href, knownHtmlPaths = []) {
  if (!String(href).startsWith('/vagas')) return null;
  const suffixAt = href.search(/[?#]/);
  const pathname = suffixAt < 0 ? href : href.slice(0, suffixAt);
  const suffix = suffixAt < 0 ? '' : href.slice(suffixAt);
  if (pathname === '/vagas' || pathname === '/vagas/') {
    return `${normalizeHtmlPath(`/vagas${suffix}`)}`;
  }
  if (!pathname.startsWith('/vagas/')) return null;

  const encodedSlug = pathname.slice('/vagas/'.length).replace(/\/+$/, '');
  if (!encodedSlug) return `${normalizeHtmlPath(`/vagas${suffix}`)}`;
  let slug;
  try { slug = decodeURIComponent(encodedSlug); } catch { return null; }
  const canonicalSlug = canonicalJobSlug(slug);
  const canonicalPath = canonicalJobPath(slug);
  const known = new Set((knownHtmlPaths || []).map(normalizeHtmlPath));
  if (canonicalSlug !== slug || known.has(canonicalPath)) {
    return `${canonicalPath}${suffix}`;
  }
  return null;
}

function loadSeoRegistry() {
  const p = path.join(ROOT, 'src', 'seo', 'public-seo-registry.json');
  if (!fs.existsSync(p)) throw new Error(`Registry SEO ausente: ${p}`);
  const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

/** Catálogo editorial real usado somente como fallback enquanto o CMS não está ativo. */
const BLOG_POSTS_FILE = path.join(ROOT, 'src', 'content', 'blog-posts.json');

/**
 * Normaliza 'YYYY-MM-DD' sem passar por `new Date()`, que em fusos negativos
 * deslocaria o dia (o catálogo usa datas puras, sem timezone).
 *
 * @param {unknown} v
 * @returns {string|null} 'YYYY-MM-DD' ou null quando não há data utilizável
 */
function isoDateOnly(v) {
  if (v == null) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v).trim());
  if (!m) return null;
  const [, y, mo, d] = m;
  const probe = new Date(Date.UTC(Number(y), Number(mo) - 1, Number(d)));
  if (Number.isNaN(probe.getTime())) return null;
  if (probe.getUTCFullYear() !== Number(y) || probe.getUTCMonth() !== Number(mo) - 1 || probe.getUTCDate() !== Number(d)) return null;
  return `${y}-${mo}-${d}`;
}

/**
 * Carrega o catálogo editorial local.
 * Fail-closed: ausência, JSON inválido, ausência de array ou de artigos com slug
 * utilizável lançam erro — o conteúdo editorial é obrigatório, não opcional.
 *
 * @returns {Array<object>} artigos normalizados (slug, title, excerpt, date, updatedDate, lastmod, category, authorName, keywords, blocks)
 */
function loadLocalBlogPosts() {
  if (!fs.existsSync(BLOG_POSTS_FILE)) throw new Error(`Catálogo editorial ausente: ${BLOG_POSTS_FILE}`);
  let raw;
  try {
    raw = JSON.parse(fs.readFileSync(BLOG_POSTS_FILE, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    throw new Error(`Catálogo editorial inválido (JSON não parseável) em ${BLOG_POSTS_FILE}: ${e.message}`);
  }
  if (!Array.isArray(raw)) throw new Error(`Catálogo editorial inválido em ${BLOG_POSTS_FILE}: esperado array de artigos.`);
  const seen = new Set();
  const out = [];
  for (const item of raw) {
    if (!item || !validSlug(item.slug) || seen.has(item.slug)) continue;
    const published = isoDateOnly(item.date);
    if (!published) continue;
    const updated = isoDateOnly(item.updatedDate);
    seen.add(item.slug);
    out.push({
      slug: item.slug,
      title: safeText(item.title),
      excerpt: safeText(item.excerpt),
      date: published,
      updatedDate: updated,
      lastmod: updated || published,
      category: safeText(item.category),
      authorName: safeText(item.authorName),
      readTime: safeText(item.readTime),
      keywords: Array.isArray(item.keywords) ? item.keywords.map(safeText).filter(Boolean) : [],
      blocks: Array.isArray(item.blocks) ? item.blocks : [],
      // Papéis editoriais separados: banner no hero, capa para social/OG.
      coverImage: safeText(item.coverImage || item.cover_image),
      cardImage: safeText(item.cardImage || item.card_image),
      bannerImage: safeText(item.bannerImage || item.banner_image),
      insideImage: safeText(item.insideImage || item.inside_image),
      insideAlt: safeText(item.insideAlt || item.inside_alt),
      imageAlt: safeText(item.imageAlt || item.image_alt),
      gallery: Array.isArray(item.gallery) ? item.gallery.map(safeText).filter(Boolean) : [],
      galleryAlt: item.galleryAlt && typeof item.galleryAlt === 'object' ? item.galleryAlt : {},
    });
  }
  if (!out.length) throw new Error(`Catálogo editorial sem artigos válidos em ${BLOG_POSTS_FILE}.`);
  return out;
}
const REGISTRY = loadSeoRegistry();
const SITE_URL = REGISTRY.siteUrl || 'https://jsempregos.com.br';
const TENANT_SLUG = REGISTRY.tenantSlug || 'js-empregos';
const BRAND = REGISTRY.brand?.name || 'J&S Empregos LTDA';
const BRAND_ALIASES = Array.isArray(REGISTRY.brand?.alternateNames) ? REGISTRY.brand.alternateNames : ['J&S Empregos', 'JS Empregos', 'JSEmpregos'];

function loadDotEnv(file) {
  const p = path.join(ROOT, file);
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

function escHtml(v) {
  return String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
function safeText(v) {
  return String(v ?? '')
    .replace(/<[^>]*>/g, ' ')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}
function trimDesc(s, max = 160) {
  const v = safeText(s);
  if (v.length <= max) return v;
  return v.slice(0, max - 1).replace(/\s+\S*$/, '') + '…';
}
// O sitemap é a fonte canônica de URLs públicas. Reutilizar o mesmo normalizador
// evita que o cross-check trate `/rota` e `/rota/` como recursos diferentes.
function absUrl(p) { return normalizeLoc(SITE_URL + (p === '/' ? '/' : p)); }
function isAbsUrl(v) { return /^https?:\/\//i.test(String(v || '')); }

export function canonicalizePublishedInternalLinks(html, knownHtmlPaths = []) {
  return String(html).replace(/\bhref=(["'])(\/[^"']*)\1/gi, (match, quote, href) => {
    const canonical = canonicalizePublicJobHref(href, knownHtmlPaths)
      ?? normalizeInternalHtmlHref(href, knownHtmlPaths, SITE_URL);
    return `href=${quote}${canonical}${quote}`;
  });
}
/**
 * Assets reais possuem espaços no nome (ex.: "Abarca Moveis.jpg"). Um espaço
 * cru em og:image/JSON-LD é URL inválida para crawlers e para o WhatsApp,
 * então cada segmento é codificado sem duplicar escapes existentes.
 */
function encodeAssetPath(p) {
  return String(p).split('/').map((seg) => {
    try { return encodeURIComponent(decodeURIComponent(seg)); }
    catch { return encodeURIComponent(seg); }
  }).join('/');
}
function toPublicImageUrl(v) {
  if (!v) return absUrl('/images/brand/og-image.jpg');
  if (isAbsUrl(v)) return String(v);
  return absUrl(encodeAssetPath(String(v).startsWith('/') ? v : `/${v}`));
}
/**
 * Arte promocional com texto (cartaz do anunciante) nunca é fotografia
 * editorial: fica fora do og:image e do JSON-LD. Mesma regra do cliente em
 * `src/utils/job-media.ts`.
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
/**
 * Banner social (1200×630 JPEG) derivado da fotografia editorial da vaga,
 * usado quando o CMS não tem imagem aprovada e o logo não é a melhor escolha.
 * Formatos raster compatíveis com WhatsApp/Facebook; nada de texto na arte.
 */
const JOB_SOCIAL_IMAGE = {
  'auxiliar-de-laminacao-poa-2026-11': '/images/vagas/auxiliar-de-laminacao/og-auxiliar-de-laminacao.jpg',
};
function validSlug(s) { return typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.trim()); }
function jsonLd(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError('JSON-LD root must be an object');
  }
  const serialized = JSON.stringify(value);
  if (serialized.length > 1024 * 1024) {
    throw new RangeError('JSON-LD exceeds the 1 MiB limit');
  }
  return serialized.replace(/[<>&\u2028\u2029]/gu, (char) => ({
    '<': '\\u003c',
    '>': '\\u003e',
    '&': '\\u0026',
    '\u2028': '\\u2028',
    '\u2029': '\\u2029',
  })[char]);
}
function toDate(v) { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10); }
function isPublishedJobExpired(job, now = Date.now()) {
  const metadata = job?.metadata && typeof job.metadata === 'object' ? job.metadata : {};
  const expiresAt = job?.expires_at || metadata.expires_at || metadata.expiresAt;
  if (!expiresAt) return false;
  const expiresAtMs = new Date(expiresAt).getTime();
  return Number.isFinite(expiresAtMs) && expiresAtMs <= now;
}

const STATIC_META = Object.fromEntries(
  (REGISTRY.staticPages || []).filter(p => p && p.indexable && p.sitemap === 'pages').map(p => [
    p.path,
    {
      title: p.title || `${BRAND}`,
      description: p.description || BRAND,
      h1: p.h1 || p.title || BRAND,
      intro: p.description || '',
      changefreq: p.changefreq || 'monthly',
      priority: p.priority || '0.5',
    },
  ])
);
const STATIC_PATHS = Object.keys(STATIC_META);

async function resolveTenantId(supabase) {
  const { data, error } = await supabase.from('tenants').select('id,slug').eq('slug', TENANT_SLUG).maybeSingle();
  if (error) throw new Error(`Tenant lookup failed: ${error.message}`);
  if (!data?.id) throw new Error(`Tenant '${TENANT_SLUG}' não encontrado`);
  return data.id;
}
async function fetchAll(supabase, table, select, build) {
  const out = []; const pageSize = 500;
  for (let offset = 0; offset < 100000; offset += pageSize) {
    let q = supabase.from(table).select(select).range(offset, offset + pageSize - 1);
    q = build(q);
    const { data, error } = await q;
    if (error) throw new Error(`${table}: ${error.message}`);
    const rows = data || [];
    out.push(...rows);
    if (rows.length < pageSize) break;
  }
  return out;
}

async function hasActiveBlogCategories(supabase, tenantId) {
  const { data, error } = await supabase
    .from('blog_categories')
    .select('id')
    .eq('tenant_id', tenantId)
    .eq('active', true)
    .limit(1);
  if (error) throw new Error(`blog_categories: ${error.message}`);
  return Array.isArray(data) && data.length > 0;
}

function buildStaticEntries() {
  return STATIC_PATHS.map(p => { const m = STATIC_META[p]; return { kind: 'static', path: p, name: m.h1, title: m.title, description: trimDesc(m.description), h1: m.h1, intro: m.intro, image: '/images/brand/og-image.jpg', source: null }; });
}
export function buildJobEntry(job) {
  const name = safeText(job.title);
  const { title, description: desc } = buildJobMeta({ title: name, city: safeText(job.city), state: safeText(job.state), brand: BRAND });
  // Imagem própria da vaga (CMS) → banner social gerado da fotografia editorial
  // → marca institucional. Arte promocional com texto (cartaz) já foi
  // descartada no flatten dos metadados, nunca chega aqui.
  const image = toPublicImageUrl(
    job.imagem_url || JOB_SOCIAL_IMAGE[job.slug] || JOB_SOCIAL_IMAGE[canonicalJobSlug(job.slug)] || '/images/brand/og-image.jpg',
  );
  return { kind: 'job', path: canonicalJobPath(job.slug), name, title, description: desc, h1: name, intro: desc, image, source: job, lastmod: toDate(job.updated_at || job.published_at || job.created_at) };
}
function buildServiceEntry(svc) {
  const name = safeText(svc.name);
  const title = `${safeText(svc.seo_title) || name} | ${BRAND}`;
  const desc = trimDesc(svc.seo_description || svc.short_description || svc.description || `Conheça o serviço ${name} da J&S Empregos.`);
  const image = toPublicImageUrl(svc.hero_image_url || svc.card_image_url || '/images/brand/og-image.jpg');
  return { kind: 'service', path: `/servicos/${svc.slug}`, name, title, description: desc, h1: name, intro: trimDesc(svc.short_description || svc.description || desc, 220), image, source: svc, lastmod: toDate(svc.published_at) };
}
// --- Regionais: mesma fonte do gerador — linhas `service_areas` PUBLICADAS
// no CMS (serviço + município/UF aprovados pela J&S). company_locations é
// endereço de empresa cliente e NUNCA fonte regional. Helpers espelhados de
// generate-seo-files.mjs porque os scripts rodam isolados; slug em geo-slug.ts.
const GEO_ACCENT_MAP = { á: 'a', à: 'a', ã: 'a', â: 'a', ä: 'a', é: 'e', è: 'e', ê: 'e', ë: 'e', í: 'i', ì: 'i', î: 'i', ï: 'i', ó: 'o', ò: 'o', õ: 'o', ô: 'o', ö: 'o', ú: 'u', ù: 'u', û: 'u', ü: 'u', ç: 'c', ñ: 'n' };
function slugifyGeo(text) {
  return String(text || '').split('').map((ch) => GEO_ACCENT_MAP[ch.toLowerCase()] || ch.toLowerCase()).join('').trim().replace(/[^a-z0-9\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
}
function regionalLocationSlug(city, state) {
  const stateSlug = slugifyGeo(state);
  const uf = stateSlug === 'sao-paulo' ? 'sp' : (/^[a-z]{2}$/.test(stateSlug) ? stateSlug : '');
  const citySlug = slugifyGeo(city);
  return citySlug && uf ? `${citySlug}-${uf}` : '';
}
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
    serviceId, city, uf, region: `${city}/${uf}`, slug: `${municipioSlug}-${uf.toLowerCase()}`, publishedAt: row.published_at || null,
    isHeadquarters: row.is_headquarters === true,
    headline: typeof row.headline === 'string' && row.headline.trim() ? row.headline.trim() : null,
    description: typeof row.description === 'string' && row.description.trim() ? row.description.trim() : null,
    seoTitle: typeof row.seo_title === 'string' && row.seo_title.trim() ? row.seo_title.trim() : null,
    seoDescription: typeof row.seo_description === 'string' && row.seo_description.trim() ? row.seo_description.trim() : null,
  };
}
export function buildRegionalServiceEntry(svc, area, context = {}) {
  const base = buildServiceEntry(svc);
  // Conteúdo regional do CMS quando publicado; sem ele, deriva do serviço —
  // nunca inventar presença física nem LocalBusiness por município.
  return {
    ...base,
    path: `/servicos/${svc.slug}/${area.slug}`,
    name: `${base.name} em ${area.city}`,
    title: area.seoTitle ? `${area.seoTitle} | ${BRAND}` : `${base.name} em ${area.region} | ${BRAND}`,
    description: area.seoDescription ? trimDesc(area.seoDescription, 220) : base.description,
    h1: area.headline || `${base.name} em ${area.region}`,
    intro: trimDesc(area.description || `${base.name} para empresas em ${area.region}. ${base.intro}`, 220),
    imageAlt: `Imagem ilustrativa do serviço ${base.name}; cobertura comercial publicada em ${area.region}.`,
    regional: {
      city: area.city,
      uf: area.uf,
      region: area.region,
      isHeadquarters: area.isHeadquarters === true,
      description: area.description || '',
      servicePath: `/servicos/${svc.slug}`,
      relatedServices: Array.isArray(context.relatedServices) ? context.relatedServices : [],
      jobs: Array.isArray(context.jobs) ? context.jobs : [],
      faqItems: Array.isArray(context.faqItems) ? context.faqItems : [],
    },
  };
}

export function buildRegionalServiceContext(area, regionalAreas = [], services = [], jobs = []) {
  const eligibleById = new Map((services || []).map((service) => [service.id, service]));
  const sameRegion = (regionalAreas || []).filter((candidate) => candidate.slug === area.slug);
  const relatedAreaRows = sameRegion.filter((candidate) =>
    candidate.serviceId !== area.serviceId && eligibleById.has(candidate.serviceId),
  );
  const relatedServices = relatedAreaRows.map((relatedArea) => {
    const relatedService = eligibleById.get(relatedArea.serviceId);
    const entry = buildServiceEntry(relatedService);
    return {
      id: relatedService.id,
      name: safeText(relatedService.name),
      path: `/servicos/${relatedService.slug}/${area.slug}`,
      description: trimDesc(relatedService.short_description || relatedService.description, 180),
      image: entry.image,
    };
  });
  const localJobs = (jobs || []).filter((job) =>
    String(job.status || '').toLowerCase() === 'published' &&
    !isPublishedJobExpired(job) &&
    regionalLocationSlug(job.city, job.state) === area.slug,
  );
  const serviceName = safeText(eligibleById.get(area.serviceId)?.name);
  return {
    relatedServiceIds: [...new Set(sameRegion
      .map((candidate) => candidate.serviceId)
      .filter((serviceId) => eligibleById.has(serviceId)))],
    publishedJobIds: localJobs.map((job) => String(job.id || job.slug || '')).filter(Boolean),
    city: area.city,
    uf: area.uf,
    isHeadquarters: area.isHeadquarters === true,
    description: area.description || '',
    servicePath: `/servicos/${eligibleById.get(area.serviceId)?.slug || ''}`,
    serviceName,
    relatedServices,
    jobs: localJobs,
    faqItems: [
      {
        question: `Quais outros serviços têm cobertura publicada em ${area.city}?`,
        answer: relatedServices.length
          ? `Além de ${serviceName}, a cobertura publicada inclui ${relatedServices.map((item) => item.name).join(', ')}.`
          : `A associação publicada confirma a cobertura de ${serviceName} em ${area.city}/${area.uf}.`,
      },
      {
        question: `Há vagas publicadas em ${area.city}?`,
        answer: localJobs.length
          ? `A consulta pública encontrou ${localJobs.length} vaga(s) publicada(s) em ${area.city}, incluindo ${localJobs.slice(0, 3).map((job) => safeText(job.title)).join(', ')}.`
          : `A consulta pública não encontrou vagas publicadas em ${area.city} neste momento.`,
      },
      {
        question: `Como solicitar orçamento de ${serviceName} em ${area.city}?`,
        answer: `Use o formulário da página regional para revisar o serviço e município antes de continuar o atendimento.`,
      },
    ],
  };
}

export function buildBlogEntry(post) {
  const name = safeText(post.title);
  const isNews = String(post.content_kind || '').toUpperCase() === 'NEWS';
  const title = `${safeText(post.seo_title) || name} | ${BRAND}`;
  const desc = trimDesc(post.seo_description || post.excerpt || post.meta_description || `Leia "${name}" ${isNews ? 'no Jornal' : 'no blog'} da J&S Empregos.`);
  const article = decodeCmsBlogArticle(post.content, post.slug);
  const image = toPublicImageUrl(article?.coverImage || article?.cardImage || post.cover_image_url || '/images/brand/og-image.jpg');
  const heroImage = toPublicImageUrl(article?.bannerImage || article?.cardImage || article?.coverImage || post.cover_image_url || '/images/brand/og-image.jpg');
  const source = article ? { ...post, localArticle: article } : post;
  return { kind: isNews ? 'news' : 'blog', path: isNews ? `/noticias/${post.slug}` : `/blog/${post.slug}`, name, title, description: desc, h1: name, intro: trimDesc(post.excerpt || post.meta_description || desc, 220), image, imageAlt: article?.imageAlt || name, heroImage, source, lastmod: toDate(post.updated_at || post.published_at || post.created_at) };
}

export function selectPrerenderBlogPosts(localPosts, remotePosts, remoteSourceAvailable) {
  return selectPublishedBlogPosts(localPosts, remotePosts, remoteSourceAvailable);
}
/**
 * Converte um artigo do catálogo editorial local no mesmo formato de entrada
 * usado pelo prerender, permitindo reutilizar head, JSON-LD e corpo.
 */
function buildLocalBlogEntry(article) {
  const name = safeText(article.title);
  const title = `${name} | ${BRAND}`;
  const desc = trimDesc(article.excerpt || `Leia "${name}" no blog da J&S Empregos.`);
  return {
    kind: 'blog',
    path: `/blog/${article.slug}`,
    name,
    title,
    description: desc,
    h1: name,
    intro: trimDesc(article.excerpt || desc, 220),
    // Capa editorial do kit quando o tema tem arte; sem arte, mantém a imagem
    // institucional genérica (nunca aponta para arquivo inexistente).
    // `image` (OG) usa a capa; o hero usa o banner panorâmico. O fallback
    // continua compatível com artigos antigos que ainda não possuem o pacote.
    image: toPublicImageUrl(
      article.coverImage || article.cardImage || article.cover_image || '/images/brand/og-image.jpg',
    ),
    imageAlt: article.imageAlt || name,
    heroImage: toPublicImageUrl(
      article.bannerImage || article.cardImage || article.coverImage || article.cover_image || '/images/brand/og-image.jpg',
    ),
    // `localArticle` mantém os campos do JSON separados do formato do Supabase:
    // as datas já são 'YYYY-MM-DD' e não devem ser reinterpretadas por fuso.
    source: { localArticle: article },
    lastmod: article.lastmod,
    wordCount: countWords(article.blocks),
  };
}

function buildCourseEntry(course) {
  const name = safeText(course.title);
  const desc = trimDesc(course.summary || name);
  const media = readCursoConceitos().find((item) => item.slug === course.slug);
  return {
    kind: 'course',
    path: normalizeHtmlPath(`/cursos/${course.slug}`),
    name,
    title: `${name} | ${BRAND}`,
    description: desc,
    h1: name,
    intro: trimDesc(course.summary || desc, 220),
    image: toPublicImageUrl(media?.coverImage || '/images/brand/og-image.jpg'),
    imageAlt: media?.imageAlt || name,
    heroImage: toPublicImageUrl(
      media?.bannerImage || media?.coverImage || '/images/brand/og-image.jpg',
    ),
    source: course,
    // Sem data na allow-list pública de `courses`: lastmod omitido.
  };
}

/**
 * Formata 'YYYY-MM-DD' para exibição (DD/MM/YYYY) sem passar por `new Date()`,
 * que em fusos negativos mostraria o dia anterior.
 */
function formatIsoDate(value) {
  const d = isoDateOnly(value);
  if (!d) return '';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

/** Conta palavras do texto puro do artigo (usado como `wordCount` no JSON-LD). */
function countWords(blocks) {
  const text = (Array.isArray(blocks) ? blocks : [])
    .map(b => (b && (b.type === 'list' ? (Array.isArray(b.items) ? b.items : []) : [b.text])).filter(v => safeText(v)).join(' '))
    .join(' ');
  return text.split(/\s+/).filter(Boolean).length;
}

/**
 * Renderiza os blocos editoriais do catálogo local (parágrafo, heading e lista),
 * com escape de HTML. Reaproveita a mesma estrutura de `ArticleBlocks`
 * (src/pages/BlogPost.tsx) para manter paridade entre HTML pré-renderizado e React.
 */
function renderArticleBlocks(blocks, h, t) {
  if (!Array.isArray(blocks) || !blocks.length) return '';
  const out = [];
  for (const block of blocks) {
    if (!block || typeof block !== 'object') continue;
    if (block.type === 'heading') {
      const text = t(block.text);
      if (text) out.push(`<h2>${text}</h2>`);
      continue;
    }
    if (block.type === 'list') {
      const items = (Array.isArray(block.items) ? block.items : []).map(v => safeText(v)).filter(Boolean);
      if (items.length) out.push(`<ul>${items.map(i => `<li>${h(i)}</li>`).join('')}</ul>`);
      continue;
    }
    // CTA contextual ao fim do artigo. Paridade com o bloco `cta` de
    // src/pages/BlogPost.tsx; o destino é rota interna já existente.
    if (block.type === 'cta') {
      const label = t(block.label);
      const href = safeText(block.href);
      if (!label || !href || !href.startsWith('/')) continue;
      out.push(`<p><a href="${h(href)}">${label}</a></p>`);
      continue;
    }
    // Imagem interna entre seções (arte do kit sem texto impresso). Mantém
    // paridade com `ArticleBlocks` em src/pages/BlogPost.tsx.
    if (block.type === 'image') {
      const src = safeText(block.src);
      const alt = safeText(block.alt);
      if (!src) continue;
      const caption = t(block.caption);
      out.push(
        `<figure><img src="${h(src)}" alt="${h(alt)}" loading="lazy" decoding="async" class="h-auto w-full rounded-xl object-contain" />${caption ? `<figcaption>${caption}</figcaption>` : ''}</figure>`,
      );
      continue;
    }
    const text = t(block.text);
    if (text) out.push(`<p>${text}</p>`);
  }
  return out.join('\n');
}

function breadcrumbs(entry) {
  const items = [{ name: 'Início', item: absUrl('/') }];
  if (entry.kind === 'job') items.push({ name: 'Vagas', item: absUrl('/vagas') });
  if (entry.kind === 'service') items.push({ name: 'Serviços', item: absUrl('/servicos') });
  if (entry.kind === 'service' && entry.regional?.servicePath) {
    items.push({ name: entry.regional.serviceName || entry.name.split(' em ')[0], item: absUrl(entry.regional.servicePath) });
  }
  if (entry.kind === 'blog') items.push({ name: 'Blog', item: absUrl('/blog') });
  if (entry.kind === 'news') items.push({ name: 'Notícias', item: absUrl('/noticias') });
  if (entry.kind === 'course') items.push({ name: 'Cursos', item: absUrl('/cursos') });
  if (entry.path !== '/') items.push({ name: entry.name, item: absUrl(entry.path) });
  return { '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.item })) };
}
export function pageSchema(entry) {
  const url = absUrl(entry.path);
  const organization = REGISTRY.organization || {};
  const organizationId = SITE_URL + '/#organization';
  const organizationSchema = {
    '@type': organization.types || ['Organization', 'LocalBusiness', 'EmploymentAgency'],
    '@id': organizationId,
    name: BRAND,
    alternateName: BRAND_ALIASES,
    url: SITE_URL + '/',
    ...(organization.logo ? { logo: absUrl(organization.logo) } : {}),
    ...(organization.description ? { description: safeText(organization.description) } : {}),
    ...(organization.foundingDate ? { foundingDate: organization.foundingDate } : {}),
    ...(organization.telephone ? { telephone: organization.telephone } : {}),
    ...(organization.email ? { email: organization.email } : {}),
    ...(organization.address ? { address: { '@type': 'PostalAddress', ...organization.address } } : {}),
    ...(organization.contactPoint ? { contactPoint: organization.contactPoint } : {}),
    ...(Array.isArray(organization.sameAs) && organization.sameAs.length ? { sameAs: organization.sameAs } : {}),
  };
  const graph = [
    organizationSchema,
    { '@type': 'WebSite', '@id': SITE_URL + '/#website', name: REGISTRY.brand?.shortName || 'J&S Empregos', alternateName: BRAND_ALIASES, url: SITE_URL + '/', inLanguage: 'pt-BR', publisher: { '@id': organizationId } },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: entry.title, description: entry.description, inLanguage: 'pt-BR', isPartOf: { '@id': SITE_URL + '/#website' }, about: { '@id': organizationId } },
  ];
  if (entry.path !== '/') graph.push(breadcrumbs(entry));
  if (entry.kind === 'service') {
    const service = { '@type': 'Service', name: entry.name, description: entry.description, url, image: entry.image, provider: { '@id': SITE_URL + '/#organization' } };
    if (entry.regional?.city) service.areaServed = { '@type': 'City', name: entry.regional.city };
    graph.push(service);
  }
  if (entry.kind === 'blog' || entry.kind === 'news') {
    const p = entry.source || {};
    // Artigos locais trazem `localArticle` com datas 'YYYY-MM-DD' puras; os
    // remotos usam os campos de timestamp do Supabase. A precedência do campo
    // local evita reinterpretação de fuso em cima de uma data já normalizada.
    const article_ = p.localArticle || {};
    const published = isoDateOnly(article_.date) || p.published_at || p.created_at;
    const modified = isoDateOnly(article_.updatedDate) || isoDateOnly(article_.date) || p.updated_at || published;
    const authorName = article_.authorName || p.author_name;
    const article = { '@type': entry.kind === 'news' ? 'NewsArticle' : 'BlogPosting', headline: entry.name, description: entry.description, url, mainEntityOfPage: { '@type': 'WebPage', '@id': url }, publisher: { '@id': SITE_URL + '/#organization' } };
    if (published) article.datePublished = published;
    if (modified) article.dateModified = modified;
    if (entry.image) article.image = [entry.image];
    if (safeText(authorName)) article.author = { '@type': 'Person', name: safeText(authorName) };
    const kw = Array.isArray(article_.keywords) ? article_.keywords.filter(k => safeText(k)) : [];
    if (kw.length) article.keywords = kw.map(k => safeText(k)).join(', ');
    const wordCount = typeof entry.wordCount === 'number' && entry.wordCount > 0 ? entry.wordCount : undefined;
    if (wordCount) article.wordCount = wordCount;
    if (article_.category) article.articleSection = safeText(article_.category);
    if (article_.readTime) article.timeRequired = article_.readTime;
    article.inLanguage = 'pt-BR';
    graph.push(article);
  }
  if (entry.kind === 'job') {
    const j = entry.source || {};
    const posted = j.published_at || j.created_at;
    const desc = safeText(j.description);
    if (entry.name && desc && posted && (safeText(j.city) || safeText(j.state))) {
      const posting = { '@type': 'JobPosting', title: entry.name, description: desc, url, datePosted: posted };
      if (entry.image) posting.image = [entry.image];
      const employerName = safeText(j.company_name);
      const hiringName = employerName && employerName.toLowerCase() !== BRAND.toLowerCase() ? employerName : 'confidential';
      posting.hiringOrganization = { '@type': 'Organization', name: hiringName };
      if (j.city || j.state) posting.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: safeText(j.city) || undefined, addressRegion: safeText(j.state) || undefined, addressCountry: 'BR' } };
      if (j.contract_type) posting.employmentType = ({ clt: 'FULL_TIME', internship: 'INTERN', temporary: 'TEMPORARY', freelance: 'CONTRACTOR', contracted: 'CONTRACTOR' }[String(j.contract_type).toLowerCase()] || undefined);
      if (String(j.work_mode || '').toLowerCase() === 'remote') posting.jobLocationType = 'TELECOMMUTE';
      if (j.expires_at) posting.validThrough = j.expires_at;
      // Remuneração e benefícios só entram quando existem no registro publicado.
      if (j.salary_min != null) {
        const unit = String(j.salary_type || '').toLowerCase() === 'hourly' ? 'HOUR' : 'MONTH';
        posting.baseSalary = {
          '@type': 'MonetaryAmount',
          currency: 'BRL',
          value: {
            '@type': 'QuantitativeValue',
            minValue: Number(j.salary_min),
            ...(j.salary_max != null ? { maxValue: Number(j.salary_max) } : {}),
            unitText: unit,
          },
        };
      }
      if (j.benefits) {
        const list = String(j.benefits).split(/[,;\n]/).map(s => s.trim()).filter(Boolean);
        if (list.length) posting.jobBenefits = list;
      }
      graph.push(posting);
    }
  }
  return { '@context': 'https://schema.org', '@graph': graph };
}

function renderFooter() {
  // Rodapé institucional equivalente ao do React (src/components/layout/Footer.tsx).
  // Existe para que o HTML pré-renderizado — visitante sem JavaScript e robô que
  // não executa JS — tenha a mesma navegação pública essencial e os links sociais.
  // Fica dentro de #seo-prerendered, portanto nunca aparece antes do cinema.
  const col = (title, links) =>
    `<section><h2>${escHtml(title)}</h2><ul>${links
      .map(([label, href]) => `<li><a href="${escHtml(href)}">${escHtml(label)}</a></li>`)
      .join('')}</ul></section>`;
  return [
    '<footer id="seo-footer" aria-label="Rodapé institucional">',
    '<h2>J&amp;S Empregos</h2>',
    '<p>Assessoria em RH, recrutamento e seleção, mão de obra temporária e efetiva, terceirização e facilities.</p>',
    col('Empresa', [
      ['Sobre Nós', '/sobre'],
      ['Clientes', '/clientes'],
      ['Parceiros', '/parceiros'],
      ['Fornecedores', '/fornecedores'],
      ['Blog', '/blog'],
      ['Política de Privacidade', '/privacidade'],
      ['Termos de Uso', '/termos'],
    ]),
    col('Serviços', [
      ['Todos os Serviços', '/servicos'],
      ['Assessoria em RH', '/servicos/assessoria-rh'],
      ['Recrutamento e Seleção', '/servicos/recrutamento-selecao'],
      ['Mão de Obra Temporária', '/servicos/mao-de-obra-temporaria'],
      ['Mão de Obra Efetiva', '/servicos/mao-de-obra-efetiva'],
      ['Facilities', '/servicos/facilities'],
      ['Jardinagem', '/servicos/jardinagem'],
    ]),
    col('Para Candidatos', [
      ['Vagas', '/vagas/'],
      ['Cadastrar Currículo', '/trabalhe-conosco'],
      ['Processo Seletivo', '/processo-seletivo'],
    ]),
    col('Para Empresas', [
      ['Empresas', '/empresas'],
      ['Divulgar Vaga', '/empresas/divulgar-vaga'],
    ]),
    col('Contato', [
      ['Fale Conosco', '/contato'],
      ['Suporte', '/suporte'],
      ['FAQ', '/faq'],
      ['Entrar', '/login'],
    ]),
    '<section aria-label="Redes sociais"><h2>Siga a J&amp;S Empregos</h2><ul>',
    '<li><a href="https://wa.me/5511968380592" rel="noopener noreferrer" target="_blank">WhatsApp</a></li>',
    '<li><a href="https://www.instagram.com/jstercerizados/" rel="noopener noreferrer" target="_blank">Instagram</a></li>',
    '<li><a href="https://facebook.com/jsempregos" rel="noopener noreferrer" target="_blank">Facebook</a></li>',
    '<li><a href="https://linkedin.com/company/jsempregos" rel="noopener noreferrer" target="_blank">LinkedIn</a></li>',
    '</ul></section>',
    '<p>© J&amp;S Empregos LTDA. Todos os direitos reservados.</p>',
    '</footer>',
  ].join('\n');
}

/**
 * Lê os conceitos de curso do mesmo JSON consumido por `src/content/cursos.ts`.
 * Fonte única: evita que o HTML inicial e o React descrevam grades diferentes.
 */
let cursoConceitosCache = null;
function readCursoConceitos() {
  if (cursoConceitosCache) return cursoConceitosCache;
  try {
    const raw = fs.readFileSync(
      path.join(process.cwd(), 'src/content/cursos-conceitos.json'),
      'utf8',
    );
    const parsed = JSON.parse(raw);
    cursoConceitosCache = Array.isArray(parsed) ? parsed : [];
  } catch {
    cursoConceitosCache = [];
  }
  return cursoConceitosCache;
}

export function renderBody(entry, allServices, allJobs, allBlogPosts, allCourses = []) {
  const h = escHtml; const t = (v) => h(safeText(v));
  let nav = `<nav aria-label="Navegação"><a href="/">Início</a>`;
  if (entry.kind === 'job') nav += ` / <a href="/vagas/">Vagas</a>`;
  if (entry.kind === 'service') nav += ` / <a href="/servicos">Serviços</a>`;
  if (entry.kind === 'blog') nav += ` / <a href="/blog">Blog</a>`;
  if (entry.kind === 'news') nav += ` / <a href="/noticias">Notícias</a>`;
  if (entry.kind === 'course') nav += ` / <a href="/cursos">Cursos</a>`;
  if (entry.path !== '/') nav += ` / <span>${t(entry.name)}</span>`;
  nav += `</nav>`;

  let inner = `${nav}<article>`;
    if ((entry.kind === 'blog' || entry.kind === 'news' || entry.kind === 'course') && (entry.heroImage || entry.image)) {
      const editorialAlt = entry.source?.localArticle?.imageAlt || entry.imageAlt || entry.name;
      inner += `<figure><img src="${h(entry.heroImage || entry.image)}" alt="${t(editorialAlt)}" loading="eager" style="max-width:100%;height:auto" /></figure>`;
    }
  const intro = entry.regional?.description || entry.intro || entry.description;
  inner += `<h1>${t(entry.h1 || entry.name)}</h1><p>${t(intro)}</p>`;

  if (entry.kind === 'job') {
    const j = entry.source || {};
    const loc = [safeText(j.city), safeText(j.state)].filter(Boolean).join(' / ');
    if (safeText(j.company_name)) inner += `<p><strong>Empresa:</strong> ${t(j.company_name)}</p>`;
    if (loc) inner += `<p><strong>Local:</strong> ${h(loc)}</p>`;
    if (safeText(j.description)) inner += `<section><h2>Descrição da vaga</h2><p>${t(j.description)}</p></section>`;
    if (safeText(j.responsibilities)) inner += `<section><h2>Responsabilidades</h2><p>${t(j.responsibilities)}</p></section>`;
    if (safeText(j.requirements)) inner += `<section><h2>Requisitos</h2><p>${t(j.requirements)}</p></section>`;
    if (safeText(j.benefits)) inner += `<section><h2>Benefícios</h2><p>${t(j.benefits)}</p></section>`;
    inner += `<p><a href="/vagas/">Ver todas as vagas</a> · <a href="/candidatos">Área do candidato</a> · <a href="/contato">Contato</a></p>`;
  } else if (entry.kind === 'service') {
    const s = entry.source || {};
    if (entry.image) inner += `<figure><img src="${h(entry.image)}" alt="${t(entry.imageAlt || entry.name)}" loading="lazy" decoding="async" style="max-width:100%;height:auto" /></figure>`;
    if (!entry.regional && safeText(s.short_description)) inner += `<p><strong>${t(s.short_description)}</strong></p>`;
    if (!entry.regional && safeText(s.description)) inner += `<section><h2>Sobre o serviço</h2><p>${t(s.description)}</p></section>`;
    const benefits = Array.isArray(s.benefits) ? s.benefits.filter(x => safeText(x)) : (typeof s.benefits === 'string' && safeText(s.benefits) ? [s.benefits] : []);
    if (benefits.length) inner += `<section><h2>Benefícios</h2><ul>${benefits.map(b => `<li>${t(b)}</li>`).join('')}</ul></section>`;
    if (entry.regional) {
      const regional = entry.regional;
      inner += `<section><h2>Cobertura comercial publicada</h2><p>Esta página corresponde à cobertura publicada de ${t(entry.name)} para ${t(regional.city)}/${t(regional.uf)}.</p>`;
      if (regional.isHeadquarters) inner += `<p><strong>Sede da J&amp;S Empregos</strong> — ${t(regional.city)}/${t(regional.uf)}</p>`;
      inner += `</section>`;

      const related = Array.isArray(regional.relatedServices) ? regional.relatedServices : [];
      inner += `<section><h2>Serviços relacionados na região</h2>`;
      inner += related.length
        ? `<ul>${related.map((relatedService) => `<li>${relatedService.image ? `<img src="${h(relatedService.image)}" alt="Imagem do serviço ${t(relatedService.name)} da J&amp;S Empregos" loading="lazy" decoding="async" style="max-width:100%;height:auto" />` : ''}<a href="${h(relatedService.path)}">${t(relatedService.name)}</a>${relatedService.description ? ` — ${t(relatedService.description)}` : ''}</li>`).join('')}</ul>`
        : `<p>Nenhum outro serviço relacionado está publicado para este município no momento.</p>`;
      inner += `</section>`;

      const regionalJobs = Array.isArray(regional.jobs) ? regional.jobs : [];
      inner += `<section><h2>Oportunidades em ${t(regional.city)}</h2>`;
      inner += regionalJobs.length
        ? `<ul>${regionalJobs.slice(0, 6).map((job) => {
          const approvedImage = job.metadata?.approved_for_publication !== false && !isSourceArtMetadata(job.metadata)
            ? safeText(job.imagem_url)
            : '';
          return `<li>${approvedImage ? `<img src="${h(approvedImage)}" alt="Imagem editorial da oportunidade ${t(job.title)} em ${t(regional.city)}" loading="lazy" decoding="async" style="max-width:100%;height:auto" />` : ''}<a href="${h(canonicalJobPath(job.slug))}">${t(job.title)}</a> — ${t(job.city)} / ${t(job.state)}</li>`;
        }).join('')}</ul>`
        : `<p>Nenhuma vaga publicada em ${t(regional.city)} neste momento.</p>`;
      inner += `<p><a href="/vagas/">Ver todas as vagas</a></p></section>`;

      const faq = Array.isArray(regional.faqItems) ? regional.faqItems : [];
      if (faq.length) {
        inner += `<section><h2>Perguntas sobre ${t(entry.name)}</h2><dl>${faq.map((item) => `<dt>${t(item.question)}</dt><dd>${t(item.answer)}</dd>`).join('')}</dl></section>`;
      }
      inner += `<p><a href="${h(regional.servicePath)}">Conhecer o serviço completo</a> · <a href="/contato">Consultar atendimento</a></p>`;
    }
    inner += `<p><a href="/servicos">Ver todos os serviços</a> · <a href="/empresas">Soluções para empresas</a> · <a href="/contato">Solicitar contato</a></p>`;
  } else if (entry.kind === 'blog' || entry.kind === 'news') {
    const p = entry.source || {};
    const local = p.localArticle || null;
    if (local) {
      // Artigo do catálogo editorial local: conteúdo real (título, resumo e
      // todos os blocos), não apenas o resumo.
      if (safeText(local.category)) inner += `<p><strong>Categoria:</strong> ${t(local.category)}</p>`;
      if (safeText(local.authorName)) inner += `<p><strong>Autor:</strong> ${t(local.authorName)}</p>`;
      if (safeText(local.date)) inner += `<p><strong>Publicado em:</strong> ${h(formatIsoDate(local.date))}</p>`;
      if (safeText(local.updatedDate) && local.updatedDate !== local.date) inner += `<p><strong>Atualizado em:</strong> ${h(formatIsoDate(local.updatedDate))}</p>`;
      if (safeText(local.readTime)) inner += `<p><strong>Tempo de leitura:</strong> ${t(local.readTime)}</p>`;
      if (safeText(local.excerpt)) inner += `<p>${t(local.excerpt)}</p>`;
      const body = renderArticleBlocks(local.blocks, h, t);
      if (body) inner += `<section><h2>Conteúdo</h2>${body}</section>`;
      // Galeria contextual: paridade com a seção "Galeria" de
      // src/pages/BlogPost.tsx. Sem isso, o HTML rastreável (e o leitor sem JS)
      // perdia as fotos complementares do artigo.
      const galeria = getArticleGallery(local);
      if (galeria.length) {
        inner += `<section><h2>Galeria</h2><div>${galeria
          .map(
            (item) =>
              `<figure><img src="${h(item.src)}" alt="${t(item.alt)}" loading="lazy" decoding="async" style="max-width:100%;height:auto" /></figure>`,
          )
          .join('')}</div></section>`;
      }
    inner += `<p><a href="/blog">Voltar ao blog</a> · <a href="/vagas/">Vagas</a> · <a href="/contato">Contato</a></p>`;
    } else {
      if (safeText(p.category)) inner += `<p><strong>Categoria:</strong> ${t(p.category)}</p>`;
      if (safeText(p.published_at || p.created_at)) inner += `<p><strong>Publicado em:</strong> ${t((p.published_at || p.created_at || '').toString().slice(0,10))}</p>`;
      if (safeText(p.content) && !isCmsBlogArticleEnvelope(p.content)) inner += `<section><h2>Conteúdo</h2><p>${t(p.content)}</p></section>`;
      if (safeText(p.excerpt) && safeText(p.excerpt) !== safeText(p.content)) inner += `<section><h2>Resumo</h2><p>${t(p.excerpt)}</p></section>`;
      inner += `<p><a href="${entry.kind === 'news' ? '/noticias' : '/blog'}">Voltar ao ${entry.kind === 'news' ? 'Jornal' : 'blog'}</a> · <a href="/contato">Contato</a></p>`;
    }
  } else if (entry.kind === 'course') {
    const c = entry.source || {};
    if (safeText(c.summary)) inner += `<section><h2>Sobre o curso</h2><p>${t(c.summary)}</p></section>`;
    inner += `<p><a href="/cursos">Todos os cursos</a> · <a href="/contato">Falar com a J&amp;S</a> · <a href="/vagas/">Vagas abertas</a></p>`;
  } else if (entry.path === '/vagas') {
    inner += `<section><h2>Oportunidades publicadas</h2><ul>${allJobs.slice(0, 80).map(j => `<li><a href="${h(canonicalJobPath(j.slug))}">${t(j.title)}</a></li>`).join('')}</ul></section>`;
  } else if (entry.path === '/servicos') {
    inner += `<section><h2>Serviços disponíveis</h2><ul>${allServices.slice(0, 80).map(s => `<li><a href="/servicos/${h(s.slug)}">${t(s.name)}</a></li>`).join('')}</ul></section>`;
  } else if (entry.path === '/blog') {
    const articles = allBlogPosts.filter((p) => String(p.content_kind || 'ARTICLE').toUpperCase() !== 'NEWS');
    if (articles.length) {
      inner += `<section><h2>Artigos publicados</h2><ul>${articles.slice(0, 80).map(p => `<li><a href="/blog/${h(p.slug)}">${t(p.title)}</a>${p.excerpt ? ` — ${t(p.excerpt)}` : ''}</li>`).join('')}</ul></section>`;
    } else {
      inner += `<section><h2>Artigos publicados</h2><p>Novos conteúdos serão publicados em breve.</p></section>`;
    }
  } else if (entry.path === '/noticias') {
    // Jornal: sem matéria publicada e aprovada, o HTML inicial declara o estado
    // vazio e descreve as editorias cobertas. Manchete fictícia nunca é gerada.
    const news = allBlogPosts.filter((p) => String(p.content_kind || '').toUpperCase() === 'NEWS');
    inner += news.length
      ? `<section><h2>Notícias publicadas</h2><ul>${news.slice(0, 80).map(p => `<li><a href="/noticias/${h(p.slug)}">${t(p.title)}</a>${p.excerpt ? ` — ${t(p.excerpt)}` : ''}</li>`).join('')}</ul></section>`
      : `<section><h2>Últimas notícias</h2><p>Nenhuma notícia publicada no momento. O Jornal está em estruturação editorial: as matérias entram aqui depois de apuradas e aprovadas, com fonte e data identificadas.</p></section>`;
    inner += `<section><h2>Editorias</h2><ul>${['Notícias de Emprego', 'Empresas & Negócios', 'Recursos Humanos', 'Facilities', 'Tendências', 'Cursos & Carreira'].map(e => `<li>${t(e)}</li>`).join('')}</ul></section>`;
    inner += `<p><a href="/vagas/">Vagas publicadas</a> · <a href="/servicos">Serviços para empresas</a> · <a href="/cursos">Cursos</a> · <a href="/blog">Guias e artigos</a></p>`;
  } else if (entry.path === '/empresas/conteudos') {
    // Conteúdos para Empresas: os cartões e os três recortes de leitura existem
    // no HTML inicial, com destino real (artigo publicado, filtro do Blog ou
    // serviço cadastrado). Nenhum número de clientes, cidade ou certificação é
    // afirmado — a política do pacote institucional proíbe.
    const features = [
      ['Recrutamento e seleção', 'Como estruturar requisitos, etapas e comunicação de processos seletivos.', '/blog/recrutamento-e-selecao-como-funciona'],
      ['Mão de obra temporária e efetiva', 'Entenda diferenças de objetivos, planejamento e responsabilidades.', '/blog/mao-de-obra-temporaria-ou-efetiva'],
      ['Contratação com mais agilidade', 'Orientações para definir escopo, critérios e prazos de contratação.', '/blog/como-reduzir-tempo-de-contratacao'],
      ['Facilities e serviços de apoio', 'Rotinas de portaria, limpeza, jardinagem e controle de acesso descritas em serviços reais.', '/servicos/facilities'],
      ['RH e gestão de pessoas', 'Artigos publicados sobre rotinas de RH, integração e desenvolvimento de equipes.', '/blog?categoria=RH'],
      ['Tendências do mercado', 'Análises editoriais sobre competências e mudanças no mercado de trabalho.', '/blog?categoria=Tend%C3%AAncias'],
    ];
    inner += `<section><h2>Recortes de conteúdo</h2><ul>${features
      .map(([title, desc, href]) => `<li><a href="${h(href)}">${t(title)}</a> — ${t(desc)}</li>`)
      .join('')}</ul></section>`;
    inner += `<section><h2>Para quem é este conteúdo</h2><ul>
      <li>Para o RH: seleção, integração e desenvolvimento de profissionais.</li>
      <li>Para gestores de operações: organização de postos, rotinas de facilities e acompanhamento de serviços.</li>
      <li>Para empresas com demandas de contratação: função, localidade, turnos, quantidade de postos e requisitos.</li>
    </ul></section>`;
    inner += `<p><a href="/empresas/divulgar-vaga">Solicitar profissionais</a> · <a href="/servicos">Serviços</a> · <a href="/blog?categoria=RH">Artigos de RH</a> · <a href="/sobre">Sobre a J&amp;S</a> · <a href="/contato">Contato</a></p>`;
  } else if (entry.path === '/cursos') {
    const publishedCourses = Array.isArray(allCourses)
      ? allCourses.filter((course) => validSlug(course?.slug) && safeText(course?.title))
      : [];
    inner += publishedCourses.length
      ? `<section><h2>Formações publicadas</h2><ul>${publishedCourses.slice(0, 80).map((course) => `<li><a href="${h(normalizeHtmlPath(`/cursos/${course.slug}`))}">${t(course.title)}</a>${course.summary ? ` — ${t(course.summary)}` : ''}</li>`).join('')}</ul></section>`
      : `<section><h2>Formações publicadas</h2><p>Nenhuma formação publicada no momento. A grade de cursos está em estruturação; quando houver turmas publicadas, elas aparecem aqui com informações reais de conteúdo, modalidade e inscrição.</p></section>`;
    const publishedSlugs = new Set(publishedCourses.map((course) => course.slug));
    const conceitos = readCursoConceitos().filter((course) => !publishedSlugs.has(course.slug));
    if (conceitos.length) {
      inner += `<section><h2>Em preparação</h2><p>Temas em desenvolvimento editorial. As páginas existem para apresentar o conteúdo previsto e não representam turma aberta, matrícula ou certificação.</p><ul>${conceitos.map(c => `<li><a href="/cursos/${h(c.slug)}">${t(c.title)}</a> — ${t(c.summary)}</li>`).join('')}</ul></section>`;
    }
    inner += `<p><a href="/vagas/">Vagas abertas</a> · <a href="/contato">Falar com a J&amp;S</a></p>`;
  } else if (entry.path === '/sobre') {
    const placeMapsUrl = 'https://www.google.com/maps?cid=1433346103258921310';
    inner += `<section><h2>Quem Somos</h2><p>A J&amp;S Empregos LTDA conecta empresas e profissionais, oferecendo recrutamento, seleção, mão de obra temporária e efetiva e serviços de facilities, com atendimento próximo, responsabilidade, transparência e acompanhamento.</p></section>`;
    inner += `<section><h2>Palavra do CEO</h2><figure><img src="/images/sobre/ceo.png" alt="José — CEO" loading="lazy" decoding="async" /></figure><p><strong>José</strong> — CEO — J&amp;S Empregos LTDA</p><blockquote><p>Com a implementação de uma metodologia de trabalho, inovação tecnológica, software em gestão, treinamento e desenvolvimento dos colaboradores, recrutamento e seleção assertivos, a J&amp;S Empregos LTDA é capaz de proporcionar um serviço de Facilities que oferece boas práticas aos nossos clientes.</p></blockquote></section>`;
    inner += `<section><h2>Como Trabalhamos</h2><ol><li>Entendimento das necessidades</li><li>Divulgação das oportunidades</li><li>Triagem de currículos</li><li>Entrevistas e avaliações</li><li>Apresentação dos profissionais</li><li>Acompanhamento do processo</li></ol><p><a href="/servicos">Serviços para empresas</a> · <a href="/vagas/">Vagas abertas</a> · <a href="/contato">Contato</a></p></section>`;
    inner += `<section><h2>Cobertura Regional</h2><p>Sede em Poá/SP. Atendemos empresas e candidatos na região conforme as áreas de atendimento aprovadas e publicadas pela J&amp;S Empregos LTDA. Consulte a disponibilidade do serviço desejado para o seu município.</p><p><a href="/contato">Consultar disponibilidade</a> · <a href="/servicos">Ver serviços</a></p></section>`;
    inner += `<section aria-labelledby="google-reputation-title" class="py-12">
      <div class="mx-auto max-w-4xl px-4">
        <div class="card-base rounded-3xl p-8 text-center">
          <h2 id="google-reputation-title" class="text-foreground mb-3 text-2xl font-bold">Sua opinião é importante para nós</h2>
          <p class="text-foreground mb-4"><strong>J&amp;S Empregos LTDA</strong></p>
          <p class="text-muted-foreground mb-4">Sua experiência nos ajuda a melhorar nossos serviços de recrutamento, seleção e terceirização.</p>
          <p class="text-muted-foreground mb-6">Se você já foi atendido pela J&amp;S, compartilhe sua experiência em nosso perfil oficial no Google.</p>
          <div class="flex flex-wrap justify-center gap-4">
            <a href="${placeMapsUrl}" target="_blank" rel="noopener noreferrer" class="bg-primary text-primary-foreground inline-flex items-center gap-2 rounded-xl px-6 py-3 font-medium">Avalie-nos no Google</a>
            <a href="${placeMapsUrl}" target="_blank" rel="noopener noreferrer" class="border-border text-foreground inline-flex items-center gap-2 rounded-xl border px-6 py-3 font-medium">Ver avaliações no Google</a>
            <a href="${placeMapsUrl}" target="_blank" rel="noopener noreferrer" class="border-border text-foreground inline-flex items-center gap-2 rounded-xl border px-6 py-3 font-medium">Ver no Google Maps</a>
          </div>
          <p class="text-muted-foreground mt-4 text-xs">Os botões abrem a ficha pública da empresa no Google Maps. Nela, selecione “Avaliar” para escrever ou “Avaliações” para ler. Nenhuma nota é exibida sem fonte oficial.</p>
        </div>
      </div>
    </section>`;
  } else if (entry.path === '/') {
    inner += `<section><h2>Vagas em destaque</h2><ul>${allJobs.slice(0, 10).map(j => `<li><a href="${h(canonicalJobPath(j.slug))}">${t(j.title)}</a></li>`).join('')}</ul><p><a href="/vagas/">Ver todas as vagas</a></p></section>`;
    inner += `<section><h2>Serviços</h2><ul>${allServices.slice(0, 10).map(s => `<li><a href="/servicos/${h(s.slug)}">${t(s.name)}</a></li>`).join('')}</ul><p><a href="/servicos">Ver todos os serviços</a></p></section>`;
  } else {
    inner += `<p><a href="/vagas/">Vagas</a> · <a href="/servicos">Serviços</a> · <a href="/blog">Blog</a> · <a href="/contato">Contato</a></p>`;
  }

  inner += `</article>${renderFooter()}`;
  return `<main id="seo-prerendered" data-prerendered="true" lang="pt-BR" style="max-width:1100px;margin:0 auto;padding:2rem 1rem;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.6">${inner}</main>`;
}

export function injectHtml(template, entry, allServices, allJobs, allBlogPosts, knownHtmlPaths = [], allCourses = []) {
  const url = absUrl(entry.path); const title = escHtml(entry.title); const desc = escHtml(entry.description);
  const image = toPublicImageUrl(entry.image);
  const ogType = (entry.kind === 'job' || entry.kind === 'blog' || entry.kind === 'news') ? 'article' : 'website';
  const head = [
    `<title data-seo="1">${title}</title>`, `<meta data-seo="1" name="description" content="${desc}">`,
    `<meta data-seo="1" name="robots" content="index, follow">`, `<link data-seo="1" rel="canonical" href="${escHtml(url)}">`,
    `<meta data-seo="1" property="og:title" content="${title}">`, `<meta data-seo="1" property="og:description" content="${desc}">`,
    `<meta data-seo="1" property="og:url" content="${escHtml(url)}">`, `<meta data-seo="1" property="og:type" content="${ogType}">`,
    `<meta data-seo="1" property="og:site_name" content="J&S Empregos">`, `<meta data-seo="1" property="og:locale" content="pt_BR">`,
    `<meta data-seo="1" property="og:image" content="${escHtml(image)}">`,
    `<meta data-seo="1" property="og:image:alt" content="${escHtml(entry.imageAlt || entry.name)}">`,
    `<meta data-seo="1" name="twitter:card" content="summary_large_image">`,
    `<meta data-seo="1" name="twitter:title" content="${title}">`, `<meta data-seo="1" name="twitter:description" content="${desc}">`,
    `<meta data-seo="1" name="twitter:image" content="${escHtml(image)}">`,
    `<script data-seo="1" type="application/ld+json">${jsonLd(pageSchema(entry))}</script>`,
  ].join('\n    ');

  // Bootstrap síncrono anti-FOUC (executa em <head> antes do primeiro paint):
  // 1. Adiciona html.js-init imediatamente, escondendo #seo-prerendered com CSS
  //    critico (primeira pintura = fundo preto compativel com o cinema).
  // 2. Agenda um temporizador de resiliencia: se React nao sinalizar montagem
  //    ate 12s (bundle nao carregou, excecao antes da montagem, falha de rede),
  //    remove html.js-init para restaurar o conteudo SEO visivel. Nunca deixa
  //    tela preta permanente. Sem JS, o script nao executa e html permanece sem
  //    a classe, extraindo o conteudo SEO (fallback legivel).
  const bootstrapScript = [
    '<script data-prerender-bootstrap="1">',
    '(function(){',
    '  var html = document.documentElement;',
    '  var root = document.getElementById("root");',
    '  html.classList.add("js-init");',
    '  window.__jsBootstrapAt = Date.now();',
    '  window.__reactMounted = false;',
    '  function restore(){',
    '    if (window.__reactMounted) return;',
    '    html.classList.remove("js-init");',
    '    var r = document.getElementById("root") || root;',
    '    if (r) { r.classList.remove("no-js"); r.setAttribute("aria-live", "polite"); }',
    '  }',
    '  var timer = setTimeout(restore, 12000);',
    '  window.__seoReleaseFallback = function(){',
    '    if (timer) { clearTimeout(timer); timer = null; }',
    '  };',
    '  window.__seoRestoreFallback = function(){',
    '    if (timer) { clearTimeout(timer); timer = null; }',
    '    restore();',
    '  };',
    '})();',
    '</script>',
  ].join('\n');

  // CSS critico anti-FOUC: enquanto o JS nao inicializa, o conteudo prerenderado
  // permanece oculto para que a primeira pintura seja o cinema oficial (fundo preto).
  // main.tsx sinaliza window.__reactMounted = true assim que createRoot inicializa.
  // Sem JS, html nao recebe js-init e o conteudo SEO fica visivel (fallback legivel
  // para motores de busca e visitantes sem JavaScript).
  const criticalCss = [
    '<style data-prerender-critical="1">',
    'html.js-init #seo-prerendered {',
    '  display: none !important;',
    '  visibility: hidden !important;',
    '}',
    'html.js-init, html.js-init body {',
    '  background: #000 !important;',
    '}',
    '</style>',
  ].join('\n');

  let html = template;
  // Limpeza idempotente do template: dist/index.html também é o destino da rota
  // "/" e, portanto, pode já conter tags/head de uma rodada anterior. Sem esta
  // normalização global, rodadas repetidas acumulam <title>/metas duplicados
  // (o Google passa a ver dois titles, e o primeiro pode ser o da Home).
  html = html.replace(/<title\b[^>]*>[\s\S]*?<\/title>/gi, '');
  html = html.replace(/<meta\b[^>]*\bname=["']description["'][^>]*>/gi, '');
  html = html.replace(/<meta\b[^>]*\bname=["']robots["'][^>]*>/gi, '');
  html = html.replace(/<link\b[^>]*\brel=["']canonical["'][^>]*>/gi, '');
  html = html.replace(/<meta\b[^>]*\bproperty=["']og:[^"']+["'][^>]*>/gi, '');
  html = html.replace(/<meta\b[^>]*\bname=["']twitter:[^"']+["'][^>]*>/gi, '');
  html = html.replace(/<script\b[^>]*\btype=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi, '');
  html = html.replace(/<style\b[^>]*data-prerender-critical=["']1["'][^>]*>[\s\S]*?<\/style>/gi, '');
  html = html.replace(/<script\b[^>]*data-prerender-bootstrap=["']1["'][^>]*>[\s\S]*?<\/script>/gi, '');
  // O template base possui um fallback institucional genérico dentro de
  // <noscript>. Em uma rota pré-renderizada ele duplicaria o H1 e o conteúdo
  // específico da página. O noscript do GTM não contém H1 e permanece intacto.
  html = html.replace(/<noscript>\s*<h1>[\s\S]*?<\/noscript>/gi, '');
  html = html.replace('</head>', `    ${head}\n    ${bootstrapScript}\n    ${criticalCss}\n  </head>`);
  const body = renderBody(entry, allServices, allJobs, allBlogPosts, allCourses);
  // Normaliza o template: substitui qualquer conteudo anterior em #root (vazio ou
  // prerenderizado em rodadas anteriores) pelo corpo fresco com a classe .no-js.
  // O conteudo SEO permanece em #root como fallback para recuperacao de falha JS.
  html = html.replace(/<div id="root"[^>]*>[\s\S]*?<\/div>/, `<div id="root" class="no-js">${body}</div>`);
  if (!html.includes('<div id="root" class="no-js">') || !html.includes('</main></div>')) {
    throw new Error(`Injeção falhou para ${entry.path}`);
  }
  return canonicalizePublishedInternalLinks(html, knownHtmlPaths);
}

async function writeRouteHtml(entry, html) {
  if (entry.path === '/') { await fsp.writeFile(path.join(DIST, 'index.html'), html, 'utf8'); return; }
  const dir = path.join(DIST, entry.path.replace(/^\//, ''));
  await fsp.mkdir(dir, { recursive: true });
  await fsp.writeFile(path.join(dir, 'index.html'), html, 'utf8');
}

async function main() {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) throw new Error('dist/index.html não encontrado. Execute o build (vite) antes do prerender.');
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error('Credenciais Supabase ausentes (VITE_SUPABASE_URL/PUBLISHABLE_KEY).');
  const template = await fsp.readFile(path.join(DIST, 'index.html'), 'utf8');
  const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
  const tenantId = await resolveTenantId(supabase);

  const jobsRaw = await fetchAll(supabase, 'jobs', 'id,slug,title,description,responsibilities,requirements,benefits,salary_min,salary_max,salary_type,city,state,contract_type,work_mode,seniority,work_hours,published_at,updated_at,created_at,expires_at,status,company_id,metadata,companies(name,trading_name,logo_url)', q => q.eq('status', 'published').eq('tenant_id', tenantId).not('slug', 'is', null).order('published_at', { ascending: false }));
  // Achatar o vínculo real de empregador (jobs.company_id -> companies) e a
  // mídia pública da vaga (metadata.imagem_url) usada no HTML e no JSON-LD.
  // Arte promocional com texto (cartaz do anunciante) é descartada: og:image e
  // JSON-LD nunca devem apontar para uma peça com título/salário impressos.
  const jobs = jobsRaw.map((j) => {
    const company = j.companies || null;
    const companyName = safeText(company?.name || company?.trading_name || j.company_name);
    const imagemUrl = isSourceArtMetadata(j.metadata) ? '' : safeText(j.metadata?.imagem_url);
    return {
      ...j,
      ...(companyName ? { company_name: companyName } : {}),
      ...(company?.logo_url ? { company_logo_url: company.logo_url } : {}),
      ...(imagemUrl ? { imagem_url: imagemUrl } : {}),
    };
  });

  // `public_services_v1` não expõe updated_at (coluna inexistente na view);
  // o lastmod vem de published_at, que é o campo real de publicação.
  // `public_services_v1` não expõe updated_at; usar published_at para lastmod.
  const services = await fetchAll(supabase, 'public_services_v1', 'id,slug,name,short_description,description,seo_title,seo_description,hero_image_url,card_image_url,published_at,status,benefits', q => q.order('slug', { ascending: true }));
  let blogPosts = [];
  let blogSourceAvailable = false;
  try {
    // Colunas reais de blog_posts: não existem author_name, category nem tags.
    blogPosts = await fetchAll(supabase, 'blog_posts', 'slug,title,excerpt,content,cover_image_url,seo_title,seo_description,published_at,updated_at,created_at,status,tenant_id,content_kind', q => q.eq('status', 'PUBLISHED').eq('tenant_id', tenantId).not('slug', 'is', null).order('published_at', { ascending: false }));
    blogSourceAvailable = blogPosts.length > 0 || await hasActiveBlogCategories(supabase, tenantId);
  } catch (e) {
    if (/content_kind/i.test(e?.message || '')) {
      try {
        blogPosts = await fetchAll(supabase, 'blog_posts', 'slug,title,excerpt,content,cover_image_url,seo_title,seo_description,published_at,updated_at,created_at,status,tenant_id', q => q.eq('status', 'PUBLISHED').eq('tenant_id', tenantId).not('slug', 'is', null).order('published_at', { ascending: false }));
        blogPosts = blogPosts.map((post) => ({ ...post, content_kind: 'ARTICLE' }));
        blogSourceAvailable = blogPosts.length > 0 || await hasActiveBlogCategories(supabase, tenantId);
      } catch (fallbackError) {
        console.warn('[prerender] blog_posts indisponível, seguindo sem blog dinâmico:', fallbackError.message);
      }
    } else {
      console.warn('[prerender] blog_posts indisponível, seguindo sem blog dinâmico:', e.message);
    }
  }
  let publishedCourses = [];
  try {
    // Mesma allow-list/filtro do cliente e do gerador de sitemap. Sem o
    // contrato público aprovado, a consulta falha e zero cursos entram —
    // conceitos editoriais (noindex) nunca viram entrada indexável.
    const { data, error } = await supabase.rpc('list_public_courses');
    if (error) throw error;
    publishedCourses = (data || []).sort((a, b) => String(a.title || '').localeCompare(String(b.title || ''))).slice(0, 200);
  } catch (e) {
    console.warn('[prerender] courses indisponível, seguindo sem cursos publicados:', e.message);
  }

  const eligibleJobs = jobs
    .filter(j => validSlug(j.slug) && !isPublishedJobExpired(j));
  const eligibleServices = services.filter(s => validSlug(s.slug) && String(s.status || 'published') === 'published');
  // O CMS é a fonte de verdade quando a leitura publicada está disponível;
  // o catálogo versionado é fallback local apenas quando a fonte remota falha.
  const localBlogPosts = blogSourceAvailable ? [] : loadLocalBlogPosts();
  const selectedBlogPosts = selectPrerenderBlogPosts(localBlogPosts, blogPosts || [], blogSourceAvailable)
    .filter((post) => validSlug(post.slug));
  const eligibleBlog = selectedBlogPosts;

  // Cobertura regional aprovada (mesma fonte do gerador). Única exceção
  // tolerada: tabela ainda não aplicada no ambiente (PGRST205) => zero
  // regional + warning alto, idêntico ao gerador (build não quebra antes da
  // migration, mas nada regional é publicado). Qualquer outro erro lança.
  let areaRows = [];
  try {
    areaRows = await fetchAll(supabase, 'public_regional_coverage_v1', 'area_id,municipality_id,service_id,city,uf,is_headquarters,published_at,headline,description,seo_title,seo_description', q => q);
  } catch (e) {
    const msg = String(e?.message || e);
    const tableMissing = msg.includes('public_regional_coverage_v1') && (msg.includes('PGRST205') || msg.includes('find the table') || msg.includes('does not exist') || msg.includes('42P01'));
    if (!tableMissing) throw e;
    console.warn(`[prerender] AVISO: service_areas ausente neste ambiente (${msg.slice(0, 120)}); zero páginas regionais geradas.`);
  }
  const regionalAreas = (() => {
    const seen = new Set(); const out = [];
    for (const row of areaRows) {
      const area = parseServiceArea({ ...row, status: 'published' });
      if (!area) continue;
      const key = `${area.serviceId}|${area.slug}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(area);
    }
    return out.sort((a, b) => `${a.serviceId}|${a.slug}`.localeCompare(`${b.serviceId}|${b.slug}`));
  })();

  const staticEntries = buildStaticEntries();
  const jobEntries = eligibleJobs.map(buildJobEntry);
  const serviceEntries = eligibleServices.map(buildServiceEntry);
  const eligibleById = new Map(eligibleServices.map((svc) => [svc.id, svc]));
  const regionalContextFor = (area) => buildRegionalServiceContext(area, regionalAreas, eligibleServices, eligibleJobs);

  // Eligibility is shared with the sitemap generator and combines the
  // published area description with verified local relationships/jobs.
  const regionalEntries = regionalAreas.flatMap((area) => {
    const svc = eligibleById.get(area.serviceId);
    if (!svc) return [];
    const regionalContext = regionalContextFor(area);
    return isRegionalEditorialIndexable(area, svc, regionalContext)
      ? [buildRegionalServiceEntry(svc, area, regionalContext)]
      : [];
  });
  const blogEntries = blogSourceAvailable
    ? selectedBlogPosts.map(buildBlogEntry)
    : selectedBlogPosts.map(buildLocalBlogEntry);
  const courseEntries = (publishedCourses || [])
    .filter((c) => validSlug(c.slug) && safeText(c.title))
    .map(buildCourseEntry);
  const allEntries = [...staticEntries, ...jobEntries, ...serviceEntries, ...regionalEntries, ...blogEntries, ...courseEntries];

  const seen = new Set();
  for (const e of allEntries) { if (seen.has(e.path)) throw new Error(`Duplicata: ${e.path}`); seen.add(e.path); }

  for (const entry of allEntries) {
    const html = injectHtml(
      template,
      entry,
      eligibleServices,
      eligibleJobs,
      eligibleBlog,
      allEntries.map((candidate) => candidate.path),
      publishedCourses,
    );
    await writeRouteHtml(entry, html);
  }

  // Sitemaps/robots: o ÚNICO escritor é `scripts/generate-seo-files.mjs`, rodado
  // ANTES do prerender no orquestrador. Aqui os artefatos já gerados são apenas
  // copiados para `dist/`, garantindo paridade público/dist sem duas fontes
  // divergentes (era isso que fazia o prerender sobrescrever sitemaps e robots
  // com regras antigas, anulando as correções do gerador).
  const SEO_ARTEFATOS = [
    'sitemap-pages.xml',
    'sitemap-paginas.xml',
    'sitemap-vagas.xml',
    'sitemap-servicos.xml',
    'sitemap-blog.xml',
    'sitemap-cursos.xml',
    'sitemap-regional.xml',
    'seo-inventory.csv',
    'sitemap-index.xml',
    'sitemap.xml',
    'robots.txt',
  ];
  const seoPublicados = new Set();
  for (const nome of SEO_ARTEFATOS) {
    const origem = path.join(PUBLIC_DIR, nome);
    if (!fs.existsSync(origem)) continue;
    await fsp.writeFile(path.join(DIST, nome), fs.readFileSync(origem), 'utf8');
    seoPublicados.add(nome);
  }
  // Fail-closed: sem artefatos gerados não há como afirmar A = B = C.
  if (!seoPublicados.has('sitemap.xml') || !seoPublicados.has('robots.txt')) {
    throw new Error(
      'Artefatos de SEO ausentes em public/ — execute scripts/generate-seo-files.mjs antes do prerender.',
    );
  }
  // Remove sitemap-blog.xml antigo quando a fonte gerada não o produziu.
  if (!seoPublicados.has('sitemap-blog.xml')) {
    const p = path.join(DIST, 'sitemap-blog.xml');
    try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch { /* ignore */ }
  }
  if (!seoPublicados.has('sitemap-cursos.xml')) {
    const p = path.join(DIST, 'sitemap-cursos.xml');
    try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch { /* ignore */ }
  }
  if (!seoPublicados.has('sitemap-regional.xml')) {
    for (const nome of fs.readdirSync(DIST).filter((file) => /^sitemap-regional(?:-\d+)?\.xml$/.test(file))) {
      try { fs.unlinkSync(path.join(DIST, nome)); } catch { /* ignore */ }
    }
  }

  // Cruzamento A (elegíveis), B (sitemaps realmente publicados), C (prerenderizados)
  const setA = new Set(allEntries.map(e => absUrl(e.path)));
  // B vem dos arquivos publicados — não de uma lista recalculada aqui. É o que
  // garante que o cruzamento compare o sitemap real com os elegíveis e o HTML.
  const urlsB = new Set();
  for (const nome of ['sitemap-pages.xml', 'sitemap-vagas.xml', 'sitemap-servicos.xml', 'sitemap-blog.xml', 'sitemap-cursos.xml', 'sitemap-regional.xml', 'sitemap-paginas.xml']) {
    const p = path.join(PUBLIC_DIR, nome);
    if (!fs.existsSync(p)) continue;
    for (const m of fs.readFileSync(p, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) urlsB.add(m[1]);
  }
  const seoIssues = [];
  const setC = new Set();
  const brokenHtml = [];
  for (const e of allEntries) {
    const file = e.path === '/'
      ? path.join(DIST, 'index.html')
      : path.join(DIST, e.path.replace(/^\//, ''), 'index.html');
    const onDisk = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    if (!onDisk) { brokenHtml.push(`${e.path} (HTML ausente)`); continue; }
    if (!onDisk.includes('data-prerendered="true"')) { brokenHtml.push(`${e.path} (sem marcador prerender)`); continue; }
    if (!onDisk.includes(`rel="canonical" href="${absUrl(e.path)}"`)) { brokenHtml.push(`${e.path} (canonical divergente)`); continue; }
    setC.add(absUrl(e.path));
  }
  if (brokenHtml.length) seoIssues.push(...brokenHtml);
  const missingInB = [...setA].filter(u => !urlsB.has(u));
  const orphanInB = [...urlsB].filter(u => !setA.has(u));
  const missingInC = [...setA].filter(u => !setC.has(u));
  const requiredPaths = ['/servicos/processo-de-rh', '/servicos/mao-de-obra-temporaria', '/vagas/consultor-de-vendas-hibrido'];

  const report = {
    generatedAt: new Date().toISOString(),
    counts: { static: staticEntries.length, jobs: jobEntries.length, services: serviceEntries.length, regional: regionalEntries.length, regionalEditorialBlocked: regionalAreas.filter((area) => { const service = eligibleById.get(area.serviceId); return service && !isRegionalEditorialIndexable(area, service, regionalContextFor(area)); }).length, blog: blogEntries.length, total: allEntries.length },
    required: Object.fromEntries(requiredPaths.map(p => [p, setA.has(absUrl(p))])),
    crossCheck: { eligibleA: setA.size, sitemapB: urlsB.size, prerenderedC: setC.size, missingInSitemap: missingInB, orphanInSitemap: orphanInB, missingInPrerender: missingInC },
    seoIssues,
  };
  await fsp.mkdir(path.join(ROOT, 'scripts'), { recursive: true });
  await fsp.writeFile(path.join(ROOT, 'scripts', '.prerender-report.json'), JSON.stringify(report, null, 2), 'utf8');
  console.log(JSON.stringify(report, null, 2));
  if (!(report.counts.total > 0 && missingInC.length === 0 && Object.values(report.required).every(Boolean))) throw new Error('Prerender incompleto ou URLs obrigatórias ausentes');
  if (missingInB.length || orphanInB.length) throw new Error(`Divergência sitemap vs elegíveis: faltantes=${missingInB.length} órfãos=${orphanInB.length}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch(e => { console.error('PRERENDER FALHOU:', e.message); process.exit(1); });
}

export { jsonLd };


