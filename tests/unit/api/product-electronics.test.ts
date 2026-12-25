import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  connect: vi.fn(),
  find: vi.fn(),
  sort: vi.fn(),
  skip: vi.fn(),
  limit: vi.fn(),
  countDocuments: vi.fn(),
  aggregate: vi.fn(),
}));

vi.mock('@/lib/db', () => ({ default: mocks.connect }));
vi.mock('@/lib/models/product', () => ({
  default: {
    find: mocks.find,
    countDocuments: mocks.countDocuments,
    aggregate: mocks.aggregate,
  },
}));

import { GET } from '@/app/api/products/route';
import { GET as GET_FACETS } from '@/app/api/products/facets/route';
import { buildProductQuery } from '@/lib/validation/product-query';
import { productQuerySchema, splitList, toGigabytes } from '@/lib/validation/product';

const request = (path: string) => new NextRequest(`http://localhost${path}`);

beforeEach(() => {
  vi.resetAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.connect.mockResolvedValue(undefined);
  mocks.find.mockReturnValue({ sort: mocks.sort });
  mocks.sort.mockReturnValue({ skip: mocks.skip });
  mocks.skip.mockReturnValue({ limit: mocks.limit });
  mocks.limit.mockResolvedValue([]);
  mocks.countDocuments.mockResolvedValue(0);
});

describe('Electronics product filters', () => {
  it('builds brand, storage, RAM, OS, connectivity, screen and availability filters', async () => {
    const response = await GET(
      request(
        '/api/products?shop_category=mobile-electronics&brand=Apple,Samsung&storage=256,1 TB&ram=12&os=Android&connectivity=5G,Wi-Fi 7&screenMin=6.3&screenMax=6.9&availability=in_stock',
      ),
    );
    expect(response.status).toBe(200);
    expect(mocks.find).toHaveBeenCalledWith({
      shop_category: 'mobile-electronics',
      brand: { $in: ['Apple', 'Samsung'] },
      storageGb: { $in: [256, 1024] },
      ramGb: { $in: [12] },
      osFamily: { $in: ['Android'] },
      connectivityTags: { $all: ['5G', 'Wi-Fi 7'] },
      screenInches: { $gte: 6.3, $lte: 6.9 },
      amount: { $gt: 0 },
    });
  });

  it('filters by an explicit list of catalogue ids', async () => {
    await GET(request('/api/products?ids=elec-a,elec-b'));
    expect(mocks.find).toHaveBeenCalledWith({ originalId: { $in: ['elec-a', 'elec-b'] } });
  });

  it('sorts by latest release year with a stable tie-breaker', async () => {
    await GET(request('/api/products?sort=releaseYear:desc'));
    expect(mocks.sort).toHaveBeenCalledWith({ releaseYear: -1, _id: 1 });
  });

  it('searches brand and model as well as title and description', async () => {
    await GET(request('/api/products?search=Galaxy'));
    const query = mocks.find.mock.calls[0][0];
    expect(Object.keys(Object.assign({}, ...query.$or))).toEqual([
      'title',
      'description',
      'brand',
      'model',
      'titleDe',
    ]);
  });

  it('leaves existing product queries unchanged when no new filters are given', async () => {
    await GET(request('/api/products?shop_category=gadgets&minPrice=10'));
    expect(mocks.find).toHaveBeenCalledWith({
      shop_category: 'gadgets',
      price: { $gte: 10 },
    });
  });

  it.each([
    ['operator injection in brand', 'brand=$where'],
    ['object syntax in os', 'os={"$ne":1}'],
    ['inverted screen range', 'screenMin=10&screenMax=5'],
    ['screen out of range', 'screenMax=1000'],
    ['unknown availability', 'availability=all'],
    ['too many ids', `ids=${Array.from({ length: 41 }, (_, i) => `id${i}`).join(',')}`],
    ['unsafe ids', 'ids=../etc'],
    ['unsupported sort', 'sort=releaseYear:sideways'],
  ])('rejects %s with 400 and no database access', async (_label, query) => {
    const response = await GET(request(`/api/products?${query}`));
    expect(response.status).toBe(400);
    expect(mocks.find).not.toHaveBeenCalled();
  });

  it('returns 500 without leaking details when the database fails', async () => {
    mocks.connect.mockRejectedValue(new Error('connection refused at mongodb://secret'));
    const response = await GET(request('/api/products?brand=Apple'));
    expect(response.status).toBe(500);
    expect(JSON.stringify(await response.json())).not.toContain('secret');
  });
});

