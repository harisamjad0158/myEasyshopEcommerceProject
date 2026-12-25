// @vitest-environment jsdom
import { act, cleanup, fireEvent, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderWithStore, sampleProduct } from "./test-utils";

vi.mock("next/navigation", async () => (await import("./test-utils")).navigationModule);
vi.mock("next/image", async () => (await import("./test-utils")).imageModule);
vi.mock("@/lib/commerce/browser-checkout", () => ({
  getCheckoutKey: vi.fn(async () => "test-key"),
  clearCheckoutKey: vi.fn(),
}));

import { LoginForm } from "@/components/forms/LoginForm";
import SignupForm from "@/components/forms/SignupForm";
import OrderSummery from "@/components/checkout/OrderSummery";
import { addToCart } from "@/lib/features/cart/cartSlice";

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Auth forms", () => {
  it("login starts empty (no demo credentials) and validates client-side", async () => {
    renderWithStore(<LoginForm />);
    const email = screen.getByLabelText("Email") as HTMLInputElement;
    const password = screen.getByLabelText("Password") as HTMLInputElement;
    expect(email.value).toBe("");
    expect(password.value).toBe("");
    expect(email.getAttribute("autocomplete")).toBe("email");
    expect(password.getAttribute("autocomplete")).toBe("current-password");

    fireEvent.change(email, { target: { value: "not-an-email" } });
    fireEvent.change(password, { target: { value: "short" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Invalid email address")).toBeTruthy();
    expect(screen.getByText("Password must be at least 8 characters")).toBeTruthy();
  });

  it("register labels its submit correctly and validates every field", async () => {
    renderWithStore(<SignupForm />);
    expect(screen.queryByRole("button", { name: /google/i })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Create account" }));
    expect(await screen.findByText("Name is required")).toBeTruthy();
    expect(screen.getByText("Invalid email address")).toBeTruthy();
    expect(screen.getByText("Password must be at least 8 characters")).toBeTruthy();
    expect((screen.getByLabelText("Password") as HTMLInputElement).getAttribute("autocomplete")).toBe("new-password");
  });
});

const address = { name: "A", streetAddress: "1 Main", city: "X", state: "Y", zipCode: "1", country: "Z", email: "a@b.c", phone: "1" };

const renderSummary = (shipping: Record<string, string> | null, billing: Record<string, string> | null, items = 1) => {
  const utils = renderWithStore(<OrderSummery shippingData={shipping} billingData={billing} />);
  act(() => {
    for (let i = 0; i < items; i++) {
      utils.store.dispatch(addToCart({ ...sampleProduct, _id: `id-${i}`, title: `Item ${i}`, amount: 1 } as never));
    }
  });
  return utils;
};

describe("Checkout order summary", () => {
  it("shows an empty state with no items", () => {
    renderSummary(null, null, 0);
    expect(screen.getByTestId("checkout-empty")).toBeTruthy();
  });

  it("shows totals including shipping and tax", () => {
    renderSummary(address, address);
    expect(screen.getByTestId("checkout-total").textContent).toBe("$69.99");
  });

  it("keeps Place order disabled until a payment method is chosen", () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    renderSummary(address, address);
    const btn = screen.getByTestId("place-order");
    expect(btn.hasAttribute("disabled")).toBe(true);
    expect(screen.getByText("Select a payment method to place your order.")).toBeTruthy();
    fireEvent.click(btn);
    expect(fetchMock.mock.calls.some(([u]) => u === "/api/orders")).toBe(false);
    fireEvent.click(screen.getByTestId("payment-cod"));
    expect(btn.hasAttribute("disabled")).toBe(false);
  });

  it("requires both addresses", async () => {
    renderSummary(address, null);
    fireEvent.click(screen.getByTestId("payment-cod"));
    fireEvent.click(screen.getByTestId("place-order"));
    expect((await screen.findByTestId("checkout-error")).textContent).toContain(
      "Please fill in both shipping and billing addresses"
    );
  });

  it("lists missing address fields", async () => {
    renderSummary({ ...address, city: "" }, address);
    fireEvent.click(screen.getByTestId("payment-cod"));
    fireEvent.click(screen.getByTestId("place-order"));
    expect((await screen.findByTestId("checkout-error")).textContent).toContain("shipping fields: city");
  });

  it("posts catalogue ids with an idempotency key and surfaces server errors inline", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.startsWith("/api/singleProduct/")
        ? new Response(JSON.stringify({ originalId: "demo-gadgets-001" }), { status: 200 })
        : new Response(JSON.stringify({ error: "Insufficient stock" }), { status: 409 })
    );
    vi.stubGlobal("fetch", fetchMock);
    renderSummary(address, address);
    fireEvent.click(screen.getByTestId("payment-cod"));
    fireEvent.click(screen.getByTestId("place-order"));
    expect((await screen.findByTestId("checkout-error")).textContent).toContain("Insufficient stock");

    const orderCall = fetchMock.mock.calls.find(([u]) => u === "/api/orders") as unknown as [string, RequestInit];
    expect((orderCall[1].headers as Record<string, string>)["Idempotency-Key"]).toBe("test-key");
    const body = JSON.parse(String(orderCall[1].body));
    expect(body.items).toEqual([{ productId: "demo-gadgets-001", quantity: 1, price: 49.99 }]);
    expect(body.paymentMethod).toBe("cash on delivery");
    await waitFor(() => expect(screen.getByTestId("place-order").hasAttribute("disabled")).toBe(false));
  });

  it("explains when a cart product no longer exists, without posting the order", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => new Response("{}", { status: 404 }));
    vi.stubGlobal("fetch", fetchMock);
    renderSummary(address, address);
    fireEvent.click(screen.getByTestId("payment-cod"));
    fireEvent.click(screen.getByTestId("place-order"));
    expect((await screen.findByTestId("checkout-error")).textContent).toContain("no longer available");
    expect(fetchMock.mock.calls.some(([u]) => u === "/api/orders")).toBe(false);
  });

  it("offers PayPal only when the server reports it is configured", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ enabled: false }), { status: 200 })));
    renderSummary(address, address);
    const paypal = screen.getByTestId("payment-paypal") as HTMLInputElement;
    expect(screen.getByTestId("payment-cod")).toBeTruthy();
    expect(paypal.disabled).toBe(true);
    expect(await screen.findByText("PayPal is not available on this server yet")).toBeTruthy();
  });

  const paypalFetch = (approveUrl: string) =>
    vi.fn(async (url: string) => {
      if (url === "/api/payments/paypal/status") return new Response(JSON.stringify({ enabled: true }), { status: 200 });
      if (url.startsWith("/api/singleProduct/")) return new Response(JSON.stringify({ originalId: "demo-gadgets-001" }), { status: 200 });
      if (url === "/api/orders") return new Response(JSON.stringify({ order: { _id: "65f0c0ffee0000000000abcd" } }), { status: 201 });
      if (url === "/api/payments/paypal/create") return new Response(JSON.stringify({ approveUrl }), { status: 200 });
      return new Response("{}", { status: 404 });
    });

  it("creates a PayPal order, keeps the cart and redirects to paypal.com", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    const fetchMock = paypalFetch("https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T");
    vi.stubGlobal("fetch", fetchMock);
    const { store } = renderSummary(address, address);
    const paypal = screen.getByTestId("payment-paypal") as HTMLInputElement;
    await waitFor(() => expect(paypal.disabled).toBe(false));
    fireEvent.click(paypal);
    expect(screen.getByTestId("place-order").textContent).toBe("Continue to PayPal");
    fireEvent.click(screen.getByTestId("place-order"));

    await waitFor(() => expect(assign).toHaveBeenCalledWith("https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T"));
    const orderCall = fetchMock.mock.calls.find(([u]) => u === "/api/orders") as unknown as [string, RequestInit];
    expect(JSON.parse(String(orderCall[1].body)).paymentMethod).toBe("paypal");
    const createCall = fetchMock.mock.calls.find(([u]) => u === "/api/payments/paypal/create") as unknown as [string, RequestInit];
    expect(JSON.parse(String(createCall[1].body))).toEqual({ orderId: "65f0c0ffee0000000000abcd" });
    expect(store.getState().cartSlice.cartItems).toHaveLength(1);
  });

  it("never follows a non-PayPal approval URL", async () => {
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    vi.stubGlobal("fetch", paypalFetch("https://paypal.com.evil.example/checkout"));
    renderSummary(address, address);
    const paypal = screen.getByTestId("payment-paypal") as HTMLInputElement;
    await waitFor(() => expect(paypal.disabled).toBe(false));
    fireEvent.click(paypal);
    fireEvent.click(screen.getByTestId("place-order"));
    expect((await screen.findByTestId("checkout-error")).textContent).toContain("PayPal");
    expect(assign).not.toHaveBeenCalled();
  });
});
