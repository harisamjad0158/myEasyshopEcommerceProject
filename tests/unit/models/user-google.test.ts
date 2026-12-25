import { describe, expect, it } from 'vitest';

import User from '@/lib/models/user';
import Product from '@/lib/models/product';

describe('User model with Google accounts', () => {
  it('still requires a password for email accounts', async () => {
    const user = new User({ name: 'A', email: 'a@example.com' });
    await expect(user.validate()).rejects.toMatchObject({ errors: { password: expect.anything() } });
  });

  it('allows Google-only accounts without a password', async () => {
    const user = new User({ name: 'A', email: 'a@example.com', googleSub: 'g-1' });
    await expect(user.validate()).resolves.toBeUndefined();
  });

  it('never matches a password for an account without one', async () => {
    const user = new User({ name: 'A', email: 'a@example.com', googleSub: 'g-1' });
    await expect(user.matchPassword('anything-at-all')).resolves.toBe(false);
  });

  it('defaults to the user role and keeps googleSub out of default queries', () => {
    const user = new User({ name: 'A', email: 'a@example.com', googleSub: 'g-1' });
    expect(user.role).toBe('user');
    expect(User.schema.path('googleSub').options.select).toBe(false);
    expect(User.schema.path('password').options.select).toBe(false);
  });

  it('keeps the minimum password length for email accounts', async () => {
    const user = new User({ name: 'A', email: 'a@example.com', password: 'short' });
    await expect(user.validate()).rejects.toMatchObject({ errors: { password: expect.anything() } });
  });
});

describe('Product model electronics fields', () => {
  const base = {
    originalId: 'elec-x',
    title: 'Phone',
    description: 'd',
    price: 1,
    amount: 1,
    shop_category: 'mobile-electronics',
  };

  it('accepts existing products without any electronics field', async () => {
    await expect(new Product({ ...base, shop_category: 'gadgets' }).validate()).resolves.toBeUndefined();
  });

  it('stores optional electronics fields', async () => {
    const product = new Product({
      ...base,
      brand: 'Testco',
      storageGb: [128, 256],
      ramGb: [8],
      screenInches: 6.3,
      releaseYear: 2025,
      connectivityTags: ['5G'],
      specs: { display: '6.3"' },
      isDemoPrice: true,
    });
    await expect(product.validate()).resolves.toBeUndefined();
    expect(product.specs?.display).toBe('6.3"');
  });

  it('rejects out-of-range screen sizes and years', async () => {
    await expect(new Product({ ...base, screenInches: 500 }).validate()).rejects.toMatchObject({ errors: { screenInches: expect.anything() } });
    await expect(new Product({ ...base, releaseYear: 1800 }).validate()).rejects.toMatchObject({ errors: { releaseYear: expect.anything() } });
  });
});
