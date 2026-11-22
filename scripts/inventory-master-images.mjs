/**
 * Inventário mestre de TODAS as imagens do projeto J&S Empregos.
 *
 * Percorre recursivamente o repositório, exclui node_modules/.git/dist/_internal,
 * calcula SHA-256, extrai dimensões, classifica por finalidade e detecta duplicatas.
 *
 * Não modifica nada no repositório. Apenas lê e grava relatórios em docs/inventory/.
 *
 * Uso: node scripts/inventory-master-images.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, extname, dirname, resolve, basename } from 'node:path';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'docs', 'inventory');

// Diretórios a excluir da varredura principal
const EXCLUDE_DIRS = ['node_modules', '.git', 'dist', '_internal', 'build', '.next', '.vercel', 'coverage'];

// Diretórios raiz a escanear para imagens
const SCAN_DIRS = [
  join(ROOT, 'public'),
  join(ROOT, 'src'),
  join(ROOT, '_work', 'jse-media-audit', 'extracted'),
];

const IMAGE_EXTS = /\.((webp|png|jpe?g|avif|svg|gif))$/i;
const SOURCE_EXTS = /\.(tsx?|jsx?|css|scss|json|md)$/i;

// Gate de publicação por finalidade
const GATE = {
  hero: 1200,
  institucional: 1200,
  insider: 800,
  card: 600,
  sidebar: 480,
  referencia: 0,
  desconhecido: 0,
};

const PURPOSE_HINTS = [
  [/referencia|redesign|prompt|whatsapp image|mockup/i, 'referencia'],
  [/banner|hero/i, 'hero'],
  [/sidebar|apoio/i, 'sidebar'],
  [/insider|galeria/i, 'insider'],
  [/card/i, 'card'],
  [/institucional/i, 'institucional'],
  [/logo|marca/i, 'company-logo'],
];

const BLOCKED_HINTS = /preview|previa|prévia|nao_publicar|não_publicar|placeholder|mockup|nao_publicar/i;

function purposeOf(filePath, fileName) {
  const name = fileName.toLowerCase();
  const path = filePath.toLowerCase();
  for (const [re, purpose] of PURPOSE_HINTS) if (re.test(name) || re.test(path)) return purpose;
  // Pasta级别 hints
  if (/vagas\/administrativo/i.test(path)) return 'card';
  if (/vagas\/atendimento/i.test(path)) return 'card';
  if (/vagas\/tecnologia/i.test(path)) return 'card';
  if (/vagas\/logistica/i.test(path)) return 'card';
  if (/vagas\/producao/i.test(path) || /vagas\/marcenaria/i.test(path)) return 'card';
  if (/vagas\/facilities|limpeza/i.test(path)) return 'card';
  if (/vagas\/portaria/i.test(path)) return 'card';
  if (/vagas\/institucional/i.test(path)) return 'institucional';
  if (/vagas\/galerias/i.test(path)) return 'insider';
  if (/blog/i.test(path)) {
    if (/banner|hero|capa/i.test(name)) return 'blog-cover';
    if (/card|sem-texto/i.test(name)) return 'blog-inline';
    if (/foto|galeria|alternativa/i.test(name)) return 'blog-inline';
    return 'blog-inline';
  }
  if (/cursos/i.test(path)) {
    if (/banner|capa/i.test(name)) return 'course-cover';
    if (/card/i.test(name)) return 'course-thumbnail';
    if (/foto|galeria/i.test(name)) return 'course-thumbnail';
    return 'course-thumbnail';
  }
  if (/services/i.test(path)) return 'service-card';
  if (/about/i.test(path)) return 'institutional-hero';
  if (/backgrounds/i.test(path)) return 'decorative';
  return 'unclassified';
}

function imageSize(buffer, name) {
  const ext = extname(name).toLowerCase();
  try {
    if (ext === '.webp') return webpSize(buffer);
    if (ext === '.png') return pngSize(buffer);
    if (ext === '.jpg' || ext === '.jpeg') return jpegSize(buffer);
    if (ext === '.avif') return avifSize(buffer);
    if (ext === '.svg') return svgSize(buffer);
    if (ext === '.gif') return gifSize(buffer);
  } catch { /* ignore */ }
  return null;
}

