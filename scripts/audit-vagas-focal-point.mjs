/**
 * Analisa o enquadramento real das mídias de vagas.
 *
 * Para cada arquivo, calcula a energia de borda por faixa horizontal e vertical
 * do bitmap. Isso mostra onde está o assunto da foto e quanto do original é
 * descartado quando um container usa `object-fit: cover`.
 *
 * Uso: node scripts/audit-vagas-focal-point.mjs
 */
import { chromium } from 'playwright';
import { readdir } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const FILES = [
  '/images/vagas/institucional/banner-vagas-profissionais-sem-texto.webp',
  '/images/vagas/auxiliar-de-laminacao/banner-auxiliar-de-laminacao.webp',
  '/images/vagas/auxiliar-de-laminacao/card-auxiliar-de-laminacao.webp',
  '/images/vagas/recrutamento-selecao/card-recrutamento-selecao.webp',
  '/images/vagas/facilities-limpeza/card-facilities-limpeza.webp',
  '/images/vagas/portaria-controle-acesso/card-portaria-controle-acesso.webp',
  '/images/vagas/gestao-operacional/card-gestao-operacional.webp',
  '/images/vagas/administrativo/card-administrativo.webp',
];

const analyze = async (page, src) => {
  return page.evaluate(async (url) => {
    const img = new Image();
    img.src = url;
    await img.decode().catch(() => {});
    if (!img.naturalWidth) return { src: url, error: 'não carregou' };

    const sampleWidth = 240;
    const sampleHeight = Math.round(
      (img.naturalHeight / img.naturalWidth) * sampleWidth,
    );
    const canvas = document.createElement('canvas');
    canvas.width = sampleWidth;
    canvas.height = sampleHeight;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, sampleWidth, sampleHeight);
    const { data } = ctx.getImageData(0, 0, sampleWidth, sampleHeight);

    const luminance = new Float32Array(sampleWidth * sampleHeight);
    for (let i = 0; i < luminance.length; i += 1) {
      const o = i * 4;
      luminance[i] =
        0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2];
    }

    const energyRows = new Float32Array(sampleHeight);
    const energyCols = new Float32Array(sampleWidth);
    for (let y = 1; y < sampleHeight; y += 1) {
      for (let x = 1; x < sampleWidth; x += 1) {
        const i = y * sampleWidth + x;
        const gx = Math.abs(luminance[i] - luminance[i - 1]);
        const gy = Math.abs(luminance[i] - luminance[i - sampleWidth]);
        const g = gx + gy;
        energyRows[y] += g;
        energyCols[x] += g;
      }
    }

    const bands = (arr, total) => {
      const size = Math.max(1, Math.floor(arr.length / total));
      const out = [];
      for (let b = 0; b < total; b += 1) {
        let sum = 0;
        let count = 0;
        for (let i = b * size; i < Math.min((b + 1) * size, arr.length); i += 1) {
          sum += arr[i];
          count += 1;
        }
        out.push(count ? Math.round(sum / count) : 0);
      }
      return out;
    };

    const rowBands = bands(energyRows, 10);
    const colBands = bands(energyCols, 10);
    const maxRow = Math.max(...rowBands);
    const weightSum = rowBands.reduce((acc, v) => acc + v, 0) || 1;
    const centroidBand =
      rowBands.reduce((acc, v, i) => acc + v * (i + 0.5), 0) / weightSum;

    return {
      src: url,
      natural: `${img.naturalWidth}x${img.naturalHeight}`,
      ratio: Math.round((img.naturalWidth / img.naturalHeight) * 100) / 100,
      rowBands,
      rowBandsPct: rowBands.map((v) => Math.round((v / (maxRow || 1)) * 100)),
      colBandsPct: colBands.map((v) =>
        Math.round((v / (Math.max(...colBands) || 1)) * 100),
      ),
      verticalCentroidPct: Math.round((centroidBand / 10) * 100),
    };
  }, src);
};

const main = async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  const results = [];
  for (const file of FILES) {
    const result = await analyze(page, `${BASE}${file}`);
    results.push(result);
    if (result.error) {
      console.log(`${path.basename(file)} → ${result.error}`);
      continue;
    }
    console.log(
      `${path.basename(file)} ${result.natural} r=${result.ratio} centroVertical=${result.verticalCentroidPct}%`,
    );
    console.log(`  faixas (topo→base): ${result.rowBandsPct.join(' ')}`);
    console.log(`  colunas (esq→dir):  ${result.colBandsPct.join(' ')}`);
  }
  console.log('\nJSON:', JSON.stringify(results));
  await browser.close();
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
