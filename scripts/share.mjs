// Makes the picture shown when a link is shared: the logo beside the sellers from the home page. Run `npm run build` first.
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import sharp from 'sharp';
const port = 4329, server = spawn('node', ['scripts/serve.mjs', 'dist', String(port)]), browser = await chromium.launch();
try {
  await new Promise((r) => setTimeout(r, 800));
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await page.goto(`http://localhost:${port}/derndee/th/`); await page.evaluate(() => document.fonts.ready);
  const group = await sharp(await page.locator('.group').screenshot()).resize({ width: 560 }).toBuffer(), { height } = await sharp(group).metadata();
  const logo = await sharp('brand/derndee-logo.svg', { density: 300 }).resize({ width: 470 }).png().toBuffer();
  await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#FFFFFF' } }).composite([{ input: logo, left: 70, top: 249 }, { input: group, left: 590, top: 630 - height }]).png().toFile('public/icons/share.png');
} finally { await browser.close(); server.kill(); }
console.log('share picture done');
