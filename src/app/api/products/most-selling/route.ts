import { NextResponse } from 'next/server';

import dbConnect from '@/lib/db';
import Order from '@/lib/models/order';
import Product from '@/lib/models/product';
import { handleApiError } from '@/lib/api/errors';
import { MOST_SELLING_GROUPS, rankMostSelling } from '@/lib/most-selling';

export const dynamic = 'force-dynamic';

/** Homepage best sellers per tab. Exposes the ranking only, no sales figures. */
export async function GET() {
  try {
    await dbConnect();

    const sold: { _id: string; units: number }[] = await Order.aggregate([
      { $match: { status: { $ne: 'cancelled' } } },
      { $unwind: '$items' },
      { $group: { _id: '$items.product', units: { $sum: '$items.quantity' } } },
      { $sort: { units: -1, _id: 1 } },
      { $limit: 200 },
    ]);

    const ids = [
      ...sold.map(item => item._id),
      ...MOST_SELLING_GROUPS.flatMap(group => [...group.picks]),
    ];
    const products = await Product.find({
      originalId: { $in: ids },
      amount: { $gt: 0 },
    }).lean() as unknown as { originalId: string; shop_category: string }[];

    return NextResponse.json({
      groups: rankMostSelling(products, new Map(sold.map(item => [item._id, item.units]))),
    });
  } catch (error: unknown) {
    return handleApiError(error);
  }
}
