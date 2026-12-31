// Makes the web logo, favicon and app icons from /brand. Artwork is copied, never redrawn.
// Uses brand/derndee-icon.svg when present. Until then it lifts the pin out of the logo file unchanged.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

mkdirSync('public/brand', { recursive: true }); mkdirSync('public/icons', { recursive: true });
const slim = (s) => s.replace(/<metadata>[\s\S]*?<\/metadata>/g, '');
const logo = slim(readFileSync('brand/derndee-logo.svg', 'utf8'));
writeFileSync('public/brand/derndee-logo.svg', logo);
if (existsSync('brand/derndee-logo-dark.svg')) writeFileSync('public/brand/derndee-logo-dark.svg', slim(readFileSync('brand/derndee-logo-dark.svg', 'utf8')));
let icon;
if (existsSync('brand/derndee-icon.svg')) icon = slim(readFileSync('brand/derndee-icon.svg', 'utf8'));
else {
  const pin = /<g transform="translate\(0 8\)">[\s\S]*?<\/g><\/g>/.exec(logo)?.[0];
  if (!pin) throw new Error('Could not find the pin in the logo. Add brand/derndee-icon.svg.');
  icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-19 -13 156 156"><rect x="-19" y="-13" width="156" height="156" fill="#FFF6E9"/>${pin}</svg>`;
}
writeFileSync('public/icons/icon.svg', icon);
for (const n of [32, 180, 192, 512]) await sharp(Buffer.from(icon), { density: 400 }).resize(n, n).flatten({ background: '#FFF6E9' }).png().toFile(`public/icons/icon-${n}.png`);
// Extra margin so round and squircle masks never clip the pin.
const inner = await sharp(Buffer.from(icon), { density: 400 }).resize(400, 400).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#FFF6E9' } }).composite([{ input: inner, gravity: 'center' }]).png().toFile('public/icons/maskable-512.png');
await sharp({ create: { width: 1200, height: 630, channels: 4, background: '#FFF6E9' } }).composite([{ input: await sharp(Buffer.from(logo), { density: 300 }).resize(860).png().toBuffer(), gravity: 'center' }]).png().toFile('public/icons/share.png');
console.log('icons done');
