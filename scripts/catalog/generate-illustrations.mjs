#!/usr/bin/env node
// Generates original, brand-neutral device illustrations (WebP) for the
// electronics catalogue. These are drawings, not manufacturer photos.
//
//   node scripts/catalog/generate-illustrations.mjs [--force]

import { readFile, mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const outDir = path.join(root, 'public', 'electronics');
const force = process.argv.includes('--force');

// Body tone from the first official colour name (EN/DE keywords); purely decorative.
const TONES = [
  [/schwarz|black|night|nacht|graphite|graphit|obsidian|onyx|midnight|space|titanium black|jet/i, '#2b2f36'],
  [/weiß|weiss|white|silver|silber|cloud|porcelain|starlight|polarstern|stern|ivory/i, '#e7e9ee'],
  [/blau|blue|navy|ocean|sky|himmel|denim|ice/i, '#5b7fb8'],
  [/grün|green|mint|sage|jade|olive/i, '#7fa88b'],
  [/rosa|pink|rose|lavender|lavendel|violet|lila|purple|coral/i, '#d7a6c2'],
  [/gelb|yellow|gold|lemon|sand|beige|cream|desert|natur/i, '#d9c38a'],
  [/orange|kupfer|copper|amber/i, '#d98c5f'],
  [/rot|red|burgundy/i, '#b85656'],
  [/grau|gray|grey|slate|titan|stone/i, '#8a8f98'],
];

function tone(colors) {
  const name = colors?.[0] ?? '';
  for (const [pattern, hex] of TONES) if (pattern.test(name)) return hex;
  return '#4b5563';
}

const isLight = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 160;
};

const lens = (cx, cy, r) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#111827"/><circle cx="${cx}" cy="${cy}" r="${r * 0.55}" fill="#1f2a44"/><circle cx="${cx - r * 0.25}" cy="${cy - r * 0.25}" r="${r * 0.18}" fill="#93a4c3" opacity=".7"/>`;

function cameraFor(brand, series, x, y, w) {
  const b = brand.toLowerCase();
  if (b === 'apple') {
    const s = w * 0.42;
    const three = /pro/.test(series);
    return `<rect x="${x + w * 0.08}" y="${y + w * 0.08}" width="${s}" height="${s}" rx="${s * 0.25}" fill="#000" opacity=".18"/>` +
      lens(x + w * 0.08 + s * 0.3, y + w * 0.08 + s * 0.3, s * 0.2) +
      lens(x + w * 0.08 + s * 0.3, y + w * 0.08 + s * 0.72, s * 0.2) +
      (three ? lens(x + w * 0.08 + s * 0.72, y + w * 0.08 + s * 0.5, s * 0.2) : '');
  }
  if (b === 'samsung') {
    const r = w * 0.075;
    return [0, 1, 2].map((i) => lens(x + w * 0.2, y + w * 0.2 + i * r * 2.6, r)).join('');
  }
  if (b === 'google') {
    return `<rect x="${x}" y="${y + w * 0.22}" width="${w}" height="${w * 0.22}" rx="${w * 0.11}" fill="#000" opacity=".22"/>` +
      lens(x + w * 0.3, y + w * 0.33, w * 0.065) + lens(x + w * 0.5, y + w * 0.33, w * 0.065);
  }
  if (b === 'oneplus') {
    return `<circle cx="${x + w * 0.5}" cy="${y + w * 0.32}" r="${w * 0.24}" fill="#000" opacity=".2"/>` +
      lens(x + w * 0.42, y + w * 0.25, w * 0.07) + lens(x + w * 0.58, y + w * 0.25, w * 0.07) + lens(x + w * 0.5, y + w * 0.4, w * 0.07);
  }
  if (b === 'nothing') {
    return lens(x + w * 0.22, y + w * 0.18, w * 0.07) + lens(x + w * 0.22, y + w * 0.38, w * 0.07) +
      `<path d="M${x + w * 0.45} ${y + w * 0.5} q ${w * 0.25} ${w * 0.25} 0 ${w * 0.6}" stroke="#f8fafc" stroke-width="${w * 0.025}" fill="none" opacity=".75"/>`;
  }
  // motorola / other
  const s = w * 0.36;
  return `<rect x="${x + w * 0.08}" y="${y + w * 0.08}" width="${s}" height="${s}" rx="${s * 0.18}" fill="#000" opacity=".2"/>` +
    lens(x + w * 0.08 + s * 0.32, y + w * 0.08 + s * 0.32, s * 0.2) + lens(x + w * 0.08 + s * 0.32, y + w * 0.08 + s * 0.72, s * 0.2);
}

