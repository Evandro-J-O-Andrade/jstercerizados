/**
 * Auditoria real de resolução do acervo de mídias de vagas.
 *
 * Lê cada imagem (em public/images/vagas e nos pacotes do proprietário),
 * extrai largura/altura dos headers (WebP/PNG/JPEG), calcula SHA-256 e
 * classifica contra o gate de publicação.
 *
 * Não redimensiona, não move e não publica nada: só mede.
 *
 * Uso: node scripts/audit-vagas-media-resolution.mjs
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { inflateRawSync } from 'node:zlib';

const ROOT = process.cwd();
const OUT_DIR = join(ROOT, 'docs', 'inventory');

/** Pacotes do proprietário com acervo de vagas. */
const MEDIA_ZIPS = [
  'JS_EMPREGOS_STAGE_01_20_IMAGENS_E_PROMPT.zip',
  'JS_EMPREGOS_STAGE_02_COMPLEMENTAR.zip',
  'JSE_GALERIAS_INSIDER_STAGE_03_WEBP.zip',
  'JSE_PACOTE_MESTRE_MIDIAS_MAPEAMENTO_2026-11-20.zip',
  'JSE_ENTREGA_REFERENCIAS_ZIPS_PROMPT.zip',
];

/** Largura mínima aceitável por finalidade (gate de publicação). */
const GATE = {
  hero: 1200,
  institucional: 1200,
  insider: 800,
  card: 600,
  sidebar: 480,
  referencia: 0,
};

const PURPOSE_HINTS = [
  [/referencia|redesign|prompt|whatsapp image/i, 'referencia'],
  [/banner|hero/i, 'hero'],
  [/sidebar|apoio/i, 'sidebar'],
  [/insider|galeria/i, 'insider'],
  [/card/i, 'card'],
  [/institucional/i, 'institucional'],
];

const BLOCKED_HINTS = /preview|previa|prévia|nao_publicar|não_publicar|placeholder|mockup/i;

function purposeOf(name) {
  for (const [re, purpose] of PURPOSE_HINTS) if (re.test(name)) return purpose;
  return 'insider';
}

/** WebP — container RIFF (VP8 / VP8L / VP8X). */
function webpSize(buffer) {
  if (buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WEBP') {
    return null;
  }
  let offset = 12;
  while (offset + 8 <= buffer.length) {
    const chunk = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const data = offset + 8;

    if (chunk === 'VP8X') {
      return {
        width: buffer.readUIntLE(data + 4, 3) + 1,
        height: buffer.readUIntLE(data + 7, 3) + 1,
        codec: 'WebP/VP8X',
      };
    }
    if (chunk === 'VP8 ') {
      if (buffer.readUInt8(data + 3) !== 0x9d || buffer.readUInt8(data + 4) !== 0x01) return null;
      return {
        width: buffer.readUInt16LE(data + 6) & 0x3fff,
        height: buffer.readUInt16LE(data + 8) & 0x3fff,
        codec: 'WebP/VP8',
      };
    }
    if (chunk === 'VP8L') {
      const bits = buffer.readUInt32LE(data + 1);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
        codec: 'WebP/VP8L',
      };
    }
    offset = data + size + (size % 2);
  }
  return null;
}

/** PNG — IHDR. */
function pngSize(buffer) {
  if (buffer.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20), codec: 'PNG' };
}

/** JPEG — primeiro marcador SOF. */
function jpegSize(buffer) {
  if (buffer.readUInt16BE(0) !== 0xffd8) return null;
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer.readUInt8(offset) !== 0xff) {
      offset++;
      continue;
    }
    const marker = buffer.readUInt8(offset + 1);
    const length = buffer.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return {
        width: buffer.readUInt16BE(offset + 7),
        height: buffer.readUInt16BE(offset + 5),
        codec: 'JPEG',
      };
    }
    offset += 2 + length;
  }
  return null;
}

