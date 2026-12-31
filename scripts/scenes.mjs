// Makes the still pictures of the street (public/scenes) and the picture shown when a link is shared, from the same drawing code as the home page.
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { build } from 'vite';
import sharp from 'sharp';
const out = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: false, lib: { entry: 'scripts/scenes.entry.ts', formats: ['iife'], name: 'scenes' } } });
const code = (Array.isArray(out) ? out[0] : out).output[0].code, browser = await chromium.launch();
const SHOTS = {
  yaowarat: { place: 0, n: 1, at: 1.02, w: 700, h: 400, zoom: 1.2 }, river: { place: 1, n: 1, at: 1.02, w: 960, h: 600, zoom: 1.12, focus: 1.35 }, school: { place: 2, n: 1, at: 1.02, w: 700, h: 400, zoom: 1.2 },
  silom: { place: 3, n: 1, at: 1.02, w: 700, h: 400, zoom: 1.12 }, market: { place: 4, n: 1, at: 1.02, w: 700, h: 400, zoom: 1.12 }, pier: { place: 1, n: 2, at: 1.02, w: 640, h: 560, zoom: 1.2, focus: 1.02 }, thanks: { place: 4, n: 2, at: 1.02, w: 420, h: 260, zoom: 1.5, focus: 1.02 }, share: { place: 1, n: 1, at: 1.02, w: 1200, h: 630, focus: 1.6 },
};
try {
  await mkdir('public/scenes', { recursive: true });
  const page = await browser.newPage({ deviceScaleFactor: 2 }); await page.setContent('<body style="margin:0">'); await page.addScriptTag({ content: code });
  for (const [name, o] of Object.entries(SHOTS)) {
    const png = Buffer.from((await page.evaluate((x) => window.shot(x), o)).split(',')[1], 'base64');
    if (name === 'share') { const logo = await sharp('brand/derndee-logo.svg', { density: 300 }).resize({ width: 430 }).png().toBuffer(); await sharp(png).resize({ width: 1200 }).flatten({ background: '#fff' }).composite([{ input: logo, left: 60, top: 46 }]).png({ palette: true }).toFile('public/icons/share.png'); }
    else await sharp(png).flatten({ background: '#fff' }).webp({ quality: 82 }).toFile(`public/scenes/${name}.webp`);
  }
} finally { await browser.close(); }
console.log('scenes done');
