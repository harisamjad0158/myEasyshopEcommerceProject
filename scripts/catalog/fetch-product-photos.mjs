#!/usr/bin/env node
// Downloads the manufacturer product photo for each electronics product.
//
//   node scripts/catalog/fetch-product-photos.mjs [--only id,id] [--force]
//   node scripts/catalog/fetch-product-photos.mjs --set gadgets      # gadget best sellers
//
// For each product in src/data/electronics/photo-sources.json the official page
// is read once and its declared product image is taken, in this order: a
// pinned "image" URL, the JSON-LD Product image, og:image. Only images hosted
// by the manufacturer are accepted, generic logos are skipped, and a page that
// refuses the request (403/429 etc.) is reported and left alone: no retries
// with other identities, no bypassing. Results:
//   public/electronics/photos/<id>.webp          (max 900 px, white background)
//   src/data/electronics/photos.json             (source page + image per id)
// Products without a usable photo keep their illustration.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SETS = {
  electronics: {
    sources: path.join(root, 'src', 'data', 'electronics', 'photo-sources.json'),
    manifest: path.join(root, 'src', 'data', 'electronics', 'photos.json'),
    outDir: path.join(root, 'public', 'electronics', 'photos'),
    publicPrefix: '/electronics/photos',
  },
  gadgets: {
    sources: path.join(root, 'src', 'data', 'gadgets', 'bestsellers.json'),
    manifest: path.join(root, 'src', 'data', 'gadgets', 'photos.json'),
    outDir: path.join(root, 'public', 'gadgets', 'photos'),
    publicPrefix: '/gadgets/photos',
  },
  lifestyle: {
    sources: path.join(root, 'src', 'data', 'lifestyle', 'photo-sources.json'),
    manifest: path.join(root, 'src', 'data', 'lifestyle', 'photos.json'),
    outDir: path.join(root, 'public', 'lifestyle', 'photos'),
    publicPrefix: '/lifestyle/photos',
  },
};

/** photo-sources.json maps id -> {page}; bestsellers.json lists products with a `photo`. */
function photoEntries(raw) {
  if (Array.isArray(raw.products)) {
    return Object.fromEntries(raw.products.filter((p) => p.photo).map((p) => [p.id, p.photo]));
  }
  return raw.products;
}
const UA = 'Mozilla/5.0 (compatible; EasyShopCatalogCheck/1.0; product image reference)';
const MAX_BYTES = 15 * 1024 * 1024;

export const OFFICIAL_IMAGE_HOSTS = [
  'apple.com',
  'cdn-apple.com',
  'samsung.com',
  'googleusercontent.com',
  'storage.googleapis.com',
  'oneplus.com',
  'cdn.shopify.com', // Nothing's official store (de.nothing.tech) is served from Shopify
  'static.pub', // Motorola/Lenovo product CDN
  'playstation.com',
  'xboxservices.com',
  'tp-link.com',
  'canon.de',
  'canon.co.uk',
  'logitech.com',
  'creative.com',
  'jbl.com',
  'epson.eu',
  'epson.de',
  'dior.com',
  'chanel.com',
  'yslbeauty.de',
  'lancome.de',
  'armanibeauty.de',
  'prada-beauty.com',
  'hugoboss.com',
  'calvinklein.de',
];

/** Shared CDNs: only the manufacturer's own account (host + path prefix). */
export const OFFICIAL_IMAGE_PATHS = [
  ['sony.scene7.com', '/is/image/sonyglobalsolutions/'],
  ['cdn.media.amplience.net', '/i/canon/'],
];

export function isOfficialImageHost(url) {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== 'https:') return false;
    return (
      OFFICIAL_IMAGE_HOSTS.some((h) => hostname === h || hostname.endsWith(`.${h}`)) ||
      OFFICIAL_IMAGE_PATHS.some(([h, prefix]) => hostname === h && pathname.startsWith(prefix))
    );
  } catch {
    return false;
  }
}

const decode = (s) => s.replace(/&amp;/g, '&');
const absolute = (u, base) => decode(u.startsWith('//') ? `https:${u}` : new URL(u, base).href);
const isGeneric = (u) => /logo|favicon|sprite|placeholder/i.test(u);

export function pickImage(html, pageUrl) {
  const candidates = [];
  for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    const img = m[1].match(/"image"\s*:\s*(?:\[\s*)?"([^"]+)"/);
    if (img) candidates.push({ via: 'json-ld', url: absolute(img[1], pageUrl) });
  }
  const og =
    html.match(/<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)/i)?.[1] ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)?.[1];
  if (og) candidates.push({ via: 'og:image', url: absolute(og, pageUrl) });
  return candidates.find((c) => !isGeneric(c.url) && isOfficialImageHost(c.url)) ?? null;
}

/** Ask the image CDN for a large rendition where it supports it. */
function sized(url) {
  const u = new URL(url);
  if (u.hostname.endsWith('cdn-apple.com')) {
    u.search = '?wid=1200&hei=1200&fmt=png-alpha';
  } else if (u.hostname === 'images.samsung.com' && u.pathname.startsWith('/is/image/')) {
    u.search = '?$730_584_PNG$';
  } else if (u.hostname === 'sony.scene7.com') {
    u.search = '?$S7Product$&wid=1200&hei=1200&fmt=png-alpha';
  } else if (u.hostname.endsWith('googleusercontent.com')) {
    u.pathname = u.pathname.replace(/=[^/]*$/, '');
    return `${u.href}=w1200`;
  }
  return u.href;
}

