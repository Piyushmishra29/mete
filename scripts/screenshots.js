/* eslint-disable no-console */
const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'images');
const BASE = process.env.BASE || 'http://localhost:3456';

fs.mkdirSync(OUT, { recursive: true });

async function clip(page, selector, name) {
  await page.waitForSelector(selector, { timeout: 8000 });
  const el = await page.$(selector);
  const box = await el.boundingBox();
  const pad = 10;
  await page.screenshot({
    path: path.join(OUT, `${name}.png`),
    omitBackground: true,
    clip: {
      x: Math.max(0, box.x - pad),
      y: Math.max(0, box.y - pad),
      width: box.width + pad * 2,
      height: box.height + pad * 2,
    },
  });
  console.log(`  ✓ ${name}.png`);
}

async function fullPage(page, name, height) {
  await page.screenshot({
    path: path.join(OUT, `${name}.png`),
    fullPage: false,
    clip: { x: 0, y: 0, width: 720, height: height || 720 },
  });
  console.log(`  ✓ ${name}.png`);
}

async function visit(page, route, query = '') {
  const sep = query ? `?${query}` : '';
  await page.goto(`${BASE}/${sep}#/${route}`, { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 350));
}

async function shootFloater(page, name, query) {
  await visit(page, '', `demo=1&${query}`);
  const sel = query.includes('size=pill') ? '.pill'
    : query.includes('size=slim') ? '.slim'
    : '.card';
  await clip(page, sel, name);
}

(async () => {
  console.log('launching puppeteer…');
  const browser = await puppeteer.launch({
    headless: 'new',
    defaultViewport: { width: 720, height: 720, deviceScaleFactor: 2 },
  });
  const page = await browser.newPage();

  console.log('floater states:');
  await shootFloater(page, 'floater-large', 'size=large&mode=B&elapsed=2820&running=1');
  await shootFloater(page, 'floater-large-paused', 'size=large&mode=A&elapsed=300&running=0');
  await shootFloater(page, 'floater-large-overrun', 'size=large&mode=B&overrun=180&running=1');
  await shootFloater(page, 'floater-large-reminder', 'size=large&mode=B&elapsed=2820&running=1&reminder=75');
  await shootFloater(page, 'floater-pill', 'size=pill&mode=B&elapsed=2820&running=1');
  await shootFloater(page, 'floater-slim', 'size=slim&mode=B&elapsed=2820&running=1');
  await shootFloater(page, 'floater-slim-overrun', 'size=slim&mode=B&overrun=120&running=1');

  console.log('logs/config:');
  await visit(page, 'logs', 'demo=1&sessions=8');
  await fullPage(page, 'logs-day', 720);
  await page.click('.logs-tabs button:nth-child(2)');
  await new Promise((r) => setTimeout(r, 250));
  await fullPage(page, 'logs-total', 600);

  await visit(page, 'config', 'demo=1');
  await fullPage(page, 'config-logic', 1100);
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.cfg-tabs > button')];
    const view = btns.find((b) => b.textContent.trim().toLowerCase() === 'view');
    if (view) view.click();
  });
  await new Promise((r) => setTimeout(r, 250));
  await fullPage(page, 'config-view', 760);
  await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.cfg-tabs > button')];
    const core = btns.find((b) => b.textContent.trim().toLowerCase() === 'core');
    if (core) core.click();
  });
  await new Promise((r) => setTimeout(r, 250));
  await fullPage(page, 'config-core', 720);

  console.log('grid:');
  await visit(page, 'grid', 'demo=1');
  await clip(page, '#shapes', 'glyph-shapes');
  await clip(page, '#colors', 'glyph-colors');
  await clip(page, '#badges', 'badges');
  await clip(page, '#matrix', 'glyph-matrix');

  console.log('chrome ext popup:');
  const popup = path.join(ROOT, 'chrome-ext', 'popup.html');
  await page.goto(`file://${popup}`, { waitUntil: 'networkidle0' });
  await new Promise((r) => setTimeout(r, 400));
  await clip(page, '#root', 'chrome-popup');

  // Tray icon — copy from electron/
  fs.copyFileSync(
    path.join(ROOT, 'electron', 'iconTemplate@2x.png'),
    path.join(OUT, 'tray-icon.png'),
  );
  console.log('  ✓ tray-icon.png (copied)');

  await browser.close();
  console.log('\ndone. images in', path.relative(ROOT, OUT));
})().catch((e) => { console.error(e); process.exit(1); });
