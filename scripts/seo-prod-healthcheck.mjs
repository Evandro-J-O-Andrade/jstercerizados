#!/usr/bin/env node
/**
 * J&S Empregos — SEO healthcheck (somente leitura).
 *
 * Uso:
 *   node scripts/seo-prod-healthcheck.mjs --origin https://jsempregos.com.br [--all] [--json]
 *
 * Valida, por HTTP, o que o visitante e o Google recebem de fato:
 *  - sitemap principal aceito em <urlset> (contrato atual) ou <sitemapindex> (legado);
 *  - sitemaps de categoria e sitemap-blog.xml (quando existir);
 *  - por página: title/description/canonical único/H1/JSON-LD/bloco prerenderizado;
 *  - anti-FOUC: bootstrap síncrono + CSS crítico presentes no HTML servido;
 *  - soft-404: rotas de detalhe inexistentes respondem 404/410 reais.
 *
 * Não consulta Supabase, não escreve nada e não confirma indexação.
 *
 * SEO_STRICT_DOMAIN=0 permite validar o dist local (origin http://localhost) cujos
 * sitemaps apontam para as URLs absolutas de produção.
 */
const argv = process.argv.slice(2);
const valueFor = (flag, fallback) => {
  const index = argv.indexOf(flag);
  return index !== -1 && argv[index + 1] ? argv[index + 1] : fallback;
};
const origin = new URL(valueFor('--origin', 'https://jsempregos.com.br')).origin;
const checkAll = argv.includes('--all');
const jsonOnly = argv.includes('--json');
const TIMEOUT_MS = Math.max(1000, Number(valueFor('--timeout', '12000')) || 12000);
const MAX_URLS = 1000;

const failures = [];
const warnings = [];
const results = [];
const note = (ok, name, detail, critical = true) => {
  results.push({ ok, name, detail });
  if (!ok) (critical ? failures : warnings).push({ name, detail });
};

const decodeXML = (value) => value.replaceAll('&amp;', '&').replaceAll('&quot;', '"').replaceAll('&apos;', "'").replaceAll('&lt;', '<').replaceAll('&gt;', '>');
const xmlLocs = (xml) => [...xml.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/gi)].map((m) => decodeXML(m[1].trim()));
const escRe = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Em produção o sitemap deve apontar para o próprio domínio. Validar o dist local
// (origin http://localhost) usa sitemaps com URLs de produção absolutas, o que é
// legítimo: SEO_STRICT_DOMAIN=0 desliga apenas a guarda de domínio.
const STRICT_DOMAIN = process.env.SEO_STRICT_DOMAIN !== '0';
const absolutePath = (url) => {
  const parsed = new URL(url);
  if (parsed.origin !== origin) {
    if (STRICT_DOMAIN) throw new Error(`Fora do domínio: ${url}`);
    return parsed.pathname;
  }
  if (parsed.search || parsed.hash) throw new Error(`URL não canônica: ${url}`);
  return parsed.pathname;
};

async function get(path) {
  const url = new URL(path, origin);
  const response = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(TIMEOUT_MS), headers: { 'user-agent': 'JSE-SEO-Healthcheck/1.0' } });
  return { url: response.url, status: response.status, type: response.headers.get('content-type') || '', body: await response.text() };
}
async function checkedGet(path, label) {
  try {
    const result = await get(path);
    note(result.status === 200, `${label}: HTTP 200`, `HTTP ${result.status}, ${result.type}`);
    return result;
  } catch (e) {
    note(false, `${label}: fetch`, String(e));
    return null;
  }
}

/**
 * Coleta e valida um sitemap de categoria (urlset).
 * Retorna as URLs encontradas para compor o inventário.
 */
async function collectSitemapUrls(pathname) {
  const response = await checkedGet(`/${pathname}`, pathname);
  if (!response) return [];
  note(/<urlset\b/i.test(response.body) && !/<html\b/i.test(response.body), `${pathname} contém urlset`, response.body.slice(0, 160));
  note(/(?:application|text)\/xml/i.test(response.type), `${pathname} tem MIME XML`, response.type);
  const locs = xmlLocs(response.body);
  note(locs.length > 0, `${pathname} não está vazio`, `${locs.length} URLs`);
  // Duplicata dentro do MESMO arquivo é defeito; sobreposição entre o consolidado
  // e os sitemaps de categoria é o contrato esperado do projeto.
  const duplicated = locs.length - new Set(locs).size;
  note(duplicated === 0, `${pathname} sem URLs repetidas no arquivo`, `repetidas=${duplicated}`);
  for (const loc of locs) {
    try { absolutePath(loc); } catch (e) { note(false, `URL inválida em ${pathname}`, String(e)); }
  }
  const reportedLastmod = [...response.body.matchAll(/<lastmod>\s*([^<]+)\s*<\/lastmod>/gi)].map((m) => m[1].trim());
  for (const d of reportedLastmod) if (!Number.isFinite(Date.parse(d)) || Date.parse(d) > Date.now() + 86_400_000) note(false, `${pathname} lastmod incorreto`, d);
  return locs;
}

