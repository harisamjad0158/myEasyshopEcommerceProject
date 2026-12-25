import { describe, expect, it } from 'vitest';

import reducer, {
  clearCompare,
  initialCompareState,
  removeFromCompare,
  toCompareItem,
  toggleCompare,
} from '@/lib/features/compare/compareSlice';
import {
  COMPARE_LIMIT,
  ELECTRONICS_GROUPS,
  compareFamily,
  electronicsCategoryLabel,
  electronicsHref,
  isElectronicsCategory,
} from '@/lib/electronics';
import { STOREFRONT_SHOPS, shopLabel } from '@/lib/storefront';
import { priceFilterLabel } from '@/components/filters/price-label';
import { apiErrorMessage } from '@/lib/api/error-message';

const phone = (id: string) => toCompareItem({ _id: id, title: `Phone ${id}`, image: [`/p/${id}.webp`], productType: 'smartphone' });
const tablet = toCompareItem({ _id: 't1', title: 'Tablet', productType: 'tablet' });

describe('Compare list', () => {
  const empty = { items: [], notice: null };

  it('adds and removes products', () => {
    let state = reducer(empty, toggleCompare(phone('a')));
    expect(state.items.map((i) => i._id)).toEqual(['a']);
    state = reducer(state, toggleCompare(phone('a')));
    expect(state.items).toEqual([]);
  });

  it(`limits the list to ${COMPARE_LIMIT} products`, () => {
    let state = empty as ReturnType<typeof reducer>;
    for (const id of ['a', 'b', 'c', 'd', 'e']) state = reducer(state, toggleCompare(phone(id)));
    expect(state.items).toHaveLength(COMPARE_LIMIT);
    expect(state.notice).toMatch(/up to 4/);
  });

  it('refuses incompatible product types', () => {
    let state = reducer(empty, toggleCompare(phone('a')));
    state = reducer(state, toggleCompare(tablet));
    expect(state.items.map((i) => i._id)).toEqual(['a']);
    expect(state.notice).toMatch(/similar products/);
  });

  it('removes one product and clears the list', () => {
    let state = reducer(empty, toggleCompare(phone('a')));
    state = reducer(state, toggleCompare(phone('b')));
    state = reducer(state, removeFromCompare('a'));
    expect(state.items.map((i) => i._id)).toEqual(['b']);
    expect(reducer(state, clearCompare()).items).toEqual([]);
  });

  it('groups product types into compatible families', () => {
    expect(compareFamily('earbuds')).toBe(compareFamily('headphones'));
    expect(compareFamily('smartphone')).not.toBe(compareFamily('tablet'));
    expect(compareFamily('case')).toBe('accessory:case');
    expect(compareFamily(undefined)).toBe('other');
  });

  it('starts empty on the server (no window)', () => {
    expect(initialCompareState()).toEqual({ items: [], notice: null });
  });
});

describe('Electronics taxonomy', () => {
  it('covers every requested group and subcategory', () => {
    expect(ELECTRONICS_GROUPS.map((g) => g.label)).toEqual([
      'Samsung Smartphones',
      'Other Android Phones',
      'Apple iPhones',
      'Samsung Tablets',
      'Apple iPads',
      'Mobile Accessories',
    ]);
    const subs = ELECTRONICS_GROUPS.flatMap((g) => g.subcategories.map((s) => s.slug));
    for (const slug of ['galaxy-z-fold', 'google-pixel', 'xiaomi', 'iphone-pro-max', 'galaxy-tab-fe', 'ipad-mini', 'apple-pencil', 's-pen', 'cables', 'phone-stands']) {
      expect(subs).toContain(slug);
    }
    expect(new Set(subs).size).toBe(subs.length);
  });

  it('labels, validates and links categories', () => {
    expect(electronicsCategoryLabel('galaxy-z-flip')).toBe('Galaxy Z Flip');
    expect(electronicsCategoryLabel('apple-ipads')).toBe('Apple iPads');
    expect(isElectronicsCategory('bread')).toBe(false);
    expect(electronicsHref('ipad-air')).toBe('/shops/mobile-electronics/ipad-air');
    expect(electronicsHref()).toBe('/shops/mobile-electronics');
  });

  it('keeps the eight storefront shops unchanged and labels the new shop', () => {
    expect(STOREFRONT_SHOPS).toHaveLength(8);
    expect(shopLabel('mobile-electronics')).toBe('Mobiles & Electronics');
    expect(shopLabel('gadgets')).toBe('Gadgets');
  });
});

describe('Small UI helpers', () => {
  it('labels price ranges', () => {
    expect(priceFilterLabel('10', '50')).toBe('$10 to $50');
    expect(priceFilterLabel('10', null)).toBe('$10 & above');
    expect(priceFilterLabel(null, '50')).toBe('under $50');
    expect(priceFilterLabel(null, null)).toBe('');
  });

  it('extracts API error messages safely', () => {
    expect(apiErrorMessage({ response: { data: { error: 'Invalid credentials' } } }, 'x')).toBe('Invalid credentials');
    expect(apiErrorMessage({ response: { data: { error: 42 } } }, 'fallback')).toBe('fallback');
    expect(apiErrorMessage(new Error('boom'), 'fallback')).toBe('fallback');
    expect(apiErrorMessage(null, 'fallback')).toBe('fallback');
  });
});
