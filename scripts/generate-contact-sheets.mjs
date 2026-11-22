/**
 * Gera contact sheets (catálogo visual em HTML) a partir do inventário.
 * Lê docs/inventory/jse-media-all.json e produz pranchas HTML por categoria.
 *
 * Uso: node scripts/generate-contact-sheets.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const INVENTORY_PATH = join(ROOT, 'docs', 'inventory', 'jse-media-all.json');
const OUT_DIR = join(ROOT, '_work', 'jse-media-audit', 'catalog');

const data = JSON.parse(readFileSync(INVENTORY_PATH, 'utf8'));
const rows = data.rows;

// Agrupar por propósito (categoria editorial)
const groups = {};
for (const r of rows) {
  const key = r.purpose || 'unclassified';
  if (!groups[key]) groups[key] = [];
  groups[key].push(r);
}

// Nome amigável para cada propósito
const purposeLabels = {
  'institutional-hero': 'Institutional Hero',
  hero: 'Hero / Banner',
  institucional: 'Institucional',
  decorative: 'Decorativo',
  'blog-cover': 'Blog — Capa',
  card: 'Vagas — Card',
  insider: 'Vagas — Insider / Galeria',
  'blog-inline': 'Blog — Inline',
  referencia: 'Referência',
  unclassified: 'Sem Classificação',
  'company-logo': 'Logo / Marca',
  'course-cover': 'Curso — Capa',
  sidebar: 'Sidebar / Apoio',
  'service-card': 'Serviços — Card',
};

const IMG_W = 220; // largura da miniatura no HTML
const ROWS_PER_SHEET = 24;

function esc(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function thumbnailTag(r) {
  // Caminho relativo da raiz do projeto para a imagem
  const relPath = r.path;
  // Se estiver em _work, o caminho relativo já funciona para o navegador local?
  // Para contact sheets estáticos, usamos o caminho do arquivo no disco.
  // Como o HTML será aberto localmente, usamos o caminho absoluto do arquivo.
  const absPath = join(ROOT, r.path);
  return `<img src="file:///${absPath.replace(/\\/g, '/')}" alt="${esc(r.name)}" width="${IMG_W}" style="display:block;border:1px solid #ddd;border-radius:4px;" onerror="this.style.display='none';this.nextElementSibling.style.display='block';"/>`;
}

function placeholderDiv(r) {
  return `<div style="width:${IMG_W}px;height:${IMG_W * 0.6}px;background:#eee;display:flex;align-items:center;justify-content:center;border:1px solid #ddd;border-radius:4px;font-size:10px;color:#888;">sem thumbnail</div>`;
}

function cardHtml(r) {
  const dims = r.width && r.height ? `${r.width}×${r.height}` : 'dims n/d';
  const aspect = r.aspect ? ` (${r.aspect})` : '';
  const mp = r.megapixels ? ` · ${r.megapixels} MP` : '';
  const bytes = (r.bytes / 1024).toFixed(1) + ' KB';
  const sha = r.sha256 ? r.sha256.substring(0, 12) : 'n/d';
  const dup = r.duplicates_of ? ` DUPLICATA de ${r.duplicates_of.length} arquivo(s)` : '';
  const blockedBadge = r.blocked ? ' <span style="color:#b00;font-weight:bold;">[BLOQUEADO]</span>' : '';
  const statusColor = r.status === 'tecnico-ok' ? '#087f5b' : r.status === 'revisar' ? '#b80' : '#666';
  return `
    <div style="margin:8px;padding:6px;border:1px solid #ddd;border-radius:6px;background:#fff;width:${IMG_W}px;">
      <div style="position:relative;">
        ${thumbnailTag(r)}
        ${placeholderDiv(r)}
        <div style="position:absolute;top:2px;left:2px;background:rgba(0,0,0,0.6);color:#fff;font-size:10px;padding:1px 4px;border-radius:3px;">${esc(r.id)}</div>
        ${r.blocked ? '<div style="position:absolute;top:2px;right:2px;background:#b00;color:#fff;font-size:10px;padding:1px 4px;border-radius:3px;">BLOQ</div>' : ''}
      </div>
      <div style="font-size:11px;margin-top:4px;"><strong>${esc(r.name)}</strong>${blockedBadge}</div>
      <div style="font-size:10px;color:#555;">${dims}${aspect}${mp} · ${bytes}</div>
      <div style="font-size:10px;color:#555;">SHA: ${sha}${dup}</div>
      <div style="font-size:10px;color:${statusColor};font-weight:bold;margin-top:3px;">${esc(r.status)} — ${esc(r.purpose)}</div>
      <div style="font-size:9px;color:#555;margin-top:2px;">editorial: ${esc(r.editorial_status)} · direitos: ${esc(r.rights_status)}</div>
      <div style="font-size:9px;color:#888;margin-top:2px;">${esc(r.path)}</div>
      ${r.reason ? `<div style="font-size:9px;color:#b80;margin-top:2px;">${esc(r.reason)}</div>` : ''}
    </div>
  `;
}

function generateSheet(title, items, sheetIndex) {
  const start = sheetIndex * ROWS_PER_SHEET;
  const end = Math.min(start + ROWS_PER_SHEET, items.length);
  const slice = items.slice(start, end);
  const cards = slice.map(cardHtml).join('\n');

  const cols = Math.ceil(Math.sqrt(slice.length));
  const gridStyle = `display:grid;grid-template-columns:repeat(${cols}, ${IMG_W + 18}px);gap:12px;`;

  return `
<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>${esc(title)} — ${sheetIndex + 1}</title>
<style>
body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;margin:24px;background:#fafafa;}
h1{font-size:20px;margin-bottom:8px;}
.sub{font-size:13px;color:#666;margin-bottom:16px;}
.grid{${gridStyle}}
.card{background:#fff;border:1px solid #ddd;border-radius:6px;padding:6px;display:flex;flex-direction:column;align-items:center;}
.card img{width:180px;height:auto;border:1px solid #ddd;border-radius:4px;display:block;}
.card .id{position:relative;top:-2px;left:-2px;background:#000;color:#fff;font-size:9px;padding:1px 4px;border-radius:3px;}
.card .name{font-size:11px;margin-top:5px;text-align:center;line-height:1.3;}
.card .meta{font-size:9px;color:#666;margin-top:3px;text-align:center;}
.card .status{font-size:9px;font-weight:bold;margin-top:4px;}
.card .path{font-size:8px;color:#999;margin-top:3px;text-align:center;}
.card .reason{font-size:8px;color:#b80;margin-top:2px;}
.blocked{color:#b00;}
.tecnico-ok{color:#087f5b;}
.revisar{color:#b80;}
.nav{margin-top:24px;font-size:12px;color:#666;}
a{color:#0066cc;text-decoration:none;}
</style>
</head>
<body>
<h1>${esc(title)}</h1>
<div class="sub">Itens ${start + 1}–${end} de ${items.length} · ${esc(purposeLabels[title] || title)} · Folha ${sheetIndex + 1}</div>
<div class="grid">${cards}</div>
<div class="nav">
  Total de itens nesta categoria: ${items.length} | Folha ${sheetIndex + 1} de ${Math.ceil(items.length / ROWS_PER_SHEET)}
  ${sheetIndex > 0 ? ` | <a href="${esc(title.replace(/\s+/g, '_'))}-${sheetIndex}.html">anterior</a>` : ''}
  ${sheetIndex < Math.ceil(items.length / ROWS_PER_SHEET) - 1 ? ` | <a href="${esc(title.replace(/\s+/g, '_'))}-${sheetIndex + 2}.html">próxima</a>` : ''}
</div>
</body>
</html>`;
}

// Gerar índice principal e contact sheets
mkdirSync(OUT_DIR, { recursive: true });

const indexLines = [
  '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Catálogo de Imagens J&S Empregos</title></head><body>',
  '<h1>Catálogo de Imagens J&S Empregos — Gate M0</h1>',
  '<p>Catálogo visual gerado a partir do inventário técnico. “tecnico-ok” não significa autorização editorial; consulte os campos editorial e direitos.</p>',
  '<ul>',
];

const summaryLines = [
  '# Catálogo de Imagens J&S Empregos — Gate M0',
  '',
  `Gerado em ${new Date().toISOString()}`,
  '',
  '## Contact Sheets por Categoria',
  '',
];

for (const [purpose, items] of Object.entries(groups).sort()) {
  const safeName = purpose.replace(/\s+/g, '_');
  const totalSheets = Math.ceil(items.length / ROWS_PER_SHEET);
  for (let i = 0; i < totalSheets; i++) {
    const html = generateSheet(purpose, items, i);
    const fileName = totalSheets === 1 ? `${safeName}.html` : `${safeName}-${i}.html`;
    writeFileSync(join(OUT_DIR, fileName), html, 'utf8');
  }
  const label = purposeLabels[purpose] || purpose;
  indexLines.push(`<li><a href="${safeName}.html">${esc(label)}</a> — ${items.length} item(ns)</li>`);
  summaryLines.push(`- ${label}: ${items.length} item(ns)`);
}

indexLines.push('</ul></body></html>');
writeFileSync(join(OUT_DIR, 'index.html'), indexLines.join('\n'), 'utf8');

summaryLines.push('');
summaryLines.push('## Resumo');
summaryLines.push(`- Total de imagens: ${rows.length}`);
summaryLines.push(`- Únicas por SHA-256: ${data.summary.unique_by_sha256}`);
summaryLines.push(`- Duplicatas: ${data.summary.duplicates}`);
summaryLines.push(`- Tecnicamente adequadas: ${data.summary.by_status['tecnico-ok'] || 0}`);
summaryLines.push('- Aprovação editorial confirmada por este inventário: 0');
summaryLines.push(`- Para revisar: ${data.summary.by_status.revisar}`);
summaryLines.push(`- Bloqueadas: ${data.summary.by_status.bloqueado}`);
writeFileSync(join(OUT_DIR, 'README.md'), summaryLines.join('\n'), 'utf8');

console.log('Contact sheets gerados em:', OUT_DIR);
console.log('Categorias:', Object.keys(groups).length);
console.log('Total de arquivos HTML:', Object.values(groups).reduce((a, b) => a + Math.ceil(b.length / ROWS_PER_SHEET), 0) + 1);
