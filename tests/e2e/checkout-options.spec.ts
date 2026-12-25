import { expect, Page, test } from "@playwright/test";
import { PRODUCT_ID, trackConsole } from "./helpers";

// Every header option and both payment methods, through to the final order.
// Creates accounts and orders: run against the isolated test stack only.
let counter = 0;

const signUp = async (page: Page) => {
  const res = await page.request.post("/api/auth/register", {
    data: {
      name: "Ali Tester",
      email: `options-${Date.now()}-${process.pid}-${counter++}@example.test`,
      password: `Opt-pass-${Date.now()}`,
    },
  });
  expect(res.status()).toBe(201);
};

const addAccessory = async (page: Page, quantity = 1) => {
  await page.goto(`/products/${PRODUCT_ID}`);
  await page.waitForLoadState("networkidle"); // the quantity buttons are live after hydration
  for (let i = 1; i < quantity; i++) await page.getByRole("button", { name: "Increase quantity" }).click();
  await page.getByTestId("pdp-add-to-cart").click();
  await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 1 items");
  await expect(page.getByTestId("header-cart")).toContainText(`$${(49.99 * quantity).toFixed(2)}`);
};

const fill = async (page: Page, panelId: string) => {
  const panel = page.locator(panelId);
  await panel.getByLabel("Full name").fill("Ali Tester");
  await panel.getByLabel("Phone").fill("0151517451");
  await panel.getByLabel("Country").fill("Germany");
  await panel.getByLabel("City").fill("Berlin");
  await panel.getByLabel("State").fill("Berlin");
  await panel.getByLabel("Postal code").fill("10115");
  await panel.getByLabel("Street Address").fill("1 Test Street");
  await panel.getByRole("button", { name: "Save address" }).click();
};

const fillBothAddresses = async (page: Page) => {
  await fill(page, "#panel-billing");
  // Saving billing moves on to shipping without another click.
  await expect(page.locator("#panel-shipping")).toBeVisible();
  await fill(page, "#panel-shipping");
  await expect(page.getByTestId("address-status")).toContainText("Both addresses are saved");
};

test.describe("Header options", () => {
  test("theme button switches dark, light and system", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    const pick = async (name: string) => {
      await page.getByRole("button", { name: "Toggle theme" }).first().click();
      await page.getByRole("menuitem", { name }).click();
      await expect(page.getByRole("menu")).toHaveCount(0);
    };
    await pick("Dark");
    await expect(html).toHaveClass(/dark/);
    await page.reload();
    await expect(html).toHaveClass(/dark/);
    await pick("Light");
    await expect(html).not.toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: "dark" });
    await pick("System");
    await expect(html).toHaveClass(/dark/);
  });

  test("every account menu item opens its page; sign out can be cancelled and confirmed", async ({ page }) => {
    const errors = trackConsole(page);
    await signUp(page);
    await page.goto("/checkout");
    for (const [item, url, content] of [
      ["My account", /\/profile$/, page.getByTestId("profile-form")],
      ["My orders", /\/profile\/orders/, page.getByText("No orders yet")],
      ["My wishlist", /\/profile\/wishlists/, page.getByText("No wishlist found!")],
      ["Checkout", /\/checkout$/, page.getByRole("heading", { name: "Checkout" })],
    ] as const) {
      await page.getByTestId("account-menu").click();
      await page.getByRole("menuitem", { name: item }).click();
      await expect(page).toHaveURL(url);
      await expect(content).toBeVisible();
      await expect(page.getByRole("menu")).toHaveCount(0); // close animation finished
    }

    const openSignOut = async () => {
      await page.getByTestId("account-menu").click();
      await page.getByRole("menuitem", { name: "Sign out" }).click();
    };
    await openSignOut();
    await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
    // Clicked while the dialog is still animating in: it must really go away.
    await expect(page.getByRole("heading", { name: "Sign out of EasyShop?" })).toHaveCount(0);
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(page.getByTestId("account-menu")).toBeVisible();
    await openSignOut();
    await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId("account-menu")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("wishlist heart counts, opens the list and removes the item", async ({ page }) => {
    await signUp(page);
    await page.goto(`/products/${PRODUCT_ID}`);
    await page.getByRole("button", { name: "Save to wishlist" }).click();
    const heart = page.getByRole("link", { name: "Wishlist, 1 items" });
    await heart.click();
    await expect(page).toHaveURL(/\/profile\/wishlists/);
    await expect(page.locator("main").getByText("Demo Electronic Accessory 1").first()).toBeVisible();
    await page.locator("main").getByRole("button", { name: /wishlist/i }).first().click();
    await expect(page.getByText("No wishlist found!")).toBeVisible();
  });
});

