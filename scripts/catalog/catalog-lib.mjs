// Pure helpers for the Mobiles & Electronics catalogue import.
// No I/O here, so every rule is unit-testable (tests/unit/catalog).

import { z } from 'zod';

export const SHOP_SLUG = 'mobile-electronics';
export const CATALOG_SOURCE = 'easyshop-electronics';
export const ORIGINAL_ID_PREFIX = 'elec-';
export const DEFAULT_DEMO_STOCK = 25;

export const GROUPS = [
  'samsung-smartphones',
  'android-smartphones',
  'apple-iphones',
  'samsung-tablets',
  'apple-ipads',
  'mobile-accessories',
];

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const text = z.string().trim().min(1).max(600);
const officialUrl = z.string().url().refine(
  (value) => value.startsWith('https://'),
  { message: 'Sources must be https URLs' },
);

export const catalogProductSchema = z.object({
  id: slug.max(90),
  title: text.max(160),
  brand: text.max(40),
  model: text.max(80).nullable().optional(),
  group: z.enum(GROUPS),
  series: slug.max(60),
  extraSeries: z.array(slug.max(60)).max(5).optional(),
  type: slug.max(40),
  form: slug.max(40).optional(),
  colors: z.array(text.max(60)).max(30),
  storage: z.array(z.string().regex(/^\d+ (GB|TB)$/)).max(10),
  ram: text.nullable().optional(),
  display: text.nullable().optional(),
  processor: text.nullable().optional(),
  camera: text.nullable().optional(),
  battery: text.nullable().optional(),
  connectivity: text.nullable().optional(),
  os: text.nullable().optional(),
  screen: z.number().positive().max(40).nullable().optional(),
  compat: text.nullable().optional(),
  year: z.number().int().min(2015).max(2100).nullable().optional(),
  demoPrice: z.number().positive().max(100000),
  officialPriceEUR: z.number().positive().max(100000).nullable().optional(),
  sources: z.array(officialUrl).min(1).max(10),
  note: text.optional(),
}).strict();

export const catalogSchema = z.object({
  catalogVersion: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  verifiedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  currencyNote: text,
  imageNote: text,
  products: z.array(z.unknown()).min(1).max(1000),
}).strict();

/** "128 GB" / "1 TB" -> gigabytes. */
export function storageToGb(value) {
  const match = /^(\d+) (GB|TB)$/.exec(value);
  if (!match) return null;
  return Number(match[1]) * (match[2] === 'TB' ? 1024 : 1);
}

/** Every "<n> GB" in an official RAM statement, e.g. "12 GB (256 GB), 16 GB (1 TB)". */
export function ramToGb(ram) {
  if (!ram) return [];
  // Only numbers directly before "GB" that are not inside a storage parenthesis.
  const outside = ram.replace(/\([^)]*\)/g, ' ');
  const values = [...outside.matchAll(/(\d+)\s*GB/g)].map((m) => Number(m[1]));
  return [...new Set(values)].sort((a, b) => a - b);
}

/** Map the stated OS to a filter family. Returns undefined when not stated. */
export function osFamily(os) {
  if (!os) return undefined;
  if (/^iPadOS/i.test(os)) return 'iPadOS';
  if (/^iOS/i.test(os)) return 'iOS';
  if (/^watchOS/i.test(os)) return 'watchOS';
  if (/^Wear OS/i.test(os)) return 'Wear OS';
  // Nothing OS is Nothing's Android distribution; One UI and OxygenOS are Android skins.
  if (/^(Android|Nothing OS)/i.test(os)) return 'Android';
  return undefined;
}

const CONNECTIVITY_RULES = [
  ['5G', /\b5G\b/],
  ['Wi-Fi 7', /Wi-Fi 7/],
  ['Wi-Fi 6E', /Wi-Fi 6E/],
  ['Wi-Fi 6', /Wi-Fi 6(?!E)/],
  ['Bluetooth', /Bluetooth/i],
  ['NFC', /\bNFC\b/],
  ['UWB', /\bUWB\b/],
  ['USB-C', /USB-C/],
  ['MagSafe', /MagSafe/],
  ['Qi2', /\bQi2\b/],
  ['eSIM', /eSIM/],
  ['GPS', /\bGPS\b/],
  ['Satellite', /satellite/i],
];

/** Filterable connectivity tags found verbatim in the official connectivity text. */
export function connectivityTags(connectivity) {
  if (!connectivity) return [];
  return CONNECTIVITY_RULES
    .filter(([, pattern]) => pattern.test(connectivity))
    .map(([tag]) => tag);
}

function describe(product) {
  const parts = [`${product.title} by ${product.brand}.`];
  if (product.display) parts.push(`Display: ${product.display}.`);
  if (product.processor) parts.push(`Processor: ${product.processor}.`);
  if (product.compat) parts.push(`Compatible with: ${product.compat}.`);
  parts.push('Demonstration price and stock; specifications from the official manufacturer page listed under Sources.');
  return parts.join(' ').slice(0, 2000);
}