async function get(url, accept) {
  const res = await fetch(url, {
    headers: { 'User-Agent': UA, Accept: accept },
    redirect: 'follow',
    signal: AbortSignal.timeout(30_000),
  });
  return res;
}

async function savePhoto(url, file, fit = 'contain') {
  const accept = 'image/avif,image/webp,image/png,image/jpeg';
  let imageRes = await get(sized(url), accept);
  // The CDN may not know the size preset: fall back to the declared URL.
  if (!imageRes.ok) imageRes = await get(url, accept);
  if (!imageRes.ok) throw new Error(`image refused: HTTP ${imageRes.status}`);
  const bytes = Buffer.from(await imageRes.arrayBuffer());
  if (bytes.length > MAX_BYTES) throw new Error('image too large');
  const meta = await sharp(bytes).metadata();
  if (!meta.width || meta.width < 250) throw new Error(`image too small (${meta.width ?? '?'} px)`);
  await sharp(bytes)
    .resize(900, 900, { fit, background: '#ffffff', withoutEnlargement: true })
    .flatten({ background: '#ffffff' })
    .webp({ quality: 82 })
    .toFile(file);
}

async function main() {
  const argv = process.argv.slice(2);
  const only = argv.includes('--only') ? new Set(argv[argv.indexOf('--only') + 1].split(',')) : null;
  const force = argv.includes('--force');
  const setName = argv.includes('--set') ? argv[argv.indexOf('--set') + 1] : 'electronics';
  const set = SETS[setName];
  if (!set) throw new Error(`Unknown set: ${setName}`);
  const { manifest: MANIFEST, outDir: OUT_DIR, publicPrefix } = set;
  const products = photoEntries(JSON.parse(await readFile(set.sources, 'utf8')));
  let manifest = {};
  try {
    manifest = JSON.parse(await readFile(MANIFEST, 'utf8')).products ?? {};
  } catch {
    manifest = {};
  }
  await mkdir(OUT_DIR, { recursive: true });

  const pageCache = new Map();
  const report = { ok: [], skipped: [] };
  for (const [id, entry] of Object.entries(products)) {
    if (only && !only.has(id)) continue;
    if (entry.skip) {
      delete manifest[id];
      report.skipped.push(`${id}: ${entry.skip}`);
      continue;
    }
    if (manifest[id] && !force) {
      report.ok.push(`${id} (kept)`);
      continue;
    }
    try {
      let picked = entry.image ? { via: 'pinned', url: entry.image } : null;
      if (!picked) {
        let html = pageCache.get(entry.page);
        if (html === undefined) {
          const res = await get(entry.page, 'text/html');
          if (!res.ok) throw new Error(`page refused: HTTP ${res.status}`);
          html = await res.text();
          pageCache.set(entry.page, html);
          await new Promise((r) => setTimeout(r, 1200));
        }
        picked = pickImage(html, entry.page);
      }
      if (!picked) throw new Error('no official product image declared on the page');
      if (!isOfficialImageHost(picked.url)) throw new Error(`image host not official: ${new URL(picked.url).hostname}`);

      await savePhoto(picked.url, path.join(OUT_DIR, `${id}.webp`), entry.fit);
      // Further official views of the same product.
      const extra = [];
      for (const [i, url] of (entry.extra ?? []).entries()) {
        if (!isOfficialImageHost(url)) throw new Error(`image host not official: ${new URL(url).hostname}`);
        await savePhoto(url, path.join(OUT_DIR, `${id}-${i + 2}.webp`), entry.fit);
        extra.push(`${publicPrefix}/${id}-${i + 2}.webp`);
      }

      manifest[id] = {
        image: `${publicPrefix}/${id}.webp`,
        ...(extra.length ? { extra, sourceExtra: entry.extra } : {}),
        sourcePage: entry.page,
        sourceImage: picked.url,
        via: picked.via,
        fetchedAt: new Date().toISOString().slice(0, 10),
      };
      report.ok.push(`${id} <- ${picked.via}`);
      await new Promise((r) => setTimeout(r, 600));
    } catch (error) {
      report.skipped.push(`${id}: ${error.message}`);
    }
  }

  const sorted = Object.fromEntries(Object.entries(manifest).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(
    MANIFEST,
    `${JSON.stringify({ note: 'Manufacturer product photos (official pages). Products not listed use their EasyShop illustration.', products: sorted }, null, 2)}\n`,
  );
  console.log(`Photos: ${report.ok.length} ok, ${report.skipped.length} skipped`);
  for (const line of report.ok) console.log(`  [ OK ] ${line}`);
  for (const line of report.skipped) console.log(`  [SKIP] ${line}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  main().catch((error) => {
    console.error(`[FAIL] ${error.message}`);
    process.exitCode = 1;
  });
}
