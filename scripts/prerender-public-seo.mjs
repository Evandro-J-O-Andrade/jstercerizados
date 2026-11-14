import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST = path.join(ROOT, 'dist');
const PUBLIC_DIR = path.join(ROOT, 'public');

function loadSeoRegistry() {
  const p = path.join(ROOT, 'src', 'seo', 'public-seo-registry.json');
  if (!fs.existsSync(p)) throw new Error(`Registry SEO ausente: ${p}`);
  const raw = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  return JSON.parse(raw);
}

/**
 * Catálogo editorial local (src/content/blog-posts.json) — mesma fonte usada por
 * Blog.tsx/BlogPost.tsx. O pipeline de SEO precisa dela para que sitemap, /blog e
 * o HTML individual de cada artigo não divirjam do que o site publica.
 */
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
function absUrl(p) { return SITE_URL + (p === '/' ? '/' : p); }
function isAbsUrl(v) { return /^https?:\/\//i.test(String(v || '')); }
function toPublicImageUrl(v) {
  if (!v) return absUrl('/images/brand/og-image.svg');
  if (isAbsUrl(v)) return String(v);
  return absUrl(String(v).startsWith('/') ? v : `/${v}`);
}
function validSlug(s) { return typeof s === 'string' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.trim()); }
function jsonLd(obj) { return JSON.stringify(obj).replace(/</g, '\\u003c'); }
function toDate(v) { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10); }
function escXml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;'); }
function normalizeLoc(loc) {
  try {
    const u = new URL(loc);
    if (u.protocol !== 'https:') throw new Error('URL nao-HTTPS');
    u.hash = '';
    let pth = u.pathname || '/';
    if (pth !== '/' && pth.endsWith('/')) pth = pth.slice(0, -1);
    u.pathname = pth;
    return u.toString();
  } catch { throw new Error(`URL invalida/nao canonica no sitemap: ${loc}`); }
}
function urlEntry(loc, lastmod) {
  const canonical = normalizeLoc(loc);
  const lines = ['  <url>', `    <loc>${escXml(canonical)}</loc>`];
  if (lastmod) lines.push(`    <lastmod>${lastmod}</lastmod>`);
  lines.push('  </url>');
  return lines.join('\n');
}
function wrapUrlset(entries, comment) { const body = entries.length ? `\n${entries.join('\n\n')}\n` : '\n'; return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${comment ? `  <!-- ${comment} -->\n` : ''}${body}</urlset>\n`; }
function wrapIndex(items) { const body = items.map(i => `  <sitemap>\n    <loc>${escXml(normalizeLoc(i.loc))}</loc>${i.lastmod ? `\n    <lastmod>${i.lastmod}</lastmod>` : ''}\n  </sitemap>`).join('\n'); return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`; }
function dedupeLocEntries(entries, issues, label) {
  const seen = new Set(); const out = [];
  for (const e of entries) { if (seen.has(e.loc)) { issues.push(`Duplicata removida (${label}): ${e.loc}`); continue; } seen.add(e.loc); out.push(e); }
  return out;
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

function buildStaticEntries() {
  return STATIC_PATHS.map(p => { const m = STATIC_META[p]; return { kind: 'static', path: p, name: m.h1, title: m.title, description: trimDesc(m.description), h1: m.h1, intro: m.intro, image: '/images/brand/og-image.svg', source: null }; });
}
function buildJobEntry(job) {
  const name = safeText(job.title); const city = safeText(job.city); const loc = city ? `${city}${job.state ? '/' + safeText(job.state) : ''}` : '';
  const title = `${name}${city ? ` em ${city}` : ''} — Vaga de Emprego | ${BRAND}`;
  const desc = trimDesc(job.description || `Vaga de ${name}${loc ? ` em ${loc}` : ''}. Confira requisitos e candidate-se pela J&S Empregos.`);
  const image = toPublicImageUrl(job.company_logo_url || '/images/brand/og-image.svg');
  return { kind: 'job', path: `/vagas/${job.slug}`, name, title, description: desc, h1: name, intro: desc, image, source: job, lastmod: toDate(job.updated_at || job.published_at || job.created_at) };
}
function buildServiceEntry(svc) {
  const name = safeText(svc.name);
  const title = `${safeText(svc.seo_title) || name} | ${BRAND}`;
  const desc = trimDesc(svc.seo_description || svc.short_description || svc.description || `Conheça o serviço ${name} da J&S Empregos.`);
  const image = toPublicImageUrl(svc.hero_image_url || svc.card_image_url || '/images/brand/og-image.svg');
  return { kind: 'service', path: `/servicos/${svc.slug}`, name, title, description: desc, h1: name, intro: trimDesc(svc.short_description || svc.description || desc, 220), image, source: svc, lastmod: toDate(svc.published_at) };
}
function buildBlogEntry(post) {
  const name = safeText(post.title);
  const title = `${safeText(post.seo_title) || name} | ${BRAND}`;
  const desc = trimDesc(post.seo_description || post.excerpt || post.meta_description || `Leia "${name}" no blog da J&S Empregos.`);
  const image = toPublicImageUrl(post.cover_image_url || '/images/brand/og-image.svg');
  return { kind: 'blog', path: `/blog/${post.slug}`, name, title, description: desc, h1: name, intro: trimDesc(post.excerpt || post.meta_description || desc, 220), image, source: post, lastmod: toDate(post.updated_at || post.published_at || post.created_at) };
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
    image: '/images/brand/og-image.svg',
    // `localArticle` mantém os campos do JSON separados do formato do Supabase:
    // as datas já são 'YYYY-MM-DD' e não devem ser reinterpretadas por fuso.
    source: { localArticle: article },
    lastmod: article.lastmod,
    wordCount: countWords(article.blocks),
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
    const text = t(block.text);
    if (text) out.push(`<p>${text}</p>`);
  }
  return out.join('\n');
}

