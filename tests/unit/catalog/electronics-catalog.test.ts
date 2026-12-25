import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  CATALOG_SOURCE,
  DEFAULT_DEMO_STOCK,
  SHOP_SLUG,
  connectivityTags,
  diffManagedFields,
  isForbiddenTarget,
  osFamily,
  ramToGb,
  redactUri,
  storageToGb,
  toProductDocument,
  validateCatalog,
} from '../../../scripts/catalog/catalog-lib.mjs';
import {
  ELECTRONICS_GROUPS,
  ELECTRONICS_SLUG,
  FEATURED_ELECTRONICS_IDS,
  LATEST_SMARTPHONE_IDS,
} from '@/lib/electronics';

const root = path.resolve(__dirname, '..', '..', '..');
const catalog = JSON.parse(
  readFileSync(path.join(root, 'src/data/electronics/catalog.json'), 'utf8'),
);

const validProduct = {
  id: 'test-phone',
  title: 'Test Phone',
  brand: 'Testco',
  model: 'T-1',
  group: 'android-smartphones',
  series: 'google-pixel',
  type: 'smartphone',
  colors: ['Black'],
  storage: ['128 GB', '1 TB'],
  ram: '8 GB (128 GB), 12 GB (1 TB)',
  display: '6.3" OLED',
  processor: 'Chip',
  camera: null,
  battery: null,
  connectivity: '5G, Wi-Fi 7, Bluetooth 6, NFC, USB-C',
  os: 'Android 16',
  screen: 6.3,
  compat: null,
  year: 2025,
  demoPrice: 499,
  officialPriceEUR: null,
  sources: ['https://example.com/specs'],
};

const wrap = (products: unknown[]) => ({
  catalogVersion: '2026-12-22',
  verifiedAt: '2026-12-22',
  currencyNote: 'Demo prices.',
  imageNote: 'Illustrations.',
  products,
});

describe('Electronics catalogue file', () => {
  const result = validateCatalog(catalog);

  it('validates with no errors and at least 60 products', () => {
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.products.length).toBeGreaterThanOrEqual(60);
  });

  it('records official https sources for every product', () => {
    for (const product of result.products) {
      expect(product.sources.length).toBeGreaterThan(0);
      for (const url of product.sources) expect(url.startsWith('https://')).toBe(true);
    }
  });

  it('has an illustration file for every product', () => {
    for (const product of result.products) {
      expect(existsSync(path.join(root, 'public/electronics', `${product.id}.webp`))).toBe(true);
    }
  });

  it('lists only existing manufacturer photos from official https pages', async () => {
    const { isOfficialImageHost } = await import('../../../scripts/catalog/fetch-product-photos.mjs');
    const photos = JSON.parse(readFileSync(path.join(root, 'src/data/electronics/photos.json'), 'utf8')).products as Record<
      string,
      { image: string; sourcePage: string; sourceImage: string }
    >;
    const ids = new Set(result.products.map((p) => p.id));
    expect(Object.keys(photos).length).toBeGreaterThan(0);
    for (const [id, photo] of Object.entries(photos)) {
      expect(ids.has(id)).toBe(true);
      expect(photo.image).toBe(`/electronics/photos/${id}.webp`);
      expect(existsSync(path.join(root, 'public', photo.image))).toBe(true);
      expect(photo.sourcePage.startsWith('https://')).toBe(true);
      expect(isOfficialImageHost(photo.sourceImage)).toBe(true);
    }
  });

  it('only uses series that exist in the navigation taxonomy', () => {
    const known = new Set(
      ELECTRONICS_GROUPS.flatMap((g) => g.subcategories.map((s) => s.slug)),
    );
    for (const product of result.products) {
      expect(known.has(product.series)).toBe(true);
      for (const extra of product.extraSeries ?? []) expect(known.has(extra)).toBe(true);
    }
  });

  it('homepage editorial ids all exist in the catalogue', () => {
    const ids = new Set(result.products.map((p) => `elec-${p.id}`));
    for (const id of [...LATEST_SMARTPHONE_IDS, ...FEATURED_ELECTRONICS_IDS]) {
      expect(ids.has(id)).toBe(true);
    }
  });

  it('uses the same shop slug as the storefront', () => {
    expect(SHOP_SLUG).toBe(ELECTRONICS_SLUG);
  });
});

describe('Catalogue validation', () => {
  it('accepts a valid record', () => {
    expect(validateCatalog(wrap([validProduct])).ok).toBe(true);
  });

  it('rejects duplicate ids', () => {
    const result = validateCatalog(wrap([validProduct, { ...validProduct, title: 'Other' }]));
    expect(result.ok).toBe(false);
    expect(result.errors.join()).toMatch(/duplicate id/);
  });

  it('rejects duplicate titles (case-insensitive)', () => {
    const result = validateCatalog(
      wrap([validProduct, { ...validProduct, id: 'other', title: 'TEST PHONE' }]),
    );
    expect(result.ok).toBe(false);
    expect(result.errors.join()).toMatch(/duplicate title/);
  });

  it.each([
    ['missing sources', { sources: [] }],
    ['http source', { sources: ['http://example.com'] }],
    ['negative price', { demoPrice: -1 }],
    ['unknown group', { group: 'laptops' }],
    ['bad storage format', { storage: ['128GB'] }],
    ['bad slug', { id: 'Bad Id' }],
    ['unknown field', { rating: 5 }],
  ])('rejects %s', (_label, patch) => {
    expect(validateCatalog(wrap([{ ...validProduct, ...patch }])).ok).toBe(false);
  });

  it('rejects a malformed catalogue header', () => {
    expect(validateCatalog({ products: [] }).ok).toBe(false);
  });
});

