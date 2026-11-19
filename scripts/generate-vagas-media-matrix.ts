/**
 * Gera a matriz das 20 vagas publicadas × posições de mídia (card e hero).
 *
 * Somente leitura: SELECT em `jobs` / `companies` / `media_assets`. A resolução
 * de mídia usa o MESMO módulo que a interface (`resolveVacancyVisual`), para que
 * a matriz não seja uma segunda heurística concorrente.
 */
import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import {
  inferVacancyCategory,
  resolveVacancyVisual,
  type VacancyCategory,
} from '../src/components/vagas/vacancyVisual';

for (const file of ['.env', '.env.local']) {
  if (!fs.existsSync(file)) continue;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!m) continue;
    let val = m[2];
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(m[1] in process.env)) process.env[m[1]] = val;
  }
}

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error('Credenciais ausentes em .env');
  process.exit(1);
}

const supabase = createClient(url, key, { auth: { persistSession: false } });

const SOURCE_ART_KINDS = new Set(['poster', 'ad_art', 'banner_art', 'cartaz']);
const SOURCE_ART_ORIGINS = new Set([
  'banner_fornecido_pelo_proprietario',
  'cartaz_anunciante',
]);

interface Metadata {
  [key: string]: unknown;
}

function isSourceArt(metadata: Metadata | null): boolean {
  if (!metadata || typeof metadata !== 'object') return false;
  if (metadata.image_contains_text === true) return true;
  const kind =
    typeof metadata.image_kind === 'string'
      ? metadata.image_kind.toLowerCase()
      : '';
  const origin =
    typeof metadata.source === 'string' ? metadata.source.toLowerCase() : '';
  const purpose =
    typeof metadata.media_purpose === 'string'
      ? metadata.media_purpose.toLowerCase()
      : '';
  return (
    SOURCE_ART_KINDS.has(kind) ||
    SOURCE_ART_ORIGINS.has(origin) ||
    SOURCE_ART_KINDS.has(purpose)
  );
}