describe('Query helpers', () => {
  it('splits and de-duplicates lists', () => {
    expect(splitList(' a, b ,a,,')).toEqual(['a', 'b']);
    expect(splitList(undefined)).toEqual([]);
  });

  it('parses storage sizes', () => {
    expect(toGigabytes('512')).toBe(512);
    expect(toGigabytes('2 TB')).toBe(2048);
    expect(toGigabytes('big')).toBeNull();
  });

  it('accepts the new sort values in the schema', () => {
    expect(productQuerySchema.safeParse({ sort: 'releaseYear:desc' }).success).toBe(true);
    expect(productQuerySchema.safeParse({ sort: 'releaseYear:asc' }).success).toBe(true);
  });

  it('passes electronics filters from the shop URL to the API', () => {
    expect(
      buildProductQuery(
        { brand: 'Apple', storage: '256', availability: 'in_stock', screenMin: '6', screenMax: '7' },
        'mobile-electronics',
        'apple-iphones',
      ),
    ).toEqual({
      page: '1',
      shop_category: 'mobile-electronics',
      brand: 'Apple',
      storage: '256',
      availability: 'in_stock',
      screenMin: '6',
      screenMax: '7',
      categories: 'apple-iphones',
    });
  });

  it('ignores blank electronics filters', () => {
    expect(buildProductQuery({ brand: '  ' }, 'gadgets')).toEqual({ page: '1', shop_category: 'gadgets' });
  });
});

describe('Facets endpoint', () => {
  it('returns only values that exist, dropping null buckets', async () => {
    mocks.aggregate.mockResolvedValue([
      {
        brands: [{ _id: 'Apple', count: 3 }, { _id: null, count: 2 }],
        storage: [{ _id: 256, count: 2 }],
        ram: [],
        os: [{ _id: 'iOS', count: 3 }],
        connectivity: [{ _id: '5G', count: 3 }],
        colors: [{ _id: '', count: 1 }, { _id: 'Black', count: 1 }],
        ranges: [{ total: 5, inStock: 4, minPrice: 99, maxPrice: 1999, minScreen: 6.1, maxScreen: 13 }],
      },
    ]);
    const response = await GET_FACETS(
      request('/api/products/facets?shop_category=mobile-electronics&categories=apple-iphones'),
    );
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.brands).toEqual([{ value: 'Apple', count: 3 }]);
    expect(body.colors).toEqual([{ value: 'Black', count: 1 }]);
    expect(body).toMatchObject({ total: 5, inStock: 4, price: { min: 99, max: 1999 }, screen: { min: 6.1, max: 13 } });
    expect(mocks.aggregate.mock.calls[0][0][0]).toEqual({
      $match: { shop_category: 'mobile-electronics', categories: { $in: ['apple-iphones'] } },
    });
  });

  it('handles an empty shop', async () => {
    mocks.aggregate.mockResolvedValue([]);
    const response = await GET_FACETS(request('/api/products/facets?shop_category=empty-shop'));
    const body = await response.json();
    expect(body).toMatchObject({ brands: [], total: 0, price: { min: null, max: null } });
  });

  it.each([
    ['missing shop', ''],
    ['operator in shop', '?shop_category=$where'],
    ['bad categories', '?shop_category=a&categories=a;b'],
  ])('rejects %s', async (_label, query) => {
    const response = await GET_FACETS(request(`/api/products/facets${query}`));
    expect(response.status).toBe(400);
    expect(mocks.aggregate).not.toHaveBeenCalled();
  });

  it('returns 500 when the database fails', async () => {
    mocks.connect.mockRejectedValue(new Error('down'));
    const response = await GET_FACETS(request('/api/products/facets?shop_category=mobile-electronics'));
    expect(response.status).toBe(500);
  });
});
