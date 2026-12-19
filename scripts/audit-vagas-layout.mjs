/**
 * Mede a geometria real das páginas públicas de vagas.
 *
 * Objetivo: parar de estimar proporção de mídia por leitura de CSS e passar a
 * registrar, no navegador, o tamanho intrínseco de cada imagem, o tamanho
 * renderizado, a proporção resultante e o enquadramento aplicado.
 *
 * Uso:
 *   node scripts/audit-vagas-layout.mjs
 *   BASE_URL=http://localhost:5173 node scripts/audit-vagas-layout.mjs
 */
import { chromium } from 'playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const BASE = process.env.BASE_URL || 'http://localhost:5173';
const OUT_DIR = path.resolve('docs/inventory');
const SLUG = process.env.SLUG || 'auxiliar-de-laminacao-poa';
const WIDTHS = [1920, 1440, 1366, 1280, 1024, 768, 390];

const PAGES = [
  { name: 'vagas', url: '/vagas' },
  { name: 'slug', url: `/vagas/${SLUG}/` },
];

const measureInPage = () => {
  const round = (value) => Math.round(value * 100) / 100;
  const rect = (element) => {
    if (!element) return null;
    const box = element.getBoundingClientRect();
    return {
      x: round(box.x),
      y: round(box.y),
      width: round(box.width),
      height: round(box.height),
      ratio: box.height ? round(box.width / box.height) : null,
    };
  };

  const describeImage = (img) => {
    const box = img.getBoundingClientRect();
    const styles = getComputedStyle(img);
    return {
      selector: img.className || img.parentElement?.className || 'img',
      currentSrc: img.currentSrc || img.src,
      natural: `${img.naturalWidth}x${img.naturalHeight}`,
      naturalRatio: img.naturalHeight
        ? round(img.naturalWidth / img.naturalHeight)
        : null,
      rendered: `${round(box.width)}x${round(box.height)}`,
      renderedRatio: box.height ? round(box.width / box.height) : null,
      objectFit: styles.objectFit,
      objectPosition: styles.objectPosition,
      upscale: img.naturalWidth
        ? round(box.width / img.naturalWidth)
        : null,
      loaded: img.complete && img.naturalWidth > 0,
      alt: img.getAttribute('alt'),
      loading: img.getAttribute('loading'),
    };
  };

  const hero = document.querySelector('.jse-vp__hero');
  const heroImg = hero?.querySelector('img');
  const detailHero = document.querySelector('.jse-vp__detail-hero');
  const detailHeroImg = document.querySelector('.jse-vp__detail-hero-photo');
  const firstSection = document.querySelector('.jse-vp__section, .jse-vp__search-band, main section');
  const heroVars = hero ? getComputedStyle(hero) : null;

  const cardImages = Array.from(document.querySelectorAll('.jse-vp__card img')).map(describeImage);
  const galleryImages = Array.from(
    document.querySelectorAll('.jse-vp__gallery img'),
  ).map(describeImage);

  const inlineImages = Array.from(document.querySelectorAll('main img')).map(
    (img) => {
      const box = img.getBoundingClientRect();
      return {
        src: (img.currentSrc || img.src || '').split('/').slice(-2).join('/'),
        natural: `${img.naturalWidth}x${img.naturalHeight}`,
        rendered: `${Math.round(box.width)}x${Math.round(box.height)}`,
        ratio: img.naturalHeight
          ? Math.round((img.naturalWidth / img.naturalHeight) * 100) / 100
          : null,
        renderedRatio: box.height
          ? Math.round((box.width / box.height) * 100) / 100
          : null,
        objectFit: getComputedStyle(img).objectFit,
      };
    },
  );

  return {
    viewport: { width: window.innerWidth, height: window.innerHeight },
    scrollWidth: document.documentElement.scrollWidth,
    hasHorizontalOverflow:
      document.documentElement.scrollWidth > window.innerWidth + 1,
    heroToken: heroVars?.getPropertyValue('--public-hero-height').trim() || null,
    hero: rect(hero),
    heroImage: heroImg ? describeImage(heroImg) : null,
    detailHero: rect(detailHero),
    detailHeroImage: detailHeroImg ? describeImage(detailHeroImg) : null,
    firstSectionTop: firstSection ? rect(firstSection) : null,
    navbar: rect(document.querySelector('header')),
    cardCount: cardImages.length,
    cardImages: cardImages.slice(0, 6),
    galleryCount: galleryImages.length,
    galleryImages,
    images: inlineImages,
  };
};

const main = async () => {
  await mkdir(OUT_DIR, { recursive: true });
  const browser = await chromium.launch();
  const report = { base: BASE, generatedAt: new Date().toISOString(), results: [] };

  for (const pageDef of PAGES) {
    for (const width of WIDTHS) {
      const context = await browser.newContext({
        viewport: { width, height: 900 },
        deviceScaleFactor: 1,
      });
      const page = await context.newPage();
      const failed = [];
      page.on('response', (response) => {
        if (response.status() >= 400) {
          failed.push(`${response.status()} ${response.url()}`);
        }
      });
      const url = `${BASE}${pageDef.url}`;
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
      await page
        .waitForSelector('.jse-vp__hero, .jse-vp__detail-hero', { timeout: 45000 })
        .catch(() => {});
      await page.waitForLoadState('load').catch(() => {});
      await page.waitForTimeout(2500);
      const data = await page.evaluate(measureInPage);
      report.results.push({ page: pageDef.name, url: pageDef.url, width, ...data, failedRequests: failed });
      await page.screenshot({
        path: path.join(OUT_DIR, `layout-${pageDef.name}-${width}.png`),
        fullPage: true,
      });
      await context.close();
      const summary = [
        `${pageDef.name} @${width}`,
        `hero=${data.hero ? `${data.hero.width}x${data.hero.height}` : 'n/a'}`,
        `heroImg=${data.heroImage ? `${data.heroImage.natural}->${data.heroImage.rendered} fit=${data.heroImage.objectFit}` : 'n/a'}`,
        `detailHero=${data.detailHero ? `${data.detailHero.width}x${data.detailHero.height} r=${data.detailHero.ratio}` : 'n/a'}`,
        `detailImg=${data.detailHeroImage ? `${data.detailHeroImage.natural}->${data.detailHeroImage.rendered} fit=${data.detailHeroImage.objectFit}` : 'n/a'}`,
        `cards=${data.cardCount}`,
        `gallery=${data.galleryCount}`,
        `overflow=${data.hasHorizontalOverflow}`,
        `failed=${failed.length}`,
      ];
      console.log(summary.join(' | '));
    }
  }

  await browser.close();
  await writeFile(
    path.join(OUT_DIR, 'auditoria-layout-vagas.json'),
    JSON.stringify(report, null, 2),
    'utf8',
  );
  console.log(`\nRelatório: ${path.join(OUT_DIR, 'auditoria-layout-vagas.json')}`);
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