describe('Derived filter fields', () => {
  it('converts storage to gigabytes', () => {
    expect(storageToGb('128 GB')).toBe(128);
    expect(storageToGb('2 TB')).toBe(2048);
    expect(storageToGb('lots')).toBeNull();
  });

  it('reads RAM values but ignores storage in parentheses', () => {
    expect(ramToGb('12 GB (256 GB), 16 GB (1 TB)')).toEqual([12, 16]);
    expect(ramToGb('12 GB, up to 16 GB')).toEqual([12, 16]);
    expect(ramToGb(null)).toEqual([]);
  });

  it('maps stated operating systems to families and leaves unknowns empty', () => {
    expect(osFamily('iOS 27')).toBe('iOS');
    expect(osFamily('iPadOS')).toBe('iPadOS');
    expect(osFamily('Android 17, One UI 9')).toBe('Android');
    expect(osFamily('Nothing OS')).toBe('Android');
    expect(osFamily('Wear OS')).toBe('Wear OS');
    expect(osFamily(null)).toBeUndefined();
    expect(osFamily('Something else')).toBeUndefined();
  });

  it('only tags connectivity found in the official text', () => {
    expect(connectivityTags('5G, Wi-Fi 6E, Bluetooth 5.3, USB-C')).toEqual([
      '5G',
      'Wi-Fi 6E',
      'Bluetooth',
      'USB-C',
    ]);
    expect(connectivityTags('Wi-Fi 6')).toEqual(['Wi-Fi 6']);
    expect(connectivityTags(null)).toEqual([]);
  });
});

describe('Product document mapping', () => {
  const meta = { catalogVersion: '2026-12-22', verifiedAt: '2026-12-22' };
  const doc = toProductDocument(validProduct, meta);

  it('uses a prefixed originalId and the electronics shop', () => {
    expect(doc.originalId).toBe('elec-test-phone');
    expect(doc.set.shop_category).toBe(SHOP_SLUG);
    expect(doc.set.categories).toEqual([SHOP_SLUG, 'android-smartphones', 'google-pixel']);
  });

  it('marks price, stock and image as demo / illustration and keeps sources', () => {
    expect(doc.set.isDemoPrice).toBe(true);
    expect(doc.set.isDemoStock).toBe(true);
    expect(doc.set.imageIsIllustration).toBe(true);
    expect(doc.set.sources).toEqual(validProduct.sources);
    expect(doc.set.catalogSource).toBe(CATALOG_SOURCE);
  });

  it('uses a verified manufacturer photo when one is listed', () => {
    const withPhoto = toProductDocument(validProduct, {
      ...meta,
      photos: {
        [validProduct.id]: {
          image: `/electronics/photos/${validProduct.id}.webp`,
          sourcePage: 'https://store.google.com/de/product/pixel_10',
        },
      },
    });
    expect(withPhoto.set.image).toEqual([`/electronics/photos/${validProduct.id}.webp`]);
    expect(withPhoto.set.imageIsIllustration).toBe(false);
    expect(withPhoto.set.imageSource).toBe('https://store.google.com/de/product/pixel_10');
    expect(doc.set.image).toEqual([`/electronics/${validProduct.id}.webp`]);
    expect(doc.set).not.toHaveProperty('imageSource');
  });

  it('never puts stock, sales or rating in the update set', () => {
    expect(doc.set).not.toHaveProperty('amount');
    expect(doc.set).not.toHaveProperty('sales');
    expect(doc.set).not.toHaveProperty('rating');
    expect(doc.setOnInsert).toMatchObject({ amount: DEFAULT_DEMO_STOCK, sales: 0, rating: 0 });
  });

  it('omits fields the source did not state', () => {
    expect(doc.set.specs).not.toHaveProperty('camera');
    expect(doc.set).not.toHaveProperty('officialPriceEUR');
  });

  it('detects changed managed fields and unchanged documents', () => {
    expect(diffManagedFields(null, doc.set)).toBeNull();
    expect(diffManagedFields({ ...doc.set }, doc.set)).toEqual([]);
    expect(diffManagedFields({ ...doc.set, price: 1 }, doc.set)).toEqual(['price']);
  });
});

describe('Import safety guards', () => {
  it.each([
    'mongodb+srv://u:p@cluster0.abcde.mongodb.net/easyshop',
    'mongodb://u:p@x.mongocluster.cosmos.azure.com:10255/?ssl=true',
    'mongodb://u:p@account.mongo.cosmos.azure.com:10255/db',
    'not a uri',
  ])('refuses cloud or invalid targets: %s', (uri) => {
    expect(isForbiddenTarget(uri)).toBe(true);
  });

  it.each([
    'mongodb://127.0.0.1:27017/easyshop',
    'mongodb://user:pass@mongodb:27017/easyshop?authSource=admin',
  ])('allows local targets: %s', (uri) => {
    expect(isForbiddenTarget(uri)).toBe(false);
  });

  it('redacts credentials from URIs', () => {
    const redacted = redactUri('mongodb://admin:s3cret@mongodb:27017/easyshop');
    expect(redacted).not.toContain('s3cret');
    expect(redacted).not.toContain('admin:');
    expect(redacted).toContain('mongodb:27017/easyshop');
  });
});