function phone(p, body, foldable) {
  if (foldable) {
    const flip = /flip|razr/.test(p.series + p.title.toLowerCase());
    if (flip) {
      return `<rect x="290" y="170" width="220" height="460" rx="34" fill="${body}"/><line x1="290" y1="400" x2="510" y2="400" stroke="#000" stroke-opacity=".25" stroke-width="5"/>` +
        `<rect x="318" y="200" width="120" height="150" rx="20" fill="#0d111c" opacity=".88"/>` + cameraFor(p.brand, p.series, 440, 190, 70);
    }
    return `<rect x="190" y="190" width="420" height="420" rx="30" fill="${body}"/><line x1="400" y1="190" x2="400" y2="610" stroke="#000" stroke-opacity=".25" stroke-width="5"/>` +
      `<rect x="210" y="210" width="380" height="380" rx="18" fill="#0d111c"/><rect x="225" y="225" width="350" height="350" rx="12" fill="url(#screen)"/>`;
  }
  return `<rect x="270" y="130" width="260" height="540" rx="40" fill="${body}"/><rect x="270" y="130" width="260" height="540" rx="40" fill="url(#sheen)"/>` +
    cameraFor(p.brand, p.series, 270, 130, 260);
}

function tablet(p, body) {
  return `<rect x="150" y="190" width="500" height="420" rx="30" fill="${body}"/><rect x="170" y="210" width="460" height="380" rx="16" fill="#0d111c"/><rect x="184" y="224" width="432" height="352" rx="10" fill="url(#screen)"/>`;
}