test.describe("Checkout options", () => {
  test.beforeEach(async ({ page }) => {
    await signUp(page);
  });

  test("addresses: errors are shown, the tick means complete, saving moves on", async ({ page }) => {
    await addAccessory(page);
    await page.goto("/checkout");
    const billing = page.locator("#panel-billing");
    await billing.getByRole("button", { name: "Save address" }).click();
    await expect(billing.getByText("Name must be at least 3 characters")).toBeVisible();

    await billing.getByLabel("Full name").fill("Ali");
    await expect(page.locator("#tab-billing")).toHaveAttribute("data-complete", "false");
    await fillBothAddresses(page);
    await expect(page.locator("#tab-billing")).toHaveAttribute("data-complete", "true");
    await expect(page.locator("#tab-shipping")).toHaveAttribute("data-complete", "true");
  });

  test("a reduced quantity is still reduced after a reload", async ({ page }) => {
    await addAccessory(page, 2);
    await page.getByRole("button", { name: "Decrease quantity" }).click();
    await expect(page.getByTestId("header-cart")).toContainText("$49.99");
    await page.goto("/checkout");
    await expect(page.getByTestId("checkout-total")).toHaveText("$69.99");
  });

  test("placing an order with a missing address opens that address", async ({ page }) => {
    await addAccessory(page);
    await page.goto("/checkout");
    await fill(page, "#panel-billing");
    await page.locator("#tab-billing").click();
    await page.getByTestId("payment-cod").check();
    await page.getByTestId("place-order").click();
    await expect(page.getByTestId("checkout-error")).toContainText("Please fill in both shipping and billing addresses");
    await expect(page.locator("#panel-shipping")).toBeVisible();
    await expect(page).toHaveURL(/\/checkout$/);
  });

  test("cash on delivery completes and shows in My orders", async ({ page }) => {
    await addAccessory(page);
    await page.goto("/checkout");
    await fillBothAddresses(page);
    await page.getByTestId("payment-cod").check();
    await page.getByTestId("place-order").click();
    await expect(page).toHaveURL(/\/checkout\/success$/);
    await expect(page.getByText("pay in cash on delivery")).toBeVisible();
    await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 0 items");
    const { orders } = await (await page.request.get("/api/orders")).json();
    expect(orders).toHaveLength(1);
    expect(orders[0]).toMatchObject({ paymentMethod: "cash on delivery", paymentStatus: "pending", total: 69.99 });
  });
});

test.describe("PayPal", () => {
  test.beforeEach(async ({ page, request }) => {
    const status = await (await request.get("/api/payments/paypal/status")).json();
    test.skip(!status.enabled, "PayPal is not configured on this server");
    await signUp(page);
  });

  // paypal.com itself is replaced by a page with the buyer's two choices, so
  // the browser really leaves for another site and comes back.
  const goToPayPal = async (page: Page) => {
    let orderId = "";
    page.on("request", (r) => {
      if (r.url().endsWith("/api/payments/paypal/create")) orderId = r.postDataJSON().orderId;
    });
    const origin = new URL(page.url()).origin;
    await page.route("https://www.sandbox.paypal.com/**", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: `<h1>PayPal stand-in</h1>
          <a href="${origin}/api/payments/paypal/return?order=${orderId}">Pay now</a>
          <a href="${origin}/api/payments/paypal/cancel?order=${orderId}">Cancel</a>`,
      }),
    );
    await fillBothAddresses(page);
    await page.getByTestId("payment-paypal").check();
    await page.getByRole("button", { name: "Continue to PayPal" }).click();
    await expect(page.getByRole("heading", { name: "PayPal stand-in" })).toBeVisible();
  };
  const onlyOrder = async (page: Page) => {
    const { orders } = await (await page.request.get("/api/orders")).json();
    expect(orders).toHaveLength(1);
    return orders[0];
  };

  test("paying marks the order paid and empties the cart", async ({ page }) => {
    await addAccessory(page);
    await page.goto("/checkout");
    await goToPayPal(page);
    await page.getByRole("link", { name: "Pay now" }).click();
    await expect(page).toHaveURL(/\/checkout\/success\?payment=paypal/);
    await expect(page.getByText("Your PayPal payment was received")).toBeVisible();
    await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 0 items");
    expect(await onlyOrder(page)).toMatchObject({ paymentStatus: "paid", status: "processing", total: 69.99 });
  });

  test("cancelling cancels the order, keeps the cart and allows another try", async ({ page }) => {
    await addAccessory(page);
    await page.goto("/checkout");
    await goToPayPal(page);
    await page.getByRole("link", { name: "Cancel" }).click();
    await expect(page.getByTestId("payment-notice")).toContainText("was cancelled");
    await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 1 items");
    expect(await onlyOrder(page)).toMatchObject({ paymentStatus: "failed", status: "cancelled" });

    await fillBothAddresses(page);
    await page.getByTestId("payment-cod").check();
    await page.getByTestId("place-order").click();
    await expect(page).toHaveURL(/\/checkout\/success$/);
  });

  test("a declined payment is explained and never marked paid", async ({ page }) => {
    await addAccessory(page, 2); // 119.98 incl. shipping and tax: declined by the stand-in
    await page.goto("/checkout");
    await goToPayPal(page);
    await page.getByRole("link", { name: "Pay now" }).click();
    await expect(page.getByTestId("payment-notice")).toContainText("did not complete the payment");
    expect(await onlyOrder(page)).toMatchObject({ paymentStatus: "failed", status: "cancelled" });
  });
});
