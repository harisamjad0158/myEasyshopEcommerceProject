// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithStore, router, sampleProduct } from "./test-utils";

vi.mock("next/navigation", async () => (await import("./test-utils")).navigationModule);
vi.mock("next/image", async () => (await import("./test-utils")).imageModule);

import AddedCart from "@/components/AddedCart";
import { addToCart, handleCartOpen } from "@/lib/features/cart/cartSlice";
import { setAuthenticated } from "@/lib/features/auth/authSlice";

beforeEach(() => {
  localStorage.clear();
  router.push.mockClear();
});
afterEach(cleanup);

const openDrawer = (withItems = 0, authenticated = false) => {
  const utils = renderWithStore(<AddedCart />);
  act(() => {
    for (let i = 0; i < withItems; i++) {
      utils.store.dispatch(
        addToCart({ ...sampleProduct, _id: `id-${i}`, title: `Item ${i}`, price: 10 + i, amount: 1 } as never)
      );
    }
    if (authenticated) utils.store.dispatch(setAuthenticated(true));
    utils.store.dispatch(handleCartOpen());
  });
  return utils;
};

describe("Cart drawer", () => {
  it("is not rendered while closed", () => {
    renderWithStore(<AddedCart />);
    expect(screen.queryByTestId("cart-drawer")).toBeNull();
  });

  it("shows an empty state when the cart has no items", () => {
    openDrawer();
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(screen.getByTestId("cart-empty")).toBeTruthy();
  });

  it("lists items with a subtotal and lets the user change quantity and remove", () => {
    const { store } = openDrawer(2);
    expect(screen.getAllByTestId("cart-item")).toHaveLength(2);
    expect(screen.getByTestId("cart-subtotal").textContent).toBe("$21.00");

    const group = screen.getByRole("group", { name: "Quantity of Item 0" });
    fireEvent.click(within(group).getByRole("button", { name: "Increase quantity" }));
    expect(store.getState().cartSlice.cartItems.find((i) => i._id === "id-0")?.amount).toBe(2);
    expect(screen.getByTestId("cart-subtotal").textContent).toBe("$31.00");

    fireEvent.click(screen.getByRole("button", { name: "Remove Item 1 from cart" }));
    expect(screen.getAllByTestId("cart-item")).toHaveLength(1);
  });

  it("closes on Escape and on the close button", () => {
    const { store } = openDrawer(1);
    fireEvent.keyDown(window, { key: "Escape" });
    expect(store.getState().cartSlice.isCartOpen).toBe(false);
    act(() => {
      store.dispatch(handleCartOpen());
    });
    fireEvent.click(screen.getByRole("button", { name: "Close cart" }));
    expect(store.getState().cartSlice.isCartOpen).toBe(false);
  });

  it("sends anonymous shoppers to sign in before checkout", () => {
    openDrawer(1);
    fireEvent.click(screen.getByRole("button", { name: "Sign in to checkout" }));
    expect(router.push).toHaveBeenCalledWith("/login?redirect=%2Fcheckout");
  });

  it("sends signed-in shoppers straight to checkout", () => {
    openDrawer(1, true);
    fireEvent.click(screen.getByRole("button", { name: "Checkout" }));
    expect(router.push).toHaveBeenCalledWith("/checkout");
  });
});
