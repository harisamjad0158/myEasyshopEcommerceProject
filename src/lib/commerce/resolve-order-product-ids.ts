/**
 * The order API (checkout-service) identifies products by their catalogue
 * `originalId`, while the browser cart stores the MongoDB `_id` returned by
 * product listings. This resolves each cart id to the identifier the order API
 * expects, using the existing GET /api/singleProduct/:slug endpoint (which
 * accepts either form). The server-side contract is unchanged.
 */
export type ProductLookup = (id: string) => Promise<{ originalId?: string } | null>;

export class ProductResolutionError extends Error {
  constructor(public readonly productId: string) {
    super("One of the products in your cart is no longer available");
    this.name = "ProductResolutionError";
  }
}

export const defaultProductLookup: ProductLookup = async (id) => {
  const res = await fetch(`/api/singleProduct/${encodeURIComponent(id)}`, {
    headers: { Accept: "application/json" },
  });
  if (!res.ok) return null;
  return res.json();
};

export async function resolveOrderProductIds(
  cartIds: string[],
  lookup: ProductLookup = defaultProductLookup,
): Promise<Map<string, string>> {
  const unique = [...new Set(cartIds.map(String))];
  const entries = await Promise.all(
    unique.map(async (id) => {
      const product = await lookup(id);
      const orderId = product?.originalId;
      if (typeof orderId !== "string" || orderId.length === 0) {
        throw new ProductResolutionError(id);
      }
      return [id, orderId] as const;
    }),
  );
  return new Map(entries);
}
