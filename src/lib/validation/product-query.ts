interface ProductQueryInput {
  page?: string;
  q?: string;
  sort?: string;
  order?: string;
  color?: string;
  minPrice?: string;
  maxPrice?: string;
  brand?: string;
  storage?: string;
  ram?: string;
  os?: string;
  connectivity?: string;
  screenMin?: string;
  screenMax?: string;
  availability?: string;
}

/** Optional electronics filters passed through unchanged when present. */
const PASS_THROUGH_FILTERS = [
  'brand',
  'storage',
  'ram',
  'os',
  'connectivity',
  'screenMin',
  'screenMax',
  'availability',
] as const;

export function buildProductQuery(
  input: ProductQueryInput,
  shop: string,
  category?: string,
): Record<string, string> {
  const query: Record<string, string> = {
    page: input.page || '1',
    shop_category: shop,
  };

  if (input.q?.trim()) {
    query.search = input.q.trim();
  }

  if (input.sort === 'popularity') {
    query.sort = 'rating:desc';
  } else if (input.sort && input.order) {
    query.sort = `${input.sort}:${input.order}`;
  }

  if (input.color?.trim()) {
    query.color = input.color.trim();
  }

  if (input.minPrice?.trim()) {
    query.minPrice = input.minPrice.trim();
  }

  if (input.maxPrice?.trim()) {
    query.maxPrice = input.maxPrice.trim();
  }

  for (const key of PASS_THROUGH_FILTERS) {
    const value = input[key];
    if (typeof value === 'string' && value.trim()) {
      query[key] = value.trim();
    }
  }

  if (category?.trim()) {
    query.categories = category.trim();
  }

  return query;
}
