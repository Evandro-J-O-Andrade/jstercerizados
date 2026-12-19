/**
 * Notícias externas do mercado de trabalho — adaptador de fontes reais.
 *
 * Fontes (gratuitas, sem chave, permitidas em produção):
 *   - GDELT DOC API 2.0: metadados de notícias (título, veículo, URL, data)
 *     por tema, em português. Um único pedido por carregamento (o serviço
 *     limita a frequência); resposta 429 vira lista vazia honesta.
 *   - Agência Brasil (RSS): editorias de economia e educação. Entram apenas
 *     itens com relevância para emprego/trabalho; título e resumo vêm do
 *     próprio feed (nunca texto integral republicado).
 *
 * O que este módulo NUNCA faz:
 *   - Usa NewsAPI.org em plano de desenvolvimento (proibido em produção
 *     comercial gratuita) ou qualquer endpoint não documentado/scraping.
 *   - Inventa manchete quando a fonte falha: devolve [] e a interface mostra
 *     o estado vazio honesto, mantendo o conteúdo próprio do CMS/Blog.
 *   - Copia artigo integral ou imagem de terceiro: só metadados + link para
 *     a publicação original, sempre com crédito do veículo.
 *   - Coloca segredo no bundle: GDELT e RSS público não exigem chave.
 */

export interface NoticiaExterna {
  id: string;
  title: string;
  /** Resumo fornecido pela fonte (feed/GDELT), já sem HTML. Nunca o texto integral. */
  summary?: string;
  sourceName: string;
  sourceDomain: string;
  url: string;
  publishedAt?: string;
  category: string;
  provider: 'GDELT' | 'Agência Brasil';
}

const GDELT_URL = (() => {
  const params = new URLSearchParams({
    query:
      '("mercado de trabalho" OR emprego OR recrutamento OR "recursos humanos" OR qualificação OR terceirização)',
    mode: 'artlist',
    maxrecords: '12',
    format: 'json',
    timespan: '3d',
    sourcelang: 'Portuguese',
    sort: 'datedesc',
  });
  return `https://api.gdeltproject.org/api/v2/doc/doc?${params.toString()}`;
})();

const AGENCIA_BRASIL_FEEDS = [
  {
    url: 'https://agenciabrasil.ebc.com.br/rss/economia.xml',
    category: 'Economia',
  },
  {
    url: 'https://agenciabrasil.ebc.com.br/rss/educacao.xml',
    category: 'Educação',
  },
] as const;

/** Relevância mínima para um item de feed geral entrar no recorte trabalhista. */
const LABOR_KEYWORDS = [
  'emprego',
  'trabalho',
  'vaga',
  'recrutamento',
  'salario',
  'salário',
  'desemprego',
  'qualifica',
  'caged',
  'fgts',
  'terceiriza',
  'recursos humanos',
  'carteira assinada',
];

const FETCH_TIMEOUT_MS = 8000;
const CACHE_TTL_MS = 15 * 60 * 1000;
const MAX_ITEMS = 12;

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex: string) =>
      String.fromCodePoint(Number.parseInt(hex, 16)),
    )
    .replace(/&#(\d+);/g, (_, dec: string) =>
      String.fromCodePoint(Number.parseInt(dec, 10)),
    )
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'");
}

/** Remove marcação HTML e entidades; devolve texto puro com espaços normalizados. */
export function stripHtml(value: string | null | undefined): string {
  if (!value) return '';
  return decodeEntities(String(value).replace(/<[^>]*>/g, ' '))
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.!?;:}%])/g, '$1')
    .trim();
}

function safeHttpsUrl(value: string | null | undefined): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(String(value).trim());
    if (url.protocol !== 'https:' || url.username || url.password)
      return undefined;
    return url.toString();
  } catch {
    return undefined;
  }
}

async function fetchWithTimeout(
  url: string,
  timeoutMs = FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/** GDELT `seendate` ("20261215T120000Z") → "2026-12-15". */
function parseGdeltDate(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const m = value.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
  if (!m) return undefined;
  const date = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]));
  return Number.isNaN(date.getTime())
    ? undefined
    : date.toISOString().slice(0, 10);
}