const xmlPaths = ['sitemap-pages.xml', 'sitemap-vagas.xml', 'sitemap-servicos.xml'];

// Contrato adotado no projeto: sitemap.xml consolidado em <urlset>. O formato
// índice (<sitemapindex>) também é aceito porque publicações anteriores usaram
// esse formato; ambos são válidos para o Google e nenhum deve derrubar o gate.
const sitemap = await checkedGet('/sitemap.xml', 'Sitemap principal');
let sitemapUrls = [];
if (sitemap) {
  note(!/<html\b/i.test(sitemap.body), 'Sitemap principal não é HTML', sitemap.body.slice(0, 160));
  note(/(?:application|text)\/xml/i.test(sitemap.type), 'MIME do sitemap', sitemap.type);
  const isIndex = /<sitemapindex\b/i.test(sitemap.body);
  const isUrlset = /<urlset\b/i.test(sitemap.body);
  note(isIndex || isUrlset, 'Sitemap principal é sitemapindex ou urlset', sitemap.body.slice(0, 160));
  if (isIndex) {
    const childLocs = xmlLocs(sitemap.body);
    note(childLocs.length > 0, 'Índice referencia sitemaps', childLocs.join(', '));
    for (const child of childLocs) {
      try { absolutePath(child); } catch (e) { note(false, 'URL de sitemap inválida', String(e)); }
    }
    const referenced = childLocs
      .filter((u) => u.startsWith(origin) || !STRICT_DOMAIN)
      .map((u) => new URL(u).pathname.replace(/^\//, ''));
    for (const pathname of referenced) sitemapUrls.push(...(await collectSitemapUrls(pathname)));
  } else {
    const locs = xmlLocs(sitemap.body);
    for (const loc of locs) {
      try { absolutePath(loc); } catch (e) { note(false, 'URL inválida no sitemap consolidado', String(e)); }
    }
    note(locs.length > 0, 'Sitemap consolidado não está vazio', `${locs.length} URLs`);
    sitemapUrls.push(...locs);
  }
}

const robots = await checkedGet('/robots.txt', 'robots.txt');
if (robots) {
  note(!/<html\b/i.test(robots.body) && /User-agent:\s*\*/i.test(robots.body), 'Robots em texto, com user-agent', robots.body.slice(0, 120));
  note(/text\/plain/i.test(robots.type), 'MIME de robots.txt', robots.type, false);
  // Compara só o pathname: robots aponta para o domínio de produção mesmo quando
  // a validação roda contra um ambiente local/staging.
  note(/\/sitemap\.xml\s*$/im.test(robots.body), 'Robots referencia sitemap canônico', robots.body.match(/^Sitemap:.*$/gim)?.join(', ') || 'ausente');
  note(!/^Disallow:\s*\/(?:vagas|servicos)(?:\/|\s|$)/im.test(robots.body), 'Robots não bloqueia vagas/serviços públicos', 'Disallow indevido');
}

for (const pathname of xmlPaths) sitemapUrls.push(...(await collectSitemapUrls(pathname)));

// sitemap-blog.xml só existe quando há artigos publicados: ausência é legítima,
// presença precisa ser um urlset válido (nunca vazio nem HTML mascarado).
const blogSitemap = await get('/sitemap-blog.xml');
if (blogSitemap.status === 200) {
  note(/<urlset\b/i.test(blogSitemap.body) && !/<html\b/i.test(blogSitemap.body), 'sitemap-blog.xml contém urlset', blogSitemap.body.slice(0, 160));
  note(/(?:application|text)\/xml/i.test(blogSitemap.type), 'sitemap-blog.xml tem MIME XML', blogSitemap.type);
  const blogLocs = xmlLocs(blogSitemap.body);
  note(blogLocs.length > 0, 'sitemap-blog.xml não está vazio', `${blogLocs.length} URLs`);
  for (const loc of blogLocs) {
    try { absolutePath(loc); } catch (e) { note(false, 'URL inválida em sitemap-blog.xml', String(e)); }
  }
  sitemapUrls.push(...blogLocs);
} else {
  note(true, 'sitemap-blog.xml ausente (sem artigos publicados)', `HTTP ${blogSitemap.status}`, false);
}

const unique = [...new Set(sitemapUrls)];
// O inventário pode aparecer no consolidado e no sitemap de categoria: isso é
// esperado. O que importa é que exista uma entrada por URL pública indexável.
note(unique.length > 0, 'Inventário único consolidado', `únicas=${unique.length}; referências=${sitemapUrls.length}`);
const mandatoryPaths = ['/', '/vagas', '/servicos', '/servicos/processo-de-rh', '/servicos/mao-de-obra-temporaria', '/vagas/consultor-de-vendas-hibrido'];
for (const path of mandatoryPaths) note(unique.some((u) => new URL(u).pathname.replace(/\/+$/, '') === path.replace(/\/+$/, '')), `Sitemap contém ${path}`, 'Verificar inventário');

const samplePages = checkAll ? unique.slice(0, MAX_URLS).map((url) => new URL(url).pathname) : mandatoryPaths;
async function checkPage(path) {
  const response = await checkedGet(path, `Página ${path}`);
  if (!response) return;
  const html = response.body;
  note(/text\/html/i.test(response.type) && /<html\b/i.test(html), `${path}: HTML`, response.type);
  // O HTML do prerender usa atributos de marcação (`<title data-seo="1">`), por isso
  // o seletor precisa tolerar atributos — exigir `<title>` puro geraria falso negativo.
  note(/<title\b[^>]*>[^<]+<\/title>/i.test(html), `${path}: title inicial`, 'Missing <title>');
  note(/<meta\s+[^>]*name=["']description["'][^>]*>/i.test(html) || /<meta\s+[^>]*content=["'][^"']+["'][^>]*name=["']description["'][^>]*>/i.test(html), `${path}: meta description`, 'meta description ausente');
  const canonicals = [...html.matchAll(/<link\s+[^>]*rel=["']canonical["'][^>]*>/gi)];
  note(canonicals.length === 1, `${path}: canonical único`, `quantidade=${canonicals.length}`);
  if (canonicals.length) {
    // Compara o pathname (o canonical é sempre absoluto para a URL de produção,
    // inclusive quando a validação roda contra um ambiente local/staging).
    const href = canonicals[0][0].match(/href=["']([^"']+)["']/i)?.[1] || '';
    let canonicalPath = href;
    try { canonicalPath = new URL(href, origin).pathname; } catch { /* mantém href */ }
    const samePath = canonicalPath.replace(/\/+$/, '') === path.replace(/\/+$/, '');
    note(samePath, `${path}: canonical correto`, canonicals[0][0]);
    if (href && !href.startsWith(origin)) note(true, `${path}: canonical aponta para o host de produção`, href);
  }
  note(/<h1\b/i.test(html), `${path}: H1 no HTML inicial`, 'sem H1');
  note(/<script\s+[^>]*type=["']application\/ld\+json["']/i.test(html), `${path}: JSON-LD inicial`, 'ausente');
  note(/data-prerendered=["']true["']|id=["']seo-prerendered["']/i.test(html), `${path}: bloco prerenderizado`, 'possível shell SPA');
  // Anti-FOUC: com JavaScript habilitado o bloco SEO precisa ficar oculto antes
  // da montagem do React (bootstrap no <head>), senão a lista aparece antes do cinema.
  note(/data-prerender-bootstrap=["']1["']/i.test(html), `${path}: bootstrap anti-FOUC presente`, 'HTML pré-renderizado antigo (sem bootstrap)');
  note(/js-init\s+#seo-prerendered/i.test(html), `${path}: CSS crítico oculta o fallback`, 'sem regra de ocultação');
}
for (let i = 0; i < samplePages.length; i += 4) await Promise.all(samplePages.slice(i, i + 4).map(checkPage));

// Soft 404: rotas de detalhe inexistentes precisam responder 404/410 reais.
for (const path of ['/vagas/nao-existe-validacao-seo-84914', '/servicos/nao-existe-validacao-seo-84914', '/blog/nao-existe-validacao-seo-84914']) {
  try {
    const response = await get(path);
    note([404, 410].includes(response.status), `${path}: HTTP 404/410 real`, `HTTP ${response.status}`);
  } catch (e) { note(false, `${path}: fetch`, String(e)); }
}

const report = { origin, checkedAt: new Date().toISOString(), urls: { sitemapTotal: sitemapUrls.length, sitemapUnique: unique.length, sampled: samplePages.length }, checks: results.length, errors: failures, warnings, results };
if (jsonOnly) process.stdout.write(JSON.stringify(report, null, 2) + '\n');
else {
  console.log(`J&S SEO healthcheck — ${origin}\n${report.checkedAt}\nURLs ${unique.length}/${sitemapUrls.length} | verificações ${results.length} | erros ${failures.length} | alertas ${warnings.length}`);
  for (const item of failures) console.error(`ERRO  ${item.name}: ${item.detail}`);
  for (const item of warnings) console.warn(`AVISO ${item.name}: ${item.detail}`);
  if (!failures.length) console.log('OK: validações HTTP amostradas passaram (não é confirmação de indexação).');
}
process.exitCode = failures.length ? 1 : 0;