function breadcrumbs(entry) {
  const items = [{ name: 'Início', item: absUrl('/') }];
  if (entry.kind === 'job') items.push({ name: 'Vagas', item: absUrl('/vagas') });
  if (entry.kind === 'service') items.push({ name: 'Serviços', item: absUrl('/servicos') });
  if (entry.kind === 'blog') items.push({ name: 'Blog', item: absUrl('/blog') });
  if (entry.path !== '/') items.push({ name: entry.name, item: absUrl(entry.path) });
  return { '@type': 'BreadcrumbList', itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: it.item })) };
}
function pageSchema(entry) {
  const url = absUrl(entry.path);
  const graph = [
    { '@type': 'Organization', '@id': SITE_URL + '/#organization', name: BRAND, alternateName: BRAND_ALIASES, url: SITE_URL + '/' },
    { '@type': 'WebSite', '@id': SITE_URL + '/#website', name: REGISTRY.brand?.shortName || 'J&S Empregos', alternateName: BRAND_ALIASES, url: SITE_URL + '/', inLanguage: 'pt-BR', publisher: { '@id': SITE_URL + '/#organization' } },
    { '@type': 'WebPage', '@id': url + '#webpage', url, name: entry.title, description: entry.description, inLanguage: 'pt-BR', isPartOf: { '@id': SITE_URL + '/#website' } },
  ];
  if (entry.path !== '/') graph.push(breadcrumbs(entry));
  if (entry.kind === 'service') graph.push({ '@type': 'Service', name: entry.name, description: entry.description, url, image: entry.image, provider: { '@id': SITE_URL + '/#organization' } });
  if (entry.kind === 'blog') {
    const p = entry.source || {};
    // Artigos locais trazem `localArticle` com datas 'YYYY-MM-DD' puras; os
    // remotos usam os campos de timestamp do Supabase. A precedência do campo
    // local evita reinterpretação de fuso em cima de uma data já normalizada.
    const article_ = p.localArticle || {};
    const published = isoDateOnly(article_.date) || p.published_at || p.created_at;
    const modified = isoDateOnly(article_.updatedDate) || isoDateOnly(article_.date) || p.updated_at || published;
    const authorName = article_.authorName || p.author_name;
    const article = { '@type': 'BlogPosting', headline: entry.name, description: entry.description, url, mainEntityOfPage: { '@type': 'WebPage', '@id': url }, publisher: { '@id': SITE_URL + '/#organization' } };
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
    const posted = j.published_at || j.updated_at || j.created_at;
    const desc = safeText(j.description || entry.description);
    if (entry.name && desc && posted) {
      const posting = { '@type': 'JobPosting', title: entry.name, description: desc, url, datePosted: posted };
      // O empregador só é anunciado quando existe vínculo real (jobs.company_id → companies.name/trading_name).
      // Não inventar "Confidencial": dado fictício em structured data viola a regra de dados reais.
      const employerName = safeText(j.company_name);
      if (employerName) posting.hiringOrganization = { '@type': 'Organization', name: employerName };
      if (j.city || j.state) posting.jobLocation = { '@type': 'Place', address: { '@type': 'PostalAddress', addressLocality: safeText(j.city) || undefined, addressRegion: safeText(j.state) || undefined, addressCountry: 'BR' } };
      if (j.contract_type) posting.employmentType = ({ clt: 'FULL_TIME', internship: 'INTERN', temporary: 'TEMPORARY', freelance: 'CONTRACTOR', contracted: 'CONTRACTOR' }[String(j.contract_type).toLowerCase()] || undefined);
      if (String(j.work_mode || '').toLowerCase() === 'remote') posting.jobLocationType = 'TELECOMMUTE';
      if (j.expires_at) posting.validThrough = j.expires_at;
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
      ['Vagas', '/vagas'],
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

function renderBody(entry, allServices, allJobs, allBlogPosts) {
  const h = escHtml; const t = (v) => h(safeText(v));
  let nav = `<nav aria-label="Navegação"><a href="/">Início</a>`;
  if (entry.kind === 'job') nav += ` / <a href="/vagas">Vagas</a>`;
  if (entry.kind === 'service') nav += ` / <a href="/servicos">Serviços</a>`;
  if (entry.kind === 'blog') nav += ` / <a href="/blog">Blog</a>`;
  if (entry.path !== '/') nav += ` / <span>${t(entry.name)}</span>`;
  nav += `</nav>`;

  let inner = `${nav}<article>`;
  if (entry.kind === 'blog' && entry.image) inner += `<figure><img src="${h(entry.image)}" alt="${t(entry.name)}" loading="eager" style="max-width:100%;height:auto" /></figure>`;
  inner += `<h1>${t(entry.h1 || entry.name)}</h1><p>${t(entry.intro || entry.description)}</p>`;

  if (entry.kind === 'job') {
    const j = entry.source || {};
    const loc = [safeText(j.city), safeText(j.state)].filter(Boolean).join(' / ');
    if (safeText(j.company_name)) inner += `<p><strong>Empresa:</strong> ${t(j.company_name)}</p>`;
    if (loc) inner += `<p><strong>Local:</strong> ${h(loc)}</p>`;
    if (safeText(j.description)) inner += `<section><h2>Descrição da vaga</h2><p>${t(j.description)}</p></section>`;
    if (safeText(j.responsibilities)) inner += `<section><h2>Responsabilidades</h2><p>${t(j.responsibilities)}</p></section>`;
    if (safeText(j.requirements)) inner += `<section><h2>Requisitos</h2><p>${t(j.requirements)}</p></section>`;
    if (safeText(j.benefits)) inner += `<section><h2>Benefícios</h2><p>${t(j.benefits)}</p></section>`;
    inner += `<p><a href="/vagas">Ver todas as vagas</a> · <a href="/candidatos">Área do candidato</a> · <a href="/contato">Contato</a></p>`;
  } else if (entry.kind === 'service') {
    const s = entry.source || {};
    if (entry.image) inner += `<figure><img src="${h(entry.image)}" alt="${t(entry.name)}" loading="lazy" style="max-width:100%;height:auto" /></figure>`;
    if (safeText(s.short_description)) inner += `<p><strong>${t(s.short_description)}</strong></p>`;
    if (safeText(s.description)) inner += `<section><h2>Sobre o serviço</h2><p>${t(s.description)}</p></section>`;
    const benefits = Array.isArray(s.benefits) ? s.benefits.filter(x => safeText(x)) : (typeof s.benefits === 'string' && safeText(s.benefits) ? [s.benefits] : []);
    if (benefits.length) inner += `<section><h2>Benefícios</h2><ul>${benefits.map(b => `<li>${t(b)}</li>`).join('')}</ul></section>`;
    inner += `<p><a href="/servicos">Ver todos os serviços</a> · <a href="/empresas">Soluções para empresas</a> · <a href="/contato">Solicitar contato</a></p>`;
  } else if (entry.kind === 'blog') {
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
      inner += `<p><a href="/blog">Voltar ao blog</a> · <a href="/vagas">Vagas</a> · <a href="/contato">Contato</a></p>`;
    } else {
      if (safeText(p.category)) inner += `<p><strong>Categoria:</strong> ${t(p.category)}</p>`;
      if (safeText(p.published_at || p.created_at)) inner += `<p><strong>Publicado em:</strong> ${t((p.published_at || p.created_at || '').toString().slice(0,10))}</p>`;
      if (safeText(p.content)) inner += `<section><h2>Conteúdo</h2><p>${t(p.content)}</p></section>`;
      if (safeText(p.excerpt) && safeText(p.excerpt) !== safeText(p.content)) inner += `<section><h2>Resumo</h2><p>${t(p.excerpt)}</p></section>`;
      inner += `<p><a href="/blog">Voltar ao blog</a> · <a href="/contato">Contato</a></p>`;
    }
  } else if (entry.path === '/vagas') {
    inner += `<section><h2>Oportunidades publicadas</h2><ul>${allJobs.slice(0, 80).map(j => `<li><a href="/vagas/${h(j.slug)}">${t(j.title)}</a></li>`).join('')}</ul></section>`;
  } else if (entry.path === '/servicos') {
    inner += `<section><h2>Serviços disponíveis</h2><ul>${allServices.slice(0, 80).map(s => `<li><a href="/servicos/${h(s.slug)}">${t(s.name)}</a></li>`).join('')}</ul></section>`;
  } else if (entry.path === '/blog') {
    if (allBlogPosts.length) {
      inner += `<section><h2>Artigos publicados</h2><ul>${allBlogPosts.slice(0, 80).map(p => `<li><a href="/blog/${h(p.slug)}">${t(p.title)}</a>${p.excerpt ? ` — ${t(p.excerpt)}` : ''}</li>`).join('')}</ul></section>`;
    } else {
      inner += `<section><h2>Artigos publicados</h2><p>Novos conteúdos serão publicados em breve.</p></section>`;
    }
  } else if (entry.path === '/') {
    inner += `<section><h2>Vagas em destaque</h2><ul>${allJobs.slice(0, 10).map(j => `<li><a href="/vagas/${h(j.slug)}">${t(j.title)}</a></li>`).join('')}</ul><p><a href="/vagas">Ver todas as vagas</a></p></section>`;
    inner += `<section><h2>Serviços</h2><ul>${allServices.slice(0, 10).map(s => `<li><a href="/servicos/${h(s.slug)}">${t(s.name)}</a></li>`).join('')}</ul><p><a href="/servicos">Ver todos os serviços</a></p></section>`;
  } else {
    inner += `<p><a href="/vagas">Vagas</a> · <a href="/servicos">Serviços</a> · <a href="/blog">Blog</a> · <a href="/contato">Contato</a></p>`;
  }

  inner += `</article>${renderFooter()}`;
  return `<main id="seo-prerendered" data-prerendered="true" lang="pt-BR" style="max-width:1100px;margin:0 auto;padding:2rem 1rem;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;line-height:1.6">${inner}</main>`;
}

function injectHtml(template, entry, allServices, allJobs, allBlogPosts) {
  const url = absUrl(entry.path); const title = escHtml(entry.title); const desc = escHtml(entry.description);
  const image = toPublicImageUrl(entry.image);
  const ogType = (entry.kind === 'job' || entry.kind === 'blog') ? 'article' : 'website';
  const head = [
    `<title data-seo="1">${title}</title>`, `<meta data-seo="1" name="description" content="${desc}">`,
    `<meta data-seo="1" name="robots" content="index, follow">`, `<link data-seo="1" rel="canonical" href="${escHtml(url)}">`,
    `<meta data-seo="1" property="og:title" content="${title}">`, `<meta data-seo="1" property="og:description" content="${desc}">`,
    `<meta data-seo="1" property="og:url" content="${escHtml(url)}">`, `<meta data-seo="1" property="og:type" content="${ogType}">`,
    `<meta data-seo="1" property="og:site_name" content="J&S Empregos">`, `<meta data-seo="1" property="og:locale" content="pt_BR">`,
    `<meta data-seo="1" property="og:image" content="${escHtml(image)}">`, `<meta data-seo="1" name="twitter:card" content="summary_large_image">`,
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
  html = html.replace('</head>', `    ${head}\n    ${bootstrapScript}\n    ${criticalCss}\n  </head>`);
  const body = renderBody(entry, allServices, allJobs, allBlogPosts);
  // Normaliza o template: substitui qualquer conteudo anterior em #root (vazio ou
  // prerenderizado em rodadas anteriores) pelo corpo fresco com a classe .no-js.
  // O conteudo SEO permanece em #root como fallback para recuperacao de falha JS.
  html = html.replace(/<div id="root"[^>]*>[\s\S]*?<\/div>/, `<div id="root" class="no-js">${body}</div>`);
  if (!html.includes('<div id="root" class="no-js">') || !html.includes('</main></div>')) {
    throw new Error(`Injeção falhou para ${entry.path}`);
  }
  return html;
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

  const jobsRaw = await fetchAll(supabase, 'jobs', 'id,slug,title,description,responsibilities,requirements,benefits,city,state,contract_type,work_mode,seniority,published_at,updated_at,created_at,expires_at,status,company_id,companies(name,trading_name)', q => q.eq('status', 'published').eq('tenant_id', tenantId).not('slug', 'is', null).order('published_at', { ascending: false }));
  // Achatar o vínculo real de empregador (jobs.company_id -> companies) para
  // company_name, usado no HTML e no JSON-LD apenas quando existir de fato.
  const jobs = jobsRaw.map((j) => {
    const company = j.companies || null;
    const companyName = safeText(company?.name || company?.trading_name || j.company_name);
    return companyName ? { ...j, company_name: companyName } : j;
  });

  // `public_services_v1` não expõe updated_at (coluna inexistente na view);
  // o lastmod vem de published_at, que é o campo real de publicação.
  // `public_services_v1` não expõe updated_at; usar published_at para lastmod.
  const services = await fetchAll(supabase, 'public_services_v1', 'slug,name,short_description,description,seo_title,seo_description,hero_image_url,card_image_url,published_at,status,benefits', q => q.order('slug', { ascending: true }));
  let blogPosts = [];
  try {
    // Colunas reais de blog_posts: não existem author_name, category nem tags.
    blogPosts = await fetchAll(supabase, 'blog_posts', 'slug,title,excerpt,content,cover_image_url,seo_title,seo_description,published_at,updated_at,created_at,status,tenant_id', q => q.eq('status', 'published').eq('tenant_id', tenantId).not('slug', 'is', null).order('published_at', { ascending: false }));
  } catch (e) {
    console.warn('[prerender] blog_posts indisponível, seguindo sem blog dinâmico:', e.message);
  }

  const now = new Date();
  const eligibleJobs = jobs.filter(j => validSlug(j.slug) && (!j.expires_at || new Date(j.expires_at) > now));
  const eligibleServices = services.filter(s => validSlug(s.slug) && String(s.status || 'published') === 'published');
  // Artigos locais (repositório) têm precedência sobre a tabela para o mesmo slug:
  // são a fonte editorial versionada e revisada. Publicações do banco entram
  // apenas quando não colidem com um slug local.
  const localBlogPosts = loadLocalBlogPosts();
  const localBlogSlugs = new Set(localBlogPosts.map((p) => p.slug));
  const remoteBlogPosts = (blogPosts || []).filter((p) => p?.slug && !localBlogSlugs.has(p.slug));
  // Inventário editorial do blog (usado na listagem /blog e no sitemap-blog.xml).
  const eligibleBlog = [
    ...localBlogPosts.map((p) => ({ ...p, status: 'published' })),
    ...remoteBlogPosts.filter((p) => validSlug(p.slug) && String(p.status || 'published') === 'published'),
  ];

  const staticEntries = buildStaticEntries();
  const jobEntries = eligibleJobs.map(buildJobEntry);
  const serviceEntries = eligibleServices.map(buildServiceEntry);
  const blogEntries = [
    ...localBlogPosts.map(buildLocalBlogEntry),
    ...remoteBlogPosts.filter((p) => validSlug(p.slug)).map(buildBlogEntry),
  ];
  const allEntries = [...staticEntries, ...jobEntries, ...serviceEntries, ...blogEntries];

  const seen = new Set();
  for (const e of allEntries) { if (seen.has(e.path)) throw new Error(`Duplicata: ${e.path}`); seen.add(e.path); }

  for (const entry of allEntries) {
    const html = injectHtml(template, entry, eligibleServices, eligibleJobs, eligibleBlog);
    await writeRouteHtml(entry, html);
  }

  // Sitemaps/robots consistentes com o inventario usado no prerender
  const today = new Date().toISOString().slice(0, 10);
  const seoIssues = [];

  const staticUrlEntries = dedupeLocEntries(STATIC_PATHS.map(p => ({ loc: normalizeLoc(absUrl(p)), lastmod: today })), seoIssues, 'pages');
  const jobUrlEntries = dedupeLocEntries(eligibleJobs.map(j => ({ loc: normalizeLoc(absUrl(`/vagas/${j.slug}`)), lastmod: toDate(j.updated_at || j.published_at || j.created_at) || today })), seoIssues, 'vagas');
  const serviceUrlEntries = dedupeLocEntries(eligibleServices.map(s => ({ loc: normalizeLoc(absUrl(`/servicos/${s.slug}`)), lastmod: toDate(s.published_at) || today })), seoIssues, 'servicos');
  const blogUrlEntries = dedupeLocEntries(eligibleBlog.map(p => ({ loc: normalizeLoc(absUrl(`/blog/${p.slug}`)), lastmod: p.lastmod || toDate(p.updated_at || p.published_at || p.created_at) || today })), seoIssues, 'blog');

  const sitemapPages = wrapUrlset(staticUrlEntries.map(e => urlEntry(e.loc, e.lastmod)), 'Paginas publicas');
  const sitemapVagas = wrapUrlset(jobUrlEntries.map(e => urlEntry(e.loc, e.lastmod)), `Vagas publicadas (tenant: ${TENANT_SLUG})`);
  const sitemapServicos = wrapUrlset(serviceUrlEntries.map(e => urlEntry(e.loc, e.lastmod)), `Servicos publicados (tenant: ${TENANT_SLUG})`);
  const sitemapBlog = blogUrlEntries.length ? wrapUrlset(blogUrlEntries.map(e => urlEntry(e.loc, e.lastmod)), `Artigos publicados (tenant: ${TENANT_SLUG})`) : null;

  // Consolidado: todas as URLs indexáveis em sitemap.xml (decisão aprovada neste gate)
  const allUrlEntries = [...staticUrlEntries, ...jobUrlEntries, ...serviceUrlEntries, ...blogUrlEntries];
  const sitemapConsolidado = wrapUrlset(allUrlEntries.map(e => urlEntry(e.loc, e.lastmod)), 'Todas as paginas publicas indexaveis');

  const indexItems = [
    { loc: `${SITE_URL}/sitemap-pages.xml`, lastmod: staticUrlEntries.map(x => x.lastmod).filter(Boolean).sort().at(-1) || today },
    { loc: `${SITE_URL}/sitemap-vagas.xml`, lastmod: jobUrlEntries.map(x => x.lastmod).filter(Boolean).sort().at(-1) || today },
    { loc: `${SITE_URL}/sitemap-servicos.xml`, lastmod: serviceUrlEntries.map(x => x.lastmod).filter(Boolean).sort().at(-1) || today },
  ];
  if (blogUrlEntries.length) indexItems.push({ loc: `${SITE_URL}/sitemap-blog.xml`, lastmod: blogUrlEntries.map(x => x.lastmod).filter(Boolean).sort().at(-1) || today });
  const sitemapIndex = wrapIndex(indexItems);

  const robots = `# ROBOTS.TXT - J&S Empregos LTDA\n# Controle de indexacao para motores de busca\n\nSitemap: ${SITE_URL}/sitemap.xml\n\nUser-agent: *\nAllow: /\n\n# Areas privadas / autenticacao\nDisallow: /login\nDisallow: /entrar/\nDisallow: /cadastro/\nDisallow: /recuperar-senha\nDisallow: /redefinir-senha\nDisallow: /auth/\nDisallow: /onboarding\nDisallow: /primeiro-acesso/\n\n# Areas administrativas / dashboard\nDisallow: /dashboard/\nDisallow: /candidato/\nDisallow: /admin/\n\n# APIs e internos\nDisallow: /api/\nDisallow: /supabase/\n\n# Parametros de sessao/autenticacao\nDisallow: /*?session=*\nDisallow: /*?code=*\nDisallow: /*?token=*\nDisallow: /*?error=*\nDisallow: /*?redirect_to=*\n`;

  const seoFiles = {
    'sitemap-pages.xml': sitemapPages,
    'sitemap-paginas.xml': sitemapPages, // alias compatibilidade
    'sitemap-vagas.xml': sitemapVagas,
    'sitemap-servicos.xml': sitemapServicos,
    'sitemap-index.xml': sitemapIndex,
    'sitemap.xml': sitemapConsolidado, // principal consolidado (urlset)
    'robots.txt': robots,
  };
  if (sitemapBlog) seoFiles['sitemap-blog.xml'] = sitemapBlog;

  // Remove sitemap-blog.xml antigo quando não há artigos publicados
  if (!sitemapBlog) {
    for (const base of [PUBLIC_DIR, DIST]) {
      const p = path.join(base, 'sitemap-blog.xml');
      try { if (fs.existsSync(p)) fs.unlinkSync(p); } catch { /* ignore */ }
    }
  }

  for (const [name, content] of Object.entries(seoFiles)) {
    await fsp.writeFile(path.join(PUBLIC_DIR, name), content, 'utf8');
    await fsp.writeFile(path.join(DIST, name), content, 'utf8');
  }

  // Cruzamento A (elegíveis), B (sitemaps de categoria), C (prerenderizados)
  const setA = new Set(allEntries.map(e => absUrl(e.path)));
  const urlsB = new Set([...staticUrlEntries, ...jobUrlEntries, ...serviceUrlEntries, ...blogUrlEntries].map(e => e.loc));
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
    counts: { static: staticEntries.length, jobs: jobEntries.length, services: serviceEntries.length, blog: blogEntries.length, total: allEntries.length },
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

main().catch(e => { console.error('PRERENDER FALHOU:', e.message); process.exit(1); });