const DRAW = {
  smartphone: (p, body) => phone(p, body, p.form === 'foldable'),
  tablet,
  earbuds: (p, body) => `<rect x="260" y="330" width="280" height="230" rx="80" fill="${body}"/><line x1="270" y1="410" x2="530" y2="410" stroke="#000" stroke-opacity=".2" stroke-width="4"/>` +
    `<ellipse cx="330" cy="250" rx="52" ry="64" fill="${body}" stroke="#000" stroke-opacity=".15" stroke-width="4"/><ellipse cx="470" cy="250" rx="52" ry="64" fill="${body}" stroke="#000" stroke-opacity=".15" stroke-width="4"/>`,
  headphones: (p, body) => `<path d="M230 430 C230 200 570 200 570 430" stroke="${body}" stroke-width="44" fill="none" stroke-linecap="round"/>` +
    `<rect x="185" y="400" width="110" height="180" rx="44" fill="${body}" stroke="#000" stroke-opacity=".15" stroke-width="4"/><rect x="505" y="400" width="110" height="180" rx="44" fill="${body}" stroke="#000" stroke-opacity=".15" stroke-width="4"/>`,
  smartwatch: (p, body) => `<rect x="330" y="110" width="140" height="160" rx="30" fill="#6b7280"/><rect x="330" y="530" width="140" height="160" rx="30" fill="#6b7280"/>` +
    (/galaxy/i.test(p.title) ? `<circle cx="400" cy="400" r="150" fill="${body}"/><circle cx="400" cy="400" r="122" fill="#0d111c"/><circle cx="400" cy="400" r="110" fill="url(#screen)"/>`
      : `<rect x="270" y="250" width="260" height="300" rx="70" fill="${body}"/><rect x="292" y="272" width="216" height="256" rx="54" fill="#0d111c"/><rect x="304" y="284" width="192" height="232" rx="46" fill="url(#screen)"/>`),
  stylus: (p, body) => `<g transform="rotate(-35 400 400)"><rect x="380" y="130" width="40" height="500" rx="18" fill="${body}"/><path d="M380 630 L400 690 L420 630 Z" fill="${body}"/><rect x="380" y="130" width="40" height="40" rx="14" fill="#000" opacity=".12"/></g>`,
  keyboard: (p, body) => `<rect x="130" y="300" width="540" height="300" rx="26" fill="${body}"/>` +
    Array.from({ length: 4 }, (_, r) => Array.from({ length: 10 }, (_, c) => `<rect x="${158 + c * 49}" y="${325 + r * 46}" width="40" height="36" rx="7" fill="#000" opacity=".2"/>`).join('')).join('') +
    `<rect x="300" y="515" width="200" height="60" rx="10" fill="#000" opacity=".12"/>`,
  'power-bank': (p, body) => `<rect x="280" y="170" width="240" height="460" rx="44" fill="${body}"/><rect x="370" y="590" width="60" height="18" rx="9" fill="#111827" opacity=".7"/>` +
    [0, 1, 2, 3].map((i) => `<circle cx="${350 + i * 33}" cy="230" r="8" fill="#ffc400"/>`).join(''),
  case: (p, body) => `<rect x="262" y="122" width="276" height="556" rx="48" fill="none" stroke="${body}" stroke-width="22"/><rect x="262" y="122" width="276" height="556" rx="48" fill="${body}" opacity=".35"/>` +
    `<rect x="286" y="146" width="110" height="110" rx="28" fill="#f5f6f8"/><circle cx="400" cy="420" r="70" fill="none" stroke="#111827" stroke-opacity=".2" stroke-width="8"/>`,
  'screen-protector': () => `<rect x="250" y="150" width="300" height="520" rx="40" fill="#cfe3f5" opacity=".7" stroke="#8fb3d6" stroke-width="6"/><path d="M300 200 L500 420" stroke="#ffffff" stroke-width="16" opacity=".7"/><path d="M300 270 L460 450" stroke="#ffffff" stroke-width="8" opacity=".6"/>`,
  charger: (p, body) => `<circle cx="400" cy="380" r="170" fill="${body}"/><circle cx="400" cy="380" r="120" fill="#000" opacity=".1"/><path d="M400 550 C400 640 520 620 560 690" stroke="${body}" stroke-width="20" fill="none" stroke-linecap="round"/>`,
  stand: (p, body) => `<rect x="300" y="600" width="200" height="40" rx="20" fill="${body}"/><rect x="385" y="380" width="30" height="230" rx="12" fill="${body}"/><circle cx="400" cy="330" r="110" fill="${body}"/><circle cx="400" cy="330" r="70" fill="#000" opacity=".12"/>`,
};

function svgFor(p) {
  const body = tone(p.colors);
  const draw = DRAW[p.type] ?? DRAW.smartphone;
  const tag = isLight(body) ? '#1f2937' : '#1f2937';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
<defs>
<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef0f4"/></linearGradient>
<linearGradient id="screen" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1f2937"/><stop offset=".55" stop-color="#334155"/><stop offset="1" stop-color="#ffc400" stop-opacity=".55"/></linearGradient>
<linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff" stop-opacity=".18"/><stop offset=".5" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#000000" stop-opacity=".08"/></linearGradient>
</defs>
<rect width="800" height="800" fill="url(#bg)"/>
<ellipse cx="400" cy="715" rx="230" ry="22" fill="#000" opacity=".07"/>
${draw(p, body)}
<rect x="24" y="740" width="150" height="36" rx="18" fill="#ffffff" stroke="#d1d5db"/>
<text x="99" y="764" font-family="Arial, Helvetica, sans-serif" font-size="17" text-anchor="middle" fill="${tag}">Illustration</text>
</svg>`;
}

async function exists(file) {
  try { await access(file); return true; } catch { return false; }
}

const catalog = JSON.parse(await readFile(path.join(root, 'src', 'data', 'electronics', 'catalog.json'), 'utf8'));
await mkdir(outDir, { recursive: true });
let written = 0;
for (const product of catalog.products) {
  const file = path.join(outDir, `${product.id}.webp`);
  if (!force && await exists(file)) continue;
  await sharp(Buffer.from(svgFor(product))).webp({ quality: 82, effort: 4 }).toFile(file);
  written += 1;
}
console.log(`illustrations written: ${written} (of ${catalog.products.length}) -> ${path.relative(root, outDir)}`);
