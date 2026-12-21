import { describe, expect, it, vi } from "vitest";
import { formatPrice, shopLabel, STOREFRONT_SHOPS } from "@/lib/storefront";
import {
  ProductResolutionError,
  resolveOrderProductIds,
} from "@/lib/commerce/resolve-order-product-ids";

describe("storefront helpers", () => {
  it("formats prices with two decimals and ignores invalid values", () => {
    expect(formatPrice(49.99)).toBe("$49.99");
    expect(formatPrice(10)).toBe("$10.00");
    expect(formatPrice("5.5")).toBe("$5.50");
    expect(formatPrice(49.99 + 20)).toBe("$69.99"); // float noise hidden
    expect(formatPrice(undefined)).toBe("");
    expect(formatPrice("abc")).toBe("");
  });

  it("maps shop slugs to display labels with a capitalised fallback", () => {
    expect(shopLabel("makeup")).toBe("Beauty");
    expect(shopLabel("medicine")).toBe("Health");
    expect(shopLabel("furniture")).toBe("Furniture");
  });

  it("promotes only the eight shops that have catalogue data, each with an image", () => {
    expect(STOREFRONT_SHOPS.map((s) => s.slug)).toEqual([
      "gadgets", "clothing", "grocery", "bakery", "makeup", "bags", "books", "medicine",
    ]);
    STOREFRONT_SHOPS.forEach((s) => expect(s.image).toMatch(/^\/.+\.png$/));
  });
});

describe("resolveOrderProductIds", () => {
  it("maps cart _id values to catalogue originalId values expected by the order API", async () => {
    const lookup = vi.fn(async (id: string) => ({ originalId: `orig-${id}` }));
    const map = await resolveOrderProductIds(["a", "b", "a"], lookup);
    expect(map.get("a")).toBe("orig-a");
    expect(map.get("b")).toBe("orig-b");
    expect(lookup).toHaveBeenCalledTimes(2); // de-duplicated
  });

  it("fails clearly when a cart product no longer exists", async () => {
    const lookup = vi.fn(async (id: string) => (id === "gone" ? null : { originalId: "x" }));
    await expect(resolveOrderProductIds(["ok", "gone"], lookup)).rejects.toBeInstanceOf(ProductResolutionError);
    await expect(resolveOrderProductIds(["gone"], lookup)).rejects.toThrow("no longer available");
  });

  it("rejects products without an originalId instead of sending an invalid id", async () => {
    await expect(resolveOrderProductIds(["a"], async () => ({}))).rejects.toBeInstanceOf(ProductResolutionError);
  });

  it("default lookup calls the existing singleProduct endpoint", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ originalId: "demo-1" }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const map = await resolveOrderProductIds(["6b28/x"]);
    expect(fetchMock).toHaveBeenCalledWith("/api/singleProduct/6b28%2Fx", expect.anything());
    expect(map.get("6b28/x")).toBe("demo-1");
    vi.unstubAllGlobals();
  });
});