function webpSize(buffer) {
  if (buffer.length < 12) return null;
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') return null;
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunk = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;
    if (chunk === 'VP8X') {
      return { width: buffer.readUIntLE(data + 4, 3) + 1, height: buffer.readUIntLE(data + 7, 3) + 1, codec: 'WebP/VP8X' };
    }
    if (chunk === 'VP8 ') {
      if (buffer.readUInt8(data + 3) !== 0x9d || buffer.readUInt8(data + 4) !== 0x01) return null;
      return { width: buffer.readUInt16LE(data + 6) & 0x3fff, height: buffer.readUInt16LE(data + 8) & 0x3fff, codec: 'WebP/VP8' };
    }
    if (chunk === 'VP8L') {
      const bits = buffer.readUInt32LE(data + 1);
      return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, codec: 'WebP/VP8L' };
    }
    offset = data + size + (size % 2);
  }
  return null;
}

function pngSize(buffer) {
  if (buffer.length < 24) return null;
  if (buffer.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), codec: 'PNG' };
}

function jpegSize(buffer) {
  if (buffer.length < 2) return null;
  if (buffer.readUInt16BE(0) !== 0xffd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer.readUInt8(offset) !== 0xff) { offset++; continue; }
    const marker = buffer.readUInt8(offset + 1);
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { width: buffer.readUInt16BE(offset + 7), height: buffer.readUInt16BE(offset + 5), codec: 'JPEG' };
    }
    offset += 2 + length;
  }
  return null;
}

function avifSize(buffer) {
  // AVIF is ISO BMFF; simplified detection
  if (buffer.length < 32) return null;
  const ftyp = buffer.toString('ascii', 4, 8);
  if (ftyp !== 'avif1' && ftyp !== 'av01') return null;
  // Simplified: cannot reliably extract dimensions without full parser
  return null;
}