function imageSize(buffer, name) {
  const ext = extname(name).toLowerCase();
  if (ext === '.webp') return webpSize(buffer);
  if (ext === '.png') return pngSize(buffer);
  if (ext === '.jpg' || ext === '.jpeg') return jpegSize(buffer);
  return null;
}

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (/\.(webp|jpe?g|png)$/i.test(entry.name)) out.push(full);
  }
  return out;
}

/** Diretório central do ZIP (sem extrair em disco). */
function zipEntries(zipPath) {
  const buffer = readFileSync(zipPath);
  let eocd = -1;
  for (let i = buffer.length - 22; i >= 0 && i > buffer.length - 66560; i--) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return [];

  const total = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);
  const entries = [];

  for (let index = 0; index < total; index++) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) break;
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const uncompressedSize = buffer.readUInt32LE(offset + 24);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString('utf8', offset + 46, offset + 46 + nameLength);

    entries.push({ name, method, compressedSize, uncompressedSize, localOffset });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function zipEntryBuffer(zipPath, entry) {
  const buffer = readFileSync(zipPath);
  const local = entry.localOffset;
  if (buffer.readUInt32LE(local) !== 0x04034b50) return null;
  const nameLength = buffer.readUInt16LE(local + 26);
  const extraLength = buffer.readUInt16LE(local + 28);
  const start = local + 30 + nameLength + extraLength;
  const raw = buffer.subarray(start, start + entry.compressedSize);
  if (entry.method === 0) return raw;
  if (entry.method === 8) return inflateRawSync(raw);
  return null;
}

const rows = [];

/* ------------------------------------------------ acervo já no projeto -- */
for (const file of walk(join(ROOT, 'public', 'images', 'vagas'))) {
  const buffer = readFileSync(file);
  const size = imageSize(buffer, file);
  rows.push({
    origin: 'public',
    path: relative(ROOT, file).replace(/\\/g, '/'),
    purpose: purposeOf(file),
    bytes: statSync(file).size,
    width: size?.width ?? null,
    height: size?.height ?? null,
    codec: size?.codec ?? 'desconhecido',
    sha256: createHash('sha256').update(buffer).digest('hex').slice(0, 16),
  });
}

