import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import dbConnect from '@/lib/db';
import Product from '@/lib/models/product';
import { apiError, handleApiError } from '@/lib/api/errors';
import { splitList } from '@/lib/validation/product';

const facetQuerySchema = z.object({
  shop_category: z.string().trim().min(1).max(100)
    .regex(/^[a-z0-9-]+$/),
  categories: z.string().trim().max(500)
    .regex(/^[a-z0-9-]+(,[a-z0-9-]+)*$/)
    .optional(),
});

type Bucket = { _id: string | number | null; count: number };

const facetBuckets = (rows: Bucket[] | undefined) =>
  (rows ?? [])
    .filter((row) => row._id !== null && row._id !== '')
    .map((row) => ({ value: row._id as string | number, count: row.count }));

const groupBy = (field: string) => [
  { $group: { _id: '$' + field, count: { $sum: 1 } } },
  { $sort: { _id: 1 as const } },
];

const groupByArray = (field: string) => [
  { $unwind: '$' + field },
  ...groupBy(field),
];

/**
 * Filter facets for a shop: the distinct values that actually exist in the
 * catalogue, so the filter UI never offers an option with no products.
 */
export async function GET(request: NextRequest) {
  try {
    const parsed = facetQuerySchema.safeParse(
      Object.fromEntries(new URL(request.url).searchParams.entries()),
    );

    if (!parsed.success) {
      return apiError('Invalid facet query', 400);
    }

    const match: Record<string, unknown> = {
      shop_category: parsed.data.shop_category,
    };
    const categories = splitList(parsed.data.categories);
    if (categories.length > 0) {
      match.categories = { $in: categories };
    }

    await dbConnect();

    const [result] = await Product.aggregate([
      { $match: match },
      {
        $facet: {
          brands: groupBy('brand'),
          storage: groupByArray('storageGb'),
          ram: groupByArray('ramGb'),
          os: groupBy('osFamily'),
          connectivity: groupByArray('connectivityTags'),
          colors: groupByArray('colors'),
          ranges: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                inStock: { $sum: { $cond: [{ $gt: ['$amount', 0] }, 1, 0] } },
                minPrice: { $min: '$price' },
                maxPrice: { $max: '$price' },
                minScreen: { $min: '$screenInches' },
                maxScreen: { $max: '$screenInches' },
              },
            },
          ],
        },
      },
    ]);

    const ranges = result?.ranges?.[0] ?? {};

    return NextResponse.json({
      brands: facetBuckets(result?.brands),
      storage: facetBuckets(result?.storage),
      ram: facetBuckets(result?.ram),
      os: facetBuckets(result?.os),
      connectivity: facetBuckets(result?.connectivity),
      colors: facetBuckets(result?.colors),
      total: ranges.total ?? 0,
      inStock: ranges.inStock ?? 0,
      price: { min: ranges.minPrice ?? null, max: ranges.maxPrice ?? null },
      screen: { min: ranges.minScreen ?? null, max: ranges.maxScreen ?? null },
    });
  } catch (error: unknown) {
    return handleApiError(error);
  }
}