function parseGdeltArticles(data: unknown): NoticiaExterna[] {
  const articles = (data as { articles?: unknown })?.articles;
  if (!Array.isArray(articles)) return [];

  const out: NoticiaExterna[] = [];
  for (const item of articles) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const url = safeHttpsUrl(
      typeof record.url === 'string' ? record.url : undefined,
    );
    const title = stripHtml(
      typeof record.title === 'string' ? record.title : undefined,
    );
    if (!url || !title) continue;
    const domain =
      typeof record.domain === 'string' && record.domain.trim()
        ? record.domain.trim()
        : new URL(url).hostname;
    out.push({
      id: `gdelt:${url}`,
      title,
      sourceName: domain,
      sourceDomain: new URL(url).hostname,
      url,
      publishedAt: parseGdeltDate(record.seendate),
      category: 'Mercado de trabalho',
      provider: 'GDELT',
    });
  }
  return out;
}

function extractTag(block: string, tag: string): string {
  const match = block.match(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`));
  if (!match) return '';
  return match[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

function parseRssItems(xml: string, category: string): NoticiaExterna[] {
  const out: NoticiaExterna[] = [];
  for (const match of xml.matchAll(/<item>([\s\S]*?)<\/item>/g)) {
    const block = match[1];
    const url = safeHttpsUrl(extractTag(block, 'link'));
    const title = stripHtml(extractTag(block, 'title'));
    if (!url || !title) continue;

    const summary =
      stripHtml(extractTag(block, 'description')).slice(0, 280) || undefined;
    const haystack = `${title} ${summary ?? ''}`.toLowerCase();
    if (!LABOR_KEYWORDS.some((keyword) => haystack.includes(keyword))) continue;

    const rawDate = extractTag(block, 'pubDate');
    const parsed = rawDate ? new Date(rawDate) : undefined;
    out.push({
      id: `agenciabrasil:${url}`,
      title,
      summary,
      sourceName: 'Agência Brasil',
      sourceDomain: 'agenciabrasil.ebc.com.br',
      url,
      publishedAt:
        parsed && !Number.isNaN(parsed.getTime())
          ? parsed.toISOString().slice(0, 10)
          : undefined,
      category,
      provider: 'Agência Brasil',
    });
  }
  return out;
}

async function fetchGdelt(): Promise<NoticiaExterna[]> {
  const response = await fetchWithTimeout(GDELT_URL);
  if (!response.ok) throw new Error(`GDELT HTTP ${response.status}`);
  return parseGdeltArticles(await response.json());
}

async function fetchAgenciaBrasil(
  feed: (typeof AGENCIA_BRASIL_FEEDS)[number],
): Promise<NoticiaExterna[]> {
  const response = await fetchWithTimeout(feed.url);
  if (!response.ok) throw new Error(`Agência Brasil HTTP ${response.status}`);
  return parseRssItems(await response.text(), feed.category);
}

function dedupeAndSort(items: NoticiaExterna[]): NoticiaExterna[] {
  const seen = new Set<string>();
  const unique: NoticiaExterna[] = [];
  for (const item of items) {
    const urlKey = item.url.replace(/\/+$/, '').toLowerCase();
    const titleKey = item.title.toLowerCase();
    const key = seen.has(urlKey) || seen.has(titleKey) ? '' : urlKey;
    if (!key) continue;
    seen.add(urlKey);
    seen.add(titleKey);
    unique.push(item);
  }
  return unique
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, MAX_ITEMS);
}

interface CacheEntry {
  at: number;
  promise: Promise<NoticiaExterna[]>;
}

let cache: CacheEntry | null = null;

/** Limpa o cache em memória (testes e navegação manual). */
export function limparCacheNoticiasExternas(): void {
  cache = null;
}

/**
 * Lista notícias externas recentes e relevantes, deduplicadas e ordenadas
 * por data. Falha de qualquer fonte é silenciosa para o visitante (as
 * outras fontes e o conteúdo próprio continuam); falha de todas devolve
 * [] — nunca manchete inventada.
 */
export function listarNoticiasExternas(): Promise<NoticiaExterna[]> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.promise;

  const promise = (async () => {
    const results = await Promise.allSettled([
      fetchGdelt(),
      ...AGENCIA_BRASIL_FEEDS.map((feed) => fetchAgenciaBrasil(feed)),
    ]);
    const merged = results.flatMap((result) =>
      result.status === 'fulfilled' ? result.value : [],
    );
    return dedupeAndSort(merged);
  })();

  cache = { at: now, promise };
  // Resultado vazio por falha transitória não fica preso no cache por 15 min.
  promise
    .then((items) => {
      if (!items.length && cache?.promise === promise) cache = null;
    })
    .catch(() => {
      if (cache?.promise === promise) cache = null;
    });
  return promise;
}
