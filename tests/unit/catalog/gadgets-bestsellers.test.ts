import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import {
  GADGETS_SHOP,
  GADGETS_SOURCE,
  GADGET_SUBCATEGORIES,
  resolveGadget,
  toGadgetDocument,
} from '../../../scripts/catalog/gadgets-lib.mjs';
import { isOfficialImageHost } from '../../../scripts/catalog/fetch-product-photos.mjs';

const root = path.resolve(__dirname, '..', '..', '..');
const read = (file: string) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));

const data = read('src/data/gadgets/bestsellers.json');
const context = {
  electronics: read('src/data/electronics/catalog.json').products,
  electronicsPhotos: read('src/data/electronics/photos.json').products,
  gadgetPhotos: read('src/data/gadgets/photos.json').products,
};
const meta = { catalogVersion: data.catalogVersion, verifiedAt: data.verifiedAt };
type Item = { id: string; subcategory: string; reuse?: string };
const items = data.products as Item[];
const resolved = items.map((item) => resolveGadget(item, context));

describe('Gadget best sellers', () => {
  it('has unique ids and at least one product in every listed subcategory except where none was verifiable', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    const covered = new Set(items.map((i) => i.subcategory));
    for (const sub of GADGET_SUBCATEGORIES) expect(covered.has(sub)).toBe(true);
  });

  it('uses an existing manufacturer photo from an official host for every product', () => {
    const photos = { ...context.electronicsPhotos, ...context.gadgetPhotos } as Record<string, { sourceImage: string }>;
    for (const g of resolved) {
      expect(existsSync(path.join(root, 'public', g.image))).toBe(true);
      expect(g.imageSource.startsWith('https://')).toBe(true);
    }
    for (const item of items) {
      const photo = photos[item.reuse ?? item.id];
      expect(isOfficialImageHost(photo.sourceImage)).toBe(true);
    }
  });

  it('cites https official sources and a positive demo price', () => {
    for (const g of resolved) {
      expect(g.sources.length).toBeGreaterThan(0);
      for (const url of g.sources) expect(url.startsWith('https://')).toBe(true);
      expect(g.demoPrice).toBeGreaterThan(0);
    }
  });

  it('reuses verified electronics data instead of duplicating it', () => {
    const iphone = resolved.find((g) => g.id === 'apple-iphone-17')!;
    const source = context.electronics.find((p: { id: string }) => p.id === 'apple-iphone-17');
    expect(iphone.title).toBe(source.title);
    expect(iphone.demoPrice).toBe(source.demoPrice);
    expect(iphone.sources).toEqual(source.sources);
    expect(iphone.image).toBe('/electronics/photos/apple-iphone-17.webp');
  });

  it('maps to gadget documents that can be added to the cart directly', () => {
    const doc = toGadgetDocument(resolved[0], meta);
    expect(doc.originalId).toBe(`gadget-${resolved[0].id}`);
    expect(doc.set.shop_category).toBe(GADGETS_SHOP);
    expect(doc.set.categories).toEqual([GADGETS_SHOP, resolved[0].subcategory]);
    expect(doc.set.colors).toEqual([]);
    expect(doc.set.sizes).toEqual([]);
    expect(doc.set.isDemoPrice).toBe(true);
    expect(doc.set.imageIsIllustration).toBe(false);
    expect(doc.set.catalogSource).toBe(GADGETS_SOURCE);
    expect(doc.set.description).toContain('demonstration values');
    expect(doc.set).not.toHaveProperty('amount');
    expect(doc.setOnInsert).toMatchObject({ amount: 25, sales: 0, rating: 0 });
  });

  it('rejects unknown subcategories and missing photos', () => {
    expect(() => resolveGadget({ id: 'x', subcategory: 'toasters' }, context)).toThrow(/subcategory/);
    expect(() =>
      resolveGadget({ id: 'no-photo', subcategory: 'laptops', sources: ['https://example.com'], demoPrice: 1 } as Item, context),
    ).toThrow(/photo/);
  });
});
