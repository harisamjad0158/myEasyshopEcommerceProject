#!/usr/bin/env node
// Generates every EasyShop brand asset from one original vector mark:
// a minimalist charcoal shopping bag with a "smile" opening on a golden tile.
//
//   node scripts/brand/generate-brand.mjs
//
// Outputs: public/brand/*, public/logo.svg, src/app/{icon.svg,apple-icon.png,
// favicon.ico,opengraph-image.png}.

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const BRAND = { gold: '#FFC400', white: '#FFFFFF', surface: '#F5F6F8', ink: '#1F2937', night: '#0D111C' };

/** The bag, drawn on a 64x64 grid. `bag` = bag colour, `cut` = colour of the smile. */
const bagPaths = (bag, cut) => `
  <path d="M23 22v-3.5a9 9 0 0 1 18 0V22" fill="none" stroke="${bag}" stroke-width="4.2" stroke-linecap="round"/>
  <path d="M15.6 22.5h32.8a2 2 0 0 1 2 1.86l1.9 25.5A4 4 0 0 1 48.3 54H15.7a4 4 0 0 1-4-4.14l1.9-25.5a2 2 0 0 1 2-1.86Z" fill="${bag}"/>
  <path d="M24 34.5c2.2 3.6 5 5.4 8 5.4s5.8-1.8 8-5.4" fill="none" stroke="${cut}" stroke-width="4" stroke-linecap="round"/>`;

/** App icon / favicon: rounded gold tile + charcoal bag. */
const markSvg = (size = 64, radius = 14) => `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="${radius}" fill="${BRAND.gold}"/>${bagPaths(BRAND.ink, BRAND.gold)}
</svg>`;

/** Maskable icon: full-bleed tile, bag inside the 80% safe zone. */
const maskableSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 64 64">
  <rect width="64" height="64" fill="${BRAND.gold}"/>
  <g transform="translate(12.8 12.8) scale(0.6)">${bagPaths(BRAND.ink, BRAND.gold)}</g>
</svg>`;

const wordmark = (x, y, size, easy, shop) =>
  `<text x="${x}" y="${y}" font-family="Inter, 'Segoe UI', Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700" letter-spacing="-0.5"><tspan fill="${easy}">Easy</tspan><tspan fill="${shop}">Shop</tspan></text>`;

/** Horizontal lockup. variant: main (light UI), light (on white), dark (on dark UI). */
const logoSvg = (variant) => {
  const onDark = variant === 'dark';
  const easy = onDark ? BRAND.white : BRAND.ink;
  const shop = onDark ? BRAND.gold : '#B88A00';
  const bg = variant === 'light' ? `<rect width="232" height="64" rx="12" fill="${BRAND.white}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="232" height="64" viewBox="0 0 232 64" role="img" aria-label="EasyShop">
  <title>EasyShop</title>${bg}
  <g transform="translate(4 4) scale(0.875)"><rect width="64" height="64" rx="14" fill="${BRAND.gold}"/>${bagPaths(BRAND.ink, BRAND.gold)}</g>
  ${wordmark(70, 43, 30, easy, shop)}
</svg>`;
};

const ogSvg = () => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="${BRAND.night}"/>
  <circle cx="1040" cy="110" r="260" fill="${BRAND.gold}" opacity="0.08"/>
  <circle cx="160" cy="600" r="220" fill="${BRAND.gold}" opacity="0.06"/>
  <g transform="translate(120 175) scale(2.9)"><rect width="64" height="64" rx="14" fill="${BRAND.gold}"/>${bagPaths(BRAND.ink, BRAND.gold)}</g>
  ${wordmark(355, 300, 96, BRAND.white, BRAND.gold)}
  <text x="360" y="370" font-family="Inter, 'Segoe UI', Arial, Helvetica, sans-serif" font-size="38" fill="#CBD5E1">Online shopping, made easy</text>
  <text x="360" y="430" font-family="Inter, 'Segoe UI', Arial, Helvetica, sans-serif" font-size="28" fill="#94A3B8">Mobiles &amp; electronics · fashion · grocery · books · more</text>
</svg>`;

/** ICO container with PNG-encoded images (supported by all current browsers). */
function ico(pngs) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngs.length, 4);
  const entries = [];
  let offset = 6 + 16 * pngs.length;
  for (const { size, data } of pngs) {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngs.map((p) => p.data)]);
}

const png = (svg, width, height = width) =>
  sharp(Buffer.from(svg), { density: 384 }).resize(width, height).png({ compressionLevel: 9 }).toBuffer();

const brandDir = path.join(root, 'public', 'brand');
const appDir = path.join(root, 'src', 'app');
await mkdir(brandDir, { recursive: true });

const files = {
  [path.join(brandDir, 'easyshop-logo.svg')]: logoSvg('main'),
  [path.join(brandDir, 'easyshop-logo-light.svg')]: logoSvg('light'),
  [path.join(brandDir, 'easyshop-logo-dark.svg')]: logoSvg('dark'),
  [path.join(brandDir, 'easyshop-mark.svg')]: markSvg(),
  [path.join(root, 'public', 'logo.svg')]: logoSvg('main'),
  [path.join(appDir, 'icon.svg')]: markSvg(),
};
for (const [file, svg] of Object.entries(files)) await writeFile(file, svg);

const pngOutputs = [
  [path.join(brandDir, 'easyshop-logo.png'), logoSvg('main'), 696, 192],
  [path.join(brandDir, 'easyshop-logo-light.png'), logoSvg('light'), 696, 192],
  [path.join(brandDir, 'easyshop-logo-dark.png'), logoSvg('dark'), 696, 192],
  [path.join(brandDir, 'easyshop-logo-mobile.png'), markSvg(), 256, 256],
  [path.join(brandDir, 'icon-192.png'), markSvg(), 192, 192],
  [path.join(brandDir, 'icon-512.png'), markSvg(), 512, 512],
  [path.join(brandDir, 'icon-maskable-512.png'), maskableSvg(), 512, 512],
  [path.join(appDir, 'apple-icon.png'), markSvg(180, 0), 180, 180],
  [path.join(appDir, 'opengraph-image.png'), ogSvg(), 1200, 630],
  [path.join(brandDir, 'social-preview.png'), ogSvg(), 1200, 630],
];
for (const [file, svg, w, h] of pngOutputs) await writeFile(file, await png(svg, w, h));

const icoImages = [];
for (const size of [16, 32, 48]) icoImages.push({ size, data: await png(markSvg(), size) });
await writeFile(path.join(appDir, 'favicon.ico'), ico(icoImages));

console.log(`brand assets written: ${Object.keys(files).length + pngOutputs.length + 1}`);