const definedOnly = (object) =>
  Object.fromEntries(
    Object.entries(object).filter(([, value]) =>
      value !== undefined && value !== null &&
      !(typeof value === 'string' && value === '') &&
      !(typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === 0)),
  );

/**
 * Catalogue record -> { originalId, set, setOnInsert }.
 * `set` holds catalogue-managed fields (refreshed on every import).
 * `setOnInsert` holds store-managed fields (stock, sales, rating) that an
 * update must never overwrite.
 */
export function toProductDocument(product, meta) {
  // A verified manufacturer photo (photos.json) replaces the illustration.
  const photo = meta.photos?.[product.id];
  const categories = [
    SHOP_SLUG,
    product.group,
    product.series,
    ...(product.extraSeries ?? []),
  ];

  const specs = definedOnly({
    display: product.display,
    processor: product.processor,
    camera: product.camera,
    battery: product.battery,
    connectivity: product.connectivity,
    os: product.os,
    ram: product.ram,
    compatibility: product.compat,
    form: product.form,
  });

  const set = definedOnly({
    title: product.title,
    description: describe(product),
    price: product.demoPrice,
    categories: [...new Set(categories)],
    image: [photo?.image ?? `/electronics/${product.id}.webp`],
    shop_category: SHOP_SLUG,
    unit_of_measure: 'piece',
    colors: product.colors,
    sizes: product.storage,
    brand: product.brand,
    model: product.model ?? undefined,
    productType: product.type,
    specs,
    storageOptions: product.storage,
    storageGb: product.storage.map(storageToGb).filter((v) => v !== null),
    ramGb: ramToGb(product.ram),
    screenInches: product.screen ?? undefined,
    osFamily: osFamily(product.os),
    connectivityTags: connectivityTags(product.connectivity),
    releaseYear: product.year ?? undefined,
    sources: product.sources,
    verifiedAt: meta.verifiedAt,
    officialPriceEUR: product.officialPriceEUR ?? undefined,
    isDemoPrice: true,
    isDemoStock: true,
    imageIsIllustration: !photo,
    imageSource: photo?.sourcePage,
    catalogSource: CATALOG_SOURCE,
    catalogVersion: meta.catalogVersion,
    catalogNote: product.note,
  });

  return {
    originalId: `${ORIGINAL_ID_PREFIX}${product.id}`,
    set,
    setOnInsert: {
      originalId: `${ORIGINAL_ID_PREFIX}${product.id}`,
      amount: DEFAULT_DEMO_STOCK,
      sales: 0,
      rating: 0,
    },
  };
}

/** Validate the whole catalogue: schema errors, duplicate ids and duplicate titles. */
export function validateCatalog(raw) {
  const errors = [];
  const header = catalogSchema.safeParse(raw);
  if (!header.success) {
    return {
      ok: false,
      errors: header.error.issues.map((i) => `catalog.${i.path.join('.')}: ${i.message}`),
      products: [],
    };
  }

  const products = [];
  const ids = new Set();
  const titles = new Set();

  header.data.products.forEach((entry, index) => {
    const parsed = catalogProductSchema.safeParse(entry);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        errors.push(`products[${index}].${issue.path.join('.')}: ${issue.message}`);
      }
      return;
    }
    const product = parsed.data;
    if (ids.has(product.id)) {
      errors.push(`products[${index}]: duplicate id "${product.id}"`);
      return;
    }
    const titleKey = product.title.toLowerCase();
    if (titles.has(titleKey)) {
      errors.push(`products[${index}]: duplicate title "${product.title}"`);
      return;
    }
    ids.add(product.id);
    titles.add(titleKey);
    products.push(product);
  });

  return { ok: errors.length === 0, errors, products, meta: header.data };
}

/** True when the URI targets a cloud database the local import must never touch. */
export function isForbiddenTarget(uri) {
  let host = '';
  try {
    host = new URL(uri.replace(/^mongodb(\+srv)?:/, 'http:')).hostname.toLowerCase();
  } catch {
    return true;
  }
  return /(\.azure\.com|\.cosmos\.|cosmos\.azure|mongocluster\.cosmos|\.mongodb\.net)$/.test(host) ||
    /azure|cosmos/.test(host);
}

/** URI with any credentials removed, safe for logs and reports. */
export function redactUri(uri) {
  return uri.replace(/\/\/[^@/]*@/, '//***:***@').replace(/([?&](password|authSource)=)[^&]*/gi, '$1***');
}

/** Compare an existing document's managed fields with the planned ones. */
export function diffManagedFields(existing, set) {
  if (!existing) return null;
  const changed = [];
  for (const [key, value] of Object.entries(set)) {
    if (JSON.stringify(existing[key] ?? null) !== JSON.stringify(value)) {
      changed.push(key);
    }
  }
  return changed;
}