function str(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

const { data: jobs, error } = await supabase
  .from('jobs')
  .select(
    'id,slug,title,status,city,state,metadata,company_id,companies(name,logo_url)',
  )
  .eq('status', 'published')
  .order('published_at', { ascending: false });

if (error) {
  console.error(error);
  process.exit(1);
}

// Bunker de mídias: pode não existir ainda. Ausência é registrada, não falha.
let mediaAssets: Array<Record<string, unknown>> = [];
let mediaAssetsAvailable = true;
{
  const { data, error: mediaError } = await supabase
    .from('media_assets')
    .select('id,entity_id,entity_type,url,alt_text,title,status')
    .eq('entity_type', 'job');
  if (mediaError) {
    mediaAssetsAvailable = false;
  } else {
    mediaAssets = (data ?? []) as Array<Record<string, unknown>>;
  }
}

const rows = (jobs ?? []).map((job) => {
  const metadata = (job.metadata ?? {}) as Metadata;
  const company = job.companies as { name?: string; logo_url?: string } | null;
  const companyName = str(company?.name);
  const area = str(metadata.area) ?? str(metadata.categoria);
  const category: VacancyCategory = inferVacancyCategory(job.title, area);
  const sourceArt = isSourceArt(metadata);
  const rawJobImage = sourceArt
    ? null
    : (str(metadata.imagem_url) ?? str(metadata.image_url));
  const confidential =
    metadata.employer_disclosure === 'confidential' || !companyName;
  const logoAuthorized = metadata.logo_autorizado !== false;

  const visual = resolveVacancyVisual({
    title: job.title,
    slug: job.slug,
    area,
    jobImageUrl: rawJobImage,
    companyLogoUrl: str(company?.logo_url),
    companyName,
    confidential,
    companyLogoAuthorized: logoAuthorized,
  });

  const bunker = mediaAssets.filter((asset) => asset.entity_id === job.id);
  const bunkerCard =
    bunker.find((asset) => str(asset.url) && asset.status !== 'archived') ??
    null;

  /**
   * Origem real da mídia exibida. Em vaga confidencial o resolver devolve
   * `kind: 'confidential'`, então a origem é derivada do que ele entregou:
   * sem URL = identidade institucional; com URL = fotografia editorial de
   * acervo (nunca mídia própria, logo ou nome do contratante).
   */
  const origin = !visual.imageUrl
    ? 'institutional'
    : visual.kind === 'job-image'
      ? 'cms'
      : visual.kind === 'company-logo'
        ? 'logo'
        : visual.kind === 'confidential'
          ? 'illustrative-photo'
          : 'category-photo';

  return {
    id: job.id,
    slug: job.slug,
    title: job.title,
    category,
    city: job.city,
    state: job.state,
    company: companyName,
    disclosure: confidential ? 'confidencial' : 'identificada',
    cmsImage: rawJobImage,
    sourceArtDiscarded: sourceArt,
    card: {
      kind: visual.kind,
      imageUrl: visual.imageUrl,
      source: origin,
      altText: visual.altText,
      objectPosition: visual.objectPosition ?? null,
      illustrative: visual.illustrative,
    },
    hero: {
      kind: visual.kind,
      imageUrl: visual.imageUrl,
      source: origin,
      altText: visual.altText,
      objectPosition: visual.objectPosition ?? null,
      illustrative: visual.illustrative,
    },
    bunker: bunkerCard ? str(bunkerCard.url) : null,
    pending: {
      card: !visual.imageUrl,
      hero: !visual.imageUrl,
      specific:
        !rawJobImage && !mediaAssets.some((a) => a.entity_id === job.id),
    },
  };
});

type Row = (typeof rows)[number];

const summary = {
  generatedAt: new Date().toISOString(),
  total: rows.length,
  cardOk: rows.filter((r) => r.card.imageUrl).length,
  heroOk: rows.filter((r) => r.hero.imageUrl).length,
  specificImage: rows.filter((r) => r.card.source === 'cms').length,
  categoryPhoto: rows.filter((r) => r.card.source === 'category-photo').length,
  illustrativePhoto: rows.filter((r) => r.card.source === 'illustrative-photo')
    .length,
  institutional: rows.filter((r) => r.card.source === 'institutional').length,
  confidentialJobs: rows.filter((r) => r.disclosure === 'confidencial').length,
  sourceArtDiscarded: rows
    .filter((r) => r.sourceArtDiscarded)
    .map((r) => r.slug),
  mediaAssetsTableAvailable: mediaAssetsAvailable,
  pendingCard: rows.filter((r) => r.pending.card).map((r) => r.slug),
  pendingHero: rows.filter((r) => r.pending.hero).map((r) => r.slug),
  pendingSpecific: rows.filter((r) => r.pending.specific).map((r) => r.slug),
};

const pendingByCategory = new Map<string, string[]>();
for (const row of rows.filter((r) => r.pending.card)) {
  const list = pendingByCategory.get(row.category) ?? [];
  list.push(row.title);
  pendingByCategory.set(row.category, list);
}

const pendingRows = rows.filter((r) => r.pending.card);
const pendingLines = pendingRows.length
  ? pendingRows.map((r) => `- \`${r.slug}\` — ${r.title} (${r.category})`)
  : ['- nenhuma'];

fs.mkdirSync('docs/inventory', { recursive: true });
fs.writeFileSync(
  'docs/inventory/matriz-imagens-vagas.json',
  JSON.stringify({ summary, rows }, null, 2),
);

const cell = (v: Row['card']) =>
  v.imageUrl ? `\`${v.imageUrl.split('/vagas/').pop()}\`` : '**pendente**';

const md = [
  '# Matriz de imagens — vagas publicadas',
  '',
  `Gerado em ${summary.generatedAt} · leitura apenas (SELECT) · resolver canônico \`vacancyVisual.ts\`.`,
  '',
  '## Resumo',
  '',
  '| Métrica | Valor |',
  '|---|---|',
  `| Vagas publicadas | ${summary.total} |`,
  `| Posições de card com imagem | ${summary.cardOk} |`,
  `| Posições de hero com imagem | ${summary.heroOk} |`,
  `| Imagem própria aprovada (CMS) | ${summary.specificImage} |`,
  `| Fotografia de categoria (identificada) | ${summary.categoryPhoto} |`,
  `| Fotografia ilustrativa (vaga confidencial) | ${summary.illustrativePhoto} |`,
  `| Identidade institucional (sem foto) | ${summary.institutional} |`,
  `| Vagas confidenciais | ${summary.confidentialJobs} |`,
  `| \`media_assets\` consultável | ${summary.mediaAssetsTableAvailable ? 'sim' : 'não (tabela ausente)'} |`,
  `| Cartazes com texto descartados | ${summary.sourceArtDiscarded.length ? summary.sourceArtDiscarded.map((s) => `\`${s}\``).join(', ') : '0'} |`,
  '',
  '## Matriz por vaga',
  '',
  '| # | Slug | Cargo | Categoria | Empresa | Card | Hero |',
  '|---|---|---|---|---|---|---|',
  ...rows.map(
    (r, i) =>
      `| ${i + 1} | \`${r.slug}\` | ${r.title} | ${r.category} | ${
        r.disclosure === 'confidencial' ? 'confidencial' : r.company
      } | ${cell(r.card)} | ${cell(r.hero)} |`,
  ),
  '',
  '## Categorias que ainda não têm fotografia no acervo',
  '',
  'Cada categoria abaixo alimenta todas as vagas listadas nela (card e hero).',
  '',
  ...[...pendingByCategory.entries()].map(
    ([category, titles]) =>
      `- **${category}** — ${titles.length} vaga(s): ${titles.join(', ')}`,
  ),
  '',
  '## Lotes de produção (card + hero por vaga)',
  '',
  '### Já cobertas por fotografia (categoria ou própria)',
  '',
  ...rows
    .filter((r) => r.card.imageUrl)
    .map(
      (r) =>
        `- \`${r.slug}\` — ${r.title} · ${cell(r.card)} · alt: "${r.card.altText}"`,
    ),
  '',
  '### Pendentes de fotografia específica (card + hero)',
  '',
  ...rows
    .filter((r) => r.pending.specific)
    .map((r) => `- \`${r.slug}\` — ${r.title} (${r.category})`),
  '',
  '### Sem fotografia nenhuma (fallback institucional)',
  '',
  ...pendingLines,
  '',
  '## Observações',
  '',
  '- `card` e `hero` usam hoje o mesmo asset para cada vaga. A produção dos lotes',
  '  deve entregar duas imagens por vaga (card quadrado/vertical e hero horizontal).',
  '- Fotografias de categoria são acervo ilustrativo: não representam o',
  '  empregador nem o local de trabalho e nunca carregam nome de empresa.',
  '- `media_assets` não é obrigatório para o portal funcionar; quando existir',
  '  registro com `entity_type = job`, ele entra na frente da fotografia de',
  '  categoria sem alterar o código (resolver já lê `metadata.imagem_url`).',
  '',
].join('\n');

fs.writeFileSync('docs/inventory/matriz-imagens-vagas.md', md);
console.log(JSON.stringify(summary, null, 2));