/* ------------------------------------------------- pacotes do proprietário -- */
for (const zip of MEDIA_ZIPS) {
  const zipPath = join(ROOT, zip);
  if (!existsSync(zipPath)) {
    rows.push({
      origin: `zip:${zip}`,
      path: '(pacote ausente)',
      purpose: 'referencia',
      bytes: 0,
      width: null,
      height: null,
      codec: '-',
      sha256: '',
      missing: true,
    });
    continue;
  }
  for (const entry of zipEntries(zipPath)) {
    if (!/\.(webp|png|jpe?g)$/i.test(entry.name)) continue;
    if (/^__MACOSX\//.test(entry.name) || /\/\._/.test(entry.name)) continue;
    const raw = zipEntryBuffer(zipPath, entry);
    if (!raw) continue;
    const size = imageSize(raw, entry.name);
    rows.push({
      origin: `zip:${zip}`,
      path: entry.name,
      purpose: purposeOf(entry.name),
      bytes: entry.uncompressedSize,
      width: size?.width ?? null,
      height: size?.height ?? null,
      codec: size?.codec ?? 'desconhecido',
      sha256: createHash('sha256').update(raw).digest('hex').slice(0, 16),
    });
  }
}

/* ------------------------------------------------------------ classificar */
for (const row of rows) {
  const min = GATE[row.purpose] ?? GATE.insider;
  row.gate_min_width = min;
  if (row.missing) {
    row.status = 'ausente';
    row.reason = 'pacote não encontrado no workspace';
  } else if (row.width == null) {
    row.status = 'revisar';
    row.reason = 'dimensões não legíveis';
  } else if (BLOCKED_HINTS.test(row.path)) {
    row.status = 'bloqueado';
    row.reason = 'prévia/referência — não publicar';
  } else if (row.width < min) {
    row.status = 'revisar';
    row.reason = `${row.width}px < ${min}px ideal para ${row.purpose}`;
  } else {
    row.status = 'aprovado';
    row.reason = '';
  }
  row.aspect = row.width && row.height ? Number((row.width / row.height).toFixed(2)) : null;
  row.megapixels = row.width && row.height ? Number(((row.width * row.height) / 1e6).toFixed(1)) : null;
}

const measured = rows.filter((r) => r.width && r.height);
const uniqueWidths = measured.map((r) => r.width);
const uniqueHeights = measured.map((r) => r.height);
const summary = {
  generated_at: new Date().toISOString(),
  total_files: rows.length,
  measured: measured.length,
  approved: rows.filter((r) => r.status === 'aprovado').length,
  to_review: rows.filter((r) => r.status === 'revisar').length,
  blocked: rows.filter((r) => r.status === 'bloqueado').length,
  missing_packages: rows.filter((r) => r.status === 'ausente').map((r) => r.origin),
  min_width: measured.length ? Math.min(...uniqueWidths) : 0,
  max_width: measured.length ? Math.max(...uniqueWidths) : 0,
  min_height: measured.length ? Math.min(...uniqueHeights) : 0,
  max_height: measured.length ? Math.max(...uniqueHeights) : 0,
  gate: GATE,
};

mkdirSync(OUT_DIR, { recursive: true });
writeFileSync(
  join(OUT_DIR, 'auditoria-resolucao-midias.json'),
  JSON.stringify({ summary, rows }, null, 2),
  'utf8',
);

const sorted = [...rows].sort((a, b) => a.path.localeCompare(b.path));
const md = [
  '# Auditoria de resolução — acervo de mídias de vagas',
  '',
  `Gerado em ${summary.generated_at} por \`scripts/audit-vagas-media-resolution.mjs\` (leitura de header, sem redimensionar nada).`,
  '',
  '## Resumo',
  '',
  `- Arquivos inventariados: **${summary.total_files}** (${summary.measured} com dimensões legíveis)`,
  `- Aprovados: **${summary.approved}** · A revisar: **${summary.to_review}** · Bloqueados: **${summary.blocked}**`,
  `- Largura: mín **${summary.min_width}px** · máx **${summary.max_width}px**`,
  `- Altura: mín **${summary.min_height}px** · máx **${summary.max_height}px**`,
  summary.missing_packages.length
    ? `- Pacotes ausentes: ${summary.missing_packages.join(', ')}`
    : '- Todos os pacotes de mídia esperados estão presentes no workspace.',
  '',
  '## Gate de publicação',
  '',
  '| finalidade | largura mínima |',
  '| --- | --- |',
  ...Object.entries(GATE).map(([k, v]) => `| ${k} | ${v}px |`),
  '',
  '## Arquivos',
  '',
  '| origem | arquivo | finalidade | WxH | proporção | KB | sha256 | status |',
  '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ...sorted.map(
    (r) =>
      `| ${r.origin.replace('zip:', 'zip ')} | \`${r.path}\` | ${r.purpose} | ${r.width ?? '?'}×${r.height ?? '?'} | ${r.aspect ?? '?'} | ${Math.round(r.bytes / 1024)} | \`${r.sha256}\` | ${r.status}${r.reason ? ` — ${r.reason}` : ''} |`,
  ),
  '',
].join('\n');

writeFileSync(join(OUT_DIR, 'auditoria-resolucao-midias.md'), md, 'utf8');

console.log(JSON.stringify(summary, null, 2));
const byOrigin = new Map();
for (const row of rows) {
  const key = row.origin;
  const bucket = byOrigin.get(key) ?? { total: 0, approved: 0, review: 0, blocked: 0 };
  bucket.total++;
  if (row.status === 'aprovado') bucket.approved++;
  else if (row.status === 'revisar') bucket.review++;
  else if (row.status === 'bloqueado') bucket.blocked++;
  byOrigin.set(key, bucket);
}
console.log('\nPor origem:');
for (const [origin, bucket] of byOrigin) {
  console.log(
    `  ${origin}: ${bucket.total} arquivos (${bucket.approved} ok, ${bucket.review} revisar, ${bucket.blocked} bloqueados)`,
  );
}
