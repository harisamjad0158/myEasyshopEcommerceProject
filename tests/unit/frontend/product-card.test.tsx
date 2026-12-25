// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { navState, renderWithStore, router, sampleProduct } from "./test-utils";

vi.mock("next/navigation", async () => (await import("./test-utils")).navigationModule);
vi.mock("next/image", async () => (await import("./test-utils")).imageModule);

import StoreProductCard from "@/components/cards/StoreProductCard";
import ProductCard from "@/components/cards/ProductCard";
import { handleSizeChange } from "@/lib/features/cart/cartSlice";

beforeEach(() => {
  localStorage.clear();
  vi.mocked(router.push).mockClear();
  navState.pathname = "/";
});
afterEach(cleanup);

describe("StoreProductCard", () => {
  it("renders title, shop label, price, previous price and a product link", () => {
    renderWithStore(<StoreProductCard product={sampleProduct} />);
    const card = screen.getByTestId("product-card");
    expect(within(card).getByRole("heading", { level: 3 }).textContent).toBe("Demo Electronic Accessory 1");
    expect(card.textContent).toContain("Gadgets");
    expect(card.textContent).toContain("$49.99");
    expect(card.querySelector("del")?.textContent).toContain("$59.99");
    expect(within(card).getByRole("link", { name: "Demo Electronic Accessory 1" }).getAttribute("href")).toBe(
      "/products/6b284f6230dc247e8676e40e"
    );
  });

  it("does not show a previous price unless it is higher than the current price", () => {
    renderWithStore(<StoreProductCard product={{ ...sampleProduct, oldPrice: 40 }} />);
    expect(screen.getByTestId("product-card").querySelector("del")).toBeNull();
  });

  it("shows a fallback when the product image fails to load", () => {
    renderWithStore(<StoreProductCard product={sampleProduct} />);
    const img = screen.getByTestId("product-card").querySelector("img")!;
    fireEvent.error(img);
    expect(screen.getByText("Image unavailable")).toBeTruthy();
  });

  it("toggles the wishlist and exposes the pressed state", () => {
    const { store } = renderWithStore(<StoreProductCard product={sampleProduct} />);
    const btn = screen.getByRole("button", { name: /Save Demo Electronic Accessory 1 to wishlist/ });
    expect(btn.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(btn);
    expect(store.getState().cartSlice.wishlists).toHaveLength(1);
    const pressed = screen.getByRole("button", { name: /Remove Demo Electronic Accessory 1 from wishlist/ });
    expect(pressed.getAttribute("aria-pressed")).toBe("true");
    expect(JSON.parse(localStorage.getItem("wishlists")!)).toHaveLength(1);
  });

  it("adds to cart, then shows quantity controls that update the cart", () => {
    const { store } = renderWithStore(<StoreProductCard product={sampleProduct} />);
    fireEvent.click(screen.getByRole("button", { name: "Add Demo Electronic Accessory 1 to cart" }));
    expect(store.getState().cartSlice.cartItems).toHaveLength(1);
    const group = screen.getByRole("group", { name: /Quantity of Demo Electronic Accessory 1/ });
    fireEvent.click(within(group).getByRole("button", { name: "Increase quantity" }));
    expect(store.getState().cartSlice.cartItems[0].amount).toBe(2);
    fireEvent.click(within(group).getByRole("button", { name: "Decrease quantity" }));
    fireEvent.click(within(group).getByRole("button", { name: "Decrease quantity" }));
    expect(store.getState().cartSlice.cartItems).toHaveLength(0);
  });

  it("clothing without colour or size options is added straight to the cart", () => {
    const { store } = renderWithStore(
      <StoreProductCard product={{ ...sampleProduct, shop_category: "clothing" }} />
    );
    fireEvent.click(screen.getByRole("button", { name: /^Add Demo Electronic Accessory 1 to cart$/ }));
    expect(store.getState().cartSlice.cartItems).toHaveLength(1);
    expect(router.push).not.toHaveBeenCalled();
  });

  it("clothing with sizes asks for a size first and routes to the product page", () => {
    const { store } = renderWithStore(
      <StoreProductCard product={{ ...sampleProduct, shop_category: "clothing", sizes: ["sm", "md"] }} />
    );
    fireEvent.click(screen.getByRole("button", { name: /Choose options for/ }));
    expect(store.getState().cartSlice.cartItems).toHaveLength(0);
    expect(router.push).toHaveBeenCalledWith("/products/6b284f6230dc247e8676e40e");
  });

  it("ignores a selected size that is not one of the product's own sizes", () => {
    const { store } = renderWithStore(
      <StoreProductCard product={{ ...sampleProduct, shop_category: "clothing", sizes: ["sm", "md"] }} />
    );
    act(() => {
      store.dispatch(handleSizeChange("xxl"));
    });
    fireEvent.click(screen.getByRole("button", { name: /Choose options for/ }));
    expect(store.getState().cartSlice.cartItems).toHaveLength(0);
  });

  it("adds clothing once a listed size is selected, keeping the size on the cart item", () => {
    const { store } = renderWithStore(
      <StoreProductCard product={{ ...sampleProduct, shop_category: "clothing", sizes: ["sm", "md"] }} />
    );
    act(() => {
      store.dispatch(handleSizeChange("md"));
    });
    fireEvent.click(screen.getByRole("button", { name: /^Add Demo Electronic Accessory 1 to cart$/ }));
    expect(store.getState().cartSlice.cartItems).toHaveLength(1);
    expect(store.getState().cartSlice.cartItems[0].selectedSize).toBe("md");
  });
});

describe("ProductCard (compatibility wrapper)", () => {
  it("uses a portrait image ratio for the book-card variant", () => {
    renderWithStore(<ProductCard variants="book-card" product={sampleProduct} />);
    expect(screen.getByTestId("product-card").querySelector(".aspect-\\[3\\/4\\]")).not.toBeNull();
  });

  it("keeps a square ratio for other variants", () => {
    renderWithStore(<ProductCard variants="style-2" product={sampleProduct} />);
    expect(screen.getByTestId("product-card").querySelector(".aspect-square")).not.toBeNull();
  });
});
