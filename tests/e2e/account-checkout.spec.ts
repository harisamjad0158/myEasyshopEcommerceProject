import { expect, test } from "@playwright/test";
import { clearClientState, PRODUCT_ID, trackConsole } from "./helpers";

// Isolated, uniquely named test account on the local database.
const stamp = Date.now();
const user = {
  name: "E2E Shopper",
  email: `e2e-${stamp}@example.test`,
  password: `E2e-pass-${stamp}`,
};

const fillAddress = async (panel: import("@playwright/test").Locator) => {
  await panel.getByLabel("Full name").fill("E2E Shopper");
  await panel.getByLabel("Phone").fill("+15555550100");
  await panel.getByLabel("Country").fill("Testland");
  await panel.getByLabel("City").fill("Sample City");
  await panel.getByLabel("State").fill("Sample State");
  await panel.getByLabel("Postal code").fill("12345");
  await panel.getByLabel("Street Address").fill("1 Test Street");
  await panel.getByRole("button", { name: "Save address" }).click();
};

test.describe.serial("Account and checkout journey", () => {
  test("auth forms validate input client-side", async ({ page }) => {
    await clearClientState(page);
    await page.goto("/login");
    await expect(page.getByLabel("Email")).toHaveValue(""); // no prefilled demo credentials
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Invalid email address")).toBeVisible();
    await expect(page.getByText("Password must be at least 8 characters")).toBeVisible();

    await page.goto("/register");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByText("Invalid email address")).toBeVisible();
    await expect(page.getByText("Name is required")).toBeVisible();
  });

  test("register a new account", async ({ page }) => {
    const errors = trackConsole(page);
    await clearClientState(page);
    await page.goto("/register");
    await page.getByLabel("Full name").fill(user.name);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("account-menu")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("wrong password is rejected, correct password signs in", async ({ page }) => {
    await clearClientState(page);
    await page.goto("/login");
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByText("Authentication failed").first()).toBeVisible();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByTestId("account-menu")).toBeVisible();
  });

  test("checkout validation, place order, see it in order history, sign out", async ({ page }) => {
    await clearClientState(page);
    // sign in
    await page.goto("/login");
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByTestId("account-menu")).toBeVisible();

    // add to cart and go to checkout through the drawer
    await page.goto(`/products/${PRODUCT_ID}`);
    await page.getByTestId("pdp-add-to-cart").click();
    await page.getByTestId("header-cart").click();
    await page.getByTestId("cart-drawer").getByRole("button", { name: "Checkout" }).click();
    await expect(page).toHaveURL(/\/checkout$/);
    await expect(page.getByTestId("checkout-total")).toHaveText("$69.99"); // 49.99 + 10 shipping + 10 tax

    // validation: payment method required, then addresses required
    await expect(page.getByTestId("place-order")).toBeDisabled();
    // Two payment options; PayPal stays unavailable until the server has PayPal credentials.
    await expect(page.getByTestId("payment-paypal")).toBeDisabled();
    await expect(page.getByText("PayPal is not available on this server yet")).toBeVisible();
    await page.getByTestId("payment-cod").check();
    await page.getByTestId("place-order").click();
    await expect(page.getByTestId("checkout-error")).toContainText("Please fill in both shipping and billing addresses");

    // addresses: billing tab then shipping tab; values persist when switching tabs
    await fillAddress(page.locator("#panel-billing"));
    await page.getByRole("tab", { name: /Shipping address/ }).click();
    await fillAddress(page.locator("#panel-shipping"));
    await page.getByRole("tab", { name: /Billing address/ }).click();
    await expect(page.locator("#panel-billing").getByLabel("City")).toHaveValue("Sample City");

    await page.getByTestId("place-order").click();
    await expect(page).toHaveURL(/\/checkout\/success$/, { timeout: 20_000 });
    await expect(page.getByRole("heading", { name: "Order placed successfully" })).toBeVisible();
    await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 0 items");

    // order history
    await page.getByRole("link", { name: "View my orders" }).click();
    await expect(page).toHaveURL(/\/profile\/orders/);
    await expect(page.getByText("$69.99").first()).toBeVisible({ timeout: 15_000 });

    // sign out
    await page.getByTestId("account-menu").click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId("account-menu")).toHaveCount(0);
  });

  test("protected pages redirect anonymous users to sign in", async ({ page }) => {
    await clearClientState(page);
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/login\?redirect=/);
  });
});
