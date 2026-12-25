import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { LIFESTYLE_DEMO_STOCK, toLifestyleDocument } from '../../../scripts/catalog/lifestyle-lib.mjs';
import { isOfficialImageHost } from '../../../scripts/catalog/fetch-product-photos.mjs';
import { DE } from '@/lib/i18n/de';
import { translate } from '@/lib/i18n/translate';
import layoutSettings from '@/lib/layoutSettings';
import { MOST_SELLING_GROUPS, rankMostSelling } from '@/lib/most-selling';
import { ALL_SHOPS, LIFESTYLE_SHOPS, MENU_SHOPS } from '@/lib/storefront';

const root = path.resolve(__dirname, '..', '..', '..');
const read = (file: string) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
type Item = { id: string; shop: string; categories: string[]; sizes: string[]; title: string };
const data = read('src/data/lifestyle/catalog.json');
const items = data.products as Item[];
const photos = read('src/data/lifestyle/photos.json').products as Record<string, { image: string; sourcePage: string; sourceImage: string; extra?: string[] }>;
const docs = items.map((item) => toLifestyleDocument(item, data, photos[item.id]));
const menu = read('src/data/categories.json').categories as Record<string, { name: string; search_link: string }[]>;

describe('Lifestyle catalogue', () => {
  it('has unique ids, a picture, German texts and an honest demo note for every product', () => {
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    for (const { originalId, set, setOnInsert } of docs) {
      for (const image of set.image) expect(existsSync(path.join(root, 'public', image)), image).toBe(true);
      expect(set.titleDe && set.descriptionDe, originalId).toBeTruthy();
      expect(set.description).toContain('demonstration values');
      expect(set).toMatchObject({ isDemoPrice: true, isDemoStock: true, imageIsIllustration: !photos[originalId.slice(5)] });
      expect(setOnInsert).toEqual({ originalId, amount: LIFESTYLE_DEMO_STOCK, sales: 0, rating: 0 });
      expect(set).not.toHaveProperty('amount');
    }
  });

  it('only uses photos from official hosts and says so in the description', () => {
    for (const [id, photo] of Object.entries(photos)) {
      expect(isOfficialImageHost(photo.sourceImage), id).toBe(true);
      const doc = docs.find((d) => d.originalId === `life-${id}`)!;
      expect(doc.set.image).toEqual([photo.image, ...(photo.extra ?? [])]);
      expect(doc.set.description).toContain('official photo');
    }
  });

  it('refuses a product without a price', () => {
    expect(() => toLifestyleDocument({ ...items[0], demoPrice: 0 }, data, undefined)).toThrow(/price/);
  });

  it('fills every sidebar category of the new shops', () => {
    for (const { slug } of LIFESTYLE_SHOPS) {
      expect(layoutSettings, slug).toHaveProperty(slug);
      for (const { search_link } of menu[slug]) {
        const [, , shop, category] = search_link.split('/');
        if (shop === 'gadgets') continue; // other catalogue
        const found = items.some((i) => i.shop === shop && (!category || i.categories.includes(category)));
        expect(found, search_link).toBe(true);
      }
    }
  });

  it('lists every shop except Gadgets once in the menu', () => {
    expect(MENU_SHOPS.map((s) => s.slug).sort()).toEqual(
      ALL_SHOPS.map((s) => s.slug).filter((slug) => slug !== 'gadgets').sort()
    );
  });
});

describe('Most selling products', () => {
  const products = docs.map((d) => ({ originalId: d.originalId, shop_category: d.set.shop_category }));

  it('only picks products that exist', () => {
    const known = new Set([
      ...docs.map((d) => d.originalId),
      ...read('src/data/electronics/catalog.json').products.map((p: { id: string }) => `elec-${p.id}`),
    ]);
    for (const pick of MOST_SELLING_GROUPS.flatMap((g) => [...g.picks])) expect(known.has(pick), pick).toBe(true);
  });

  it('puts real sales first, then the picks in order', () => {
    const groups = rankMostSelling(products, new Map([['life-sports-socks', 3], ['life-ysl-libre', 9]]));
    expect(groups.all.slice(0, 2).map((p) => p.originalId)).toEqual(['life-ysl-libre', 'life-sports-socks']);
    expect(groups.shoes[0].originalId).toBe('life-sports-socks');
    expect(groups.shoes[1].originalId).toBe('life-mens-running-shoes');
    expect(groups.all).toHaveLength(8);
  });
});

describe('German translation', () => {
  it('translates known text, fills placeholders and leaves unknown text alone', () => {
    expect(translate('de', 'Remove order')).toBe(DE.get('Remove order'));
    expect(translate('de', 'Order #{id}', { id: 'abc' })).toContain('abc');
    expect(translate('de', 'No such text')).toBe('No such text');
    expect(translate('en', 'Remove order')).toBe('Remove order');
  });

  it('has every text used in the code', () => {
    const missing: string[] = [];
    const walk = (dir: string): string[] =>

      readdirSync(dir, { withFileTypes: true })
        .flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
    for (const file of walk(path.join(root, 'src')).filter((f) => f.endsWith('.tsx'))) {
      for (const match of readFileSync(file, 'utf8').matchAll(/\bt\(\s*("(?:[^"\\]|\\.)*")/g)) {
        const text = JSON.parse(match[1]) as string;
        if (!DE.has(text)) missing.push(`${path.basename(file)}: ${text}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