function svgSize(buffer) {
  const text = buffer.toString('utf8', 0, Math.min(buffer.length, 4096));
  const wMatch = text.match(/width=["']?(\d+)["']?/i);
  const hMatch = text.match(/height=["']?(\d+)["']?/i);
  const viewBox = text.match(/viewBox=["']?([\d\s.,]+)["']?/i);
  if (viewBox) {
    const parts = viewBox[1].split(/[\s,]+/).map(Number);
    if (parts.length === 4) return { width: parts[2], height: parts[3], codec: 'SVG' };
  }
  if (wMatch && hMatch) return { width: parseInt(wMatch[1], 10), height: parseInt(hMatch[1], 10), codec: 'SVG' };
  return { width: null, height: null, codec: 'SVG' };
}

function gifSize(buffer) {
  if (buffer.length < 10) return null;
  if (buffer.toString('ascii', 0, 6) !== 'GIF89a' && buffer.toString('ascii', 0, 6) !== 'GIF87a') return null;
  return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8), codec: 'GIF' };
}

function isExcluded(filePath) {
  const parts = filePath.split(join(ROOT)).pop().split(/[\\/]/);
  return parts.some((p) => EXCLUDE_DIRS.includes(p));
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (isExcluded(full)) continue;
      walk(full, out);
    } else if (IMAGE_EXTS.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

function walkSources(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (isExcluded(full) || full.includes(join('docs', 'inventory'))) continue;
      walkSources(full, out);
    } else if (SOURCE_EXTS.test(entry.name)) out.push(full);
  }
  return out;
}

function csv(value) {
  const text = value == null ? '' : Array.isArray(value) ? value.join(' | ') : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function pageOf(sourcePath) {
  const normalized = sourcePath.replace(/\\/g, '/');
  const name = basename(normalized, extname(normalized));
  if (/Home/i.test(name)) return '/';
  if (/VagaDetalhe/i.test(name)) return '/vagas/:slug';
  if (/Vagas/i.test(name)) return '/vagas';
  if (/Blog/i.test(normalized)) return '/blog';
  if (/Service|Servico/i.test(normalized)) return '/servicos';
  if (/Curso/i.test(normalized)) return '/cursos';
  if (/Empresa/i.test(normalized)) return '/empresas';
  return 'nao_determinado';
}

function packageOriginOf(path) {
  const normalized = path.replace(/\\/g, '/');
  const marker = '_work/jse-media-audit/extracted/';
  if (!normalized.startsWith(marker)) return null;
  return normalized.slice(marker.length).split('/')[0] || null;
}

const rows = [];
const seenHashes = new Map(); // sha256 -> array of file paths

for (const scanDir of SCAN_DIRS) {
  for (const file of walk(scanDir)) {
    if (isExcluded(file)) continue;
    let buffer;
    try {
      buffer = readFileSync(file);
    } catch {
      continue;
    }
    const size = imageSize(buffer, file);
    const sha256 = createHash('sha256').update(buffer).digest('hex');
    let stat;
    try {
      stat = statSync(file);
    } catch {
      continue;
    }
    const purpose = purposeOf(file, entryName(file));
    const blocked = BLOCKED_HINTS.test(file) || BLOCKED_HINTS.test(entryName(file));

    // Detect duplicates by SHA-256 (record separately, does not override quality status)
    let duplicates_of = null;
    if (seenHashes.has(sha256)) {
      const existing = seenHashes.get(sha256);
      existing.push(relative(ROOT, file).replace(/\\/g, '/'));
      duplicates_of = [...existing];
    } else {
      seenHashes.set(sha256, [relative(ROOT, file).replace(/\\/g, '/')]);
    }

    // Classify quality status
    let status = null;
    let reason = '';
    if (size?.width == null) {
      status = 'revisar';
      reason = 'dimensões não legíveis';
    } else if (blocked) {
      status = 'bloqueado';
      reason = 'prévia/referência — não publicar';
    } else if (size.width < (GATE[purpose] ?? 0)) {
      status = 'revisar';
      reason = `${size.width}px < ${GATE[purpose] ?? 0}px ideal para ${purpose}`;
    } else {
      status = 'tecnico-ok';
      reason = '';
    }

    const row = {
      id: `IMG-${rows.length + 1}`,
      name: entryName(file),
      path: relative(ROOT, file).replace(/\\/g, '/'),
      ext: extname(file).toLowerCase(),
      mime: mimeOf(extname(file).toLowerCase()),
      width: size?.width ?? null,
      height: size?.height ?? null,
      aspect: null,
      megapixels: null,
      bytes: stat.size,
      codec: size?.codec ?? 'desconhecido',
      sha256: sha256,
      integrity: buffer.length > 0 ? 'ok' : 'vazio',
      purpose,
      status,
      editorial_status: blocked ? 'bloqueado' : 'nao_verificado',
      rights_status: 'nao_verificado',
      gate_min_width: GATE[purpose] ?? 0,
      reason,
      blocked,
      duplicates_of,
    };

    if (size?.width && size?.height) {
      row.aspect = Number((size.width / size.height).toFixed(2));
      row.megapixels = Number(((size.width * size.height) / 1e6).toFixed(2));
    }

    rows.push(row);
  }
}

function entryName(p) {
  return p.split(/[\\/]/).pop();
}

function mimeOf(ext) {
  const m = { '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.avif': 'image/avif', '.svg': 'image/svg+xml', '.gif': 'image/gif' };
  return m[ext] ?? 'application/octet-stream';
}

// --- Sumários ---
const measured = rows.filter((r) => r.width && r.height);
const byStatus = {};
const byEditorialStatus = {};
const byPurpose = {};
const byExt = {};
const byOrigin = {};
for (const r of rows) {
  byStatus[r.status] = (byStatus[r.status] || 0) + 1;
  byEditorialStatus[r.editorial_status] = (byEditorialStatus[r.editorial_status] || 0) + 1;
  byPurpose[r.purpose] = (byPurpose[r.purpose] || 0) + 1;
  byExt[r.ext] = (byExt[r.ext] || 0) + 1;
  const origin = r.path.split('/')[0];
  byOrigin[origin] = (byOrigin[origin] || 0) + 1;
}
const duplicates = rows.filter((r) => r.duplicates_of);
const uniqueHashes = new Set(rows.map((r) => r.sha256));

const summary = {
  generated_at: new Date().toISOString(),
  root: ROOT,
  scan_dirs: SCAN_DIRS.map(d => relative(ROOT, d)),
  exclude_dirs: EXCLUDE_DIRS,
  total_files: rows.length,
  measured: measured.length,
  unique_by_sha256: uniqueHashes.size,
  duplicates: duplicates.length,
  by_status: byStatus,
  by_editorial_status: byEditorialStatus,
  by_purpose: byPurpose,
  by_extension: byExt,
  by_top_directory: byOrigin,
  gate: GATE,
  min_width: measured.length ? Math.min(...measured.map(r => r.width)) : 0,
  max_width: measured.length ? Math.max(...measured.map(r => r.width)) : 0,
  min_height: measured.length ? Math.min(...measured.map(r => r.height)) : 0,
  max_height: measured.length ? Math.max(...measured.map(r => r.height)) : 0,
};

// Ordenar para saída estável
const sorted = [...rows].sort((a, b) => a.path.localeCompare(b.path));

// Referencias atuais no codigo. URLs externas sao registradas, nunca baixadas.
const byPath = new Map(sorted.map((r) => [r.path.toLowerCase(), r]));
const byName = new Map();
for (const row of sorted) {
  const key = row.name.toLowerCase();
  if (!byName.has(key)) byName.set(key, []);
  byName.get(key).push(row);
}
const usages = [];
const referencePattern = /(?:https?:\/\/[^\s'"`)]+?\.(?:webp|png|jpe?g|avif|svg|gif)(?:\?[^\s'"`)]+)?|(?:\.{0,2}\/|\/)?[A-Za-z0-9_@%+.,()\-\/\\ ]+?\.(?:webp|png|jpe?g|avif|svg|gif))/gi;
for (const source of walkSources(join(ROOT, 'src'))) {
  let content = '';
  try { content = readFileSync(source, 'utf8'); } catch { continue; }
  const sourceRelative = relative(ROOT, source).replace(/\\/g, '/');
  for (const match of content.matchAll(referencePattern)) {
    const reference = match[0].trim();
    const external = /^https?:\/\//i.test(reference);
    let resolvedPath = null;
    let candidates = [];
    if (!external) {
      const clean = reference.split(/[?#]/)[0].replace(/\\/g, '/');
      if (clean.startsWith('/')) resolvedPath = `public${clean}`;
      else resolvedPath = relative(ROOT, resolve(dirname(source), clean)).replace(/\\/g, '/');
      const exact = byPath.get(resolvedPath.toLowerCase());
      if (exact) candidates = [exact];
      else candidates = byName.get(basename(clean).toLowerCase()) ?? [];
    }
    const matched = candidates.length === 1 ? candidates[0] : null;
    const testSource = /(?:__tests__|\.(?:test|spec)\.)/i.test(sourceRelative);
    let matchStatus;
    if (external) matchStatus = 'external-nao-baixada';
    else if (matched) matchStatus = 'encontrada';
    else if (candidates.length > 1) matchStatus = 'ambigua-por-nome';
    else if (testSource) matchStatus = 'fixture-de-teste';
    else if (reference.startsWith('/')) matchStatus = 'quebrada';
    else matchStatus = 'dinamica-ou-documental';
    usages.push({
      reference,
      source_file: sourceRelative,
      component: basename(source, extname(source)),
      page: pageOf(sourceRelative),
      external,
      resolved_path: matched?.path ?? resolvedPath,
      inventory_id: matched?.id ?? null,
      source_scope: testSource ? 'teste' : 'producao',
      match_status: matchStatus,
    });
  }
}

const usageById = new Map();
for (const usage of usages) {
  if (!usage.inventory_id) continue;
  if (!usageById.has(usage.inventory_id)) usageById.set(usage.inventory_id, []);
  usageById.get(usage.inventory_id).push(usage);
}
for (const row of sorted) {
  const rowUsages = usageById.get(row.id) ?? [];
  row.package_origin = packageOriginOf(row.path);
  row.original_directory = dirname(row.path).replace(/\\/g, '/');
  row.current_components = [...new Set(rowUsages.map((u) => u.component))];
  row.current_pages = [...new Set(rowUsages.map((u) => u.page))];
  row.public_url = row.path.startsWith('public/') ? row.path.slice('public'.length) : null;
  row.related_slug = row.path.match(/(?:vagas|jobs)\/([^/]+)/i)?.[1] ?? null;
  row.in_use = rowUsages.length > 0;
}

const usedHashes = new Set(sorted.filter((r) => r.in_use).map((r) => r.sha256));
const brokenReferences = usages.filter((u) => u.match_status === 'quebrada').map((u) => u.reference);

summary.usage = {
  references: usages.length,
  matched: usages.filter((u) => u.match_status === 'encontrada').length,
  external_not_downloaded: usages.filter((u) => u.external).length,
  ambiguous: usages.filter((u) => u.match_status === 'ambigua-por-nome').length,
  broken_production: usages.filter((u) => u.match_status === 'quebrada').length,
  broken_production_unique_references: new Set(brokenReferences).size,
  dynamic_or_documental: usages.filter((u) => u.match_status === 'dinamica-ou-documental').length,
  test_fixtures: usages.filter((u) => u.match_status === 'fixture-de-teste').length,
  inventory_occurrences_in_use: sorted.filter((r) => r.in_use).length,
  inventory_occurrences_without_detected_use: sorted.filter((r) => !r.in_use).length,
  unique_assets_in_use: usedHashes.size,
  unique_assets_without_detected_use: uniqueHashes.size - usedHashes.size,
};

mkdirSync(OUT_DIR, { recursive: true });

// 1. JSON completo
writeFileSync(
  join(OUT_DIR, 'jse-media-all.json'),
  JSON.stringify({ summary, rows: sorted }, null, 2),
  'utf8',
);

// 2. CSV de duplicatas
const dupRows = duplicates.map((r) => [
  r.id, r.name, r.path, r.ext, r.bytes, r.width, r.height, r.sha256,
  r.purpose, r.status, r.duplicates_of,
].join(','));
writeFileSync(
  join(OUT_DIR, 'jse-media-duplicates.csv'),
  ['id,nome,caminho,extensao,bytes,largura,altura,sha256,finalidade,status,duplicado_de', ...dupRows].join('\n'),
  'utf8',
);

// 3. CSV de uso (referencia -> componente -> pagina -> arquivo resolvido)
const usageRows = usages.map((u) => [
  u.reference, u.source_file, u.component, u.page, u.source_scope, u.external ? 'sim' : 'nao',
  u.resolved_path, u.inventory_id, u.match_status,
].map(csv).join(','));
writeFileSync(
  join(OUT_DIR, 'jse-media-usage.csv'),
  ['referencia,arquivo_fonte,componente,pagina,escopo,externa,caminho_resolvido,id_inventario,status_correspondencia', ...usageRows].join('\n'),
  'utf8',
);

// 4. CSV de aprovação/editorial
const approvalRows = sorted.map((r) => [
  r.id, r.name, r.path, r.purpose, r.status, r.editorial_status, r.rights_status, r.reason,
  r.duplicates_of ?? '', r.width ?? '', r.height ?? '', r.bytes, r.sha256,
].join(','));
writeFileSync(
  join(OUT_DIR, 'jse-media-approval.csv'),
  ['id,nome,caminho,finalidade,status_tecnico,status_editorial,direitos,motivo,duplicado_de,largura,altura,bytes,sha256', ...approvalRows].join('\n'),
  'utf8',
);

// 5. MD resumo humano
const mdLines = [
  '# Inventário Mestre de Todas as Imagens J&S Empregos',
  '',
  `Gerado em ${summary.generated_at}`,
  '',
  '## Resumo Executivo',
  '',
  `- Total de arquivos de imagem: **${summary.total_files}**`,
  `- Com dimensões legíveis: **${summary.measured}**`,
  `- Arquivos únicos por SHA-256: **${summary.unique_by_sha256}**`,
  `- Duplicatas (mesmo hash): **${summary.duplicates}**`,
  `- Largura mínima: **${summary.min_width}px** · máxima: **${summary.max_width}px**`,
  `- Altura mínima: **${summary.min_height}px** · máxima: **${summary.max_height}px**`,
  '',
  '### Por status técnico',
  ...Object.entries(summary.by_status).map(([k, v]) => `- ${k}: **${v}**`),
  '',
  '### Por status editorial',
  ...Object.entries(summary.by_editorial_status).map(([k, v]) => `- ${k}: **${v}**`),
  '',
  '> `tecnico-ok` significa apenas que o arquivo é íntegro e atende ao gate de resolução. Não significa aprovação editorial, direitos confirmados ou autorização de publicação.',
  '',
  '### Por finalidade (editorial)',
  ...Object.entries(summary.by_purpose).map(([k, v]) => `- ${k}: **${v}**`),
  '',
  '### Por extensão',
  ...Object.entries(summary.by_extension).map(([k, v]) => `- ${k}: **${v}**`),
  '',
  '### Por diretório de nível superior',
  ...Object.entries(summary.by_top_directory).map(([k, v]) => `- ${k}: **${v}**`),
  '',
  '## Gate de publicação',
  '',
  '| finalidade | largura mínima |',
  '| --- | --- |',
  ...Object.entries(GATE).map(([k, v]) => `| ${k} | ${v}px |`),
  '',
  '## Arquivos bloqueados',
  ...sorted.filter(r => r.blocked).map(r => `- \`${r.path}\` — ${r.reason}`),
  '',
  '## Duplicatas (mesmo SHA-256)',
  ...duplicates.map(r => `- \`${r.path}\` é duplicata de ${r.duplicates_of.join(', ')}`),
  '',
  '## Arquivos para revisar',
  ...sorted.filter(r => r.status === 'revisar' && !r.blocked).map(r => `- \`${r.path}\` — ${r.reason}`),
  '',
];

writeFileSync(join(OUT_DIR, 'jse-media-all.md'), mdLines.join('\n'), 'utf8');

console.log(JSON.stringify(summary, null, 2));
console.log('\nArquivos gerados:');
console.log(' - docs/inventory/jse-media-all.json');
console.log(' - docs/inventory/jse-media-all.md');
console.log(' - docs/inventory/jse-media-duplicates.csv');
console.log(' - docs/inventory/jse-media-usage.csv');
console.log(' - docs/inventory/jse-media-approval.csv');
