import { expect, test } from "@playwright/test";
import { PRODUCT_ID } from "./helpers";

// Front page, Gadgets inside Mobiles & Electronics, WhatsApp and quick ordering.
const WHATSAPP = /^https:\/\/wa\.me\/49151517451\?text=Hello/;

test("front page: no 'New shop' label, order steps and WhatsApp", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText(/new shop|nine (specialist )?shops/i)).toHaveCount(0);
  await expect(page.getByText("3. Pay on delivery")).toBeVisible();
  for (const id of ["whatsapp-float", "whatsapp-home"]) {
    const link = page.getByTestId(id);
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", WHATSAPP);
    await expect(link).toHaveAttribute("target", "_blank");
    await expect(link).toHaveAttribute("rel", /noopener/);
  }
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: "Chat with us" })).toHaveAttribute("href", WHATSAPP);
});

test("Gadgets is inside Mobiles & Electronics, not a separate menu entry", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const row = page.getByRole("navigation", { name: "Shop categories" });
  const menu = page.getByTestId("electronics-mega-menu");
  await page.getByTestId("electronics-menu-trigger").click();
  await expect(menu).toBeVisible();
  await expect(row.getByRole("link", { name: "Gadgets", exact: true })).toHaveCount(1); // only the one in the menu
  await menu.getByRole("link", { name: "Laptops" }).click();
  await expect(page).toHaveURL(/\/shops\/gadgets\/laptops$/);
  await expect(page.getByTestId("product-card").first()).toBeVisible();
});

test("phone menu lists Gadgets under Mobiles & Electronics", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await page.getByRole("navigation", { name: "Mobile navigation" }).getByRole("button", { name: "Open menu" }).click();
  const group = page.getByTestId("mobile-electronics-menu");
  await group.getByText("Gadgets", { exact: true }).click();
  await group.getByRole("link", { name: "All Gadgets" }).click();
  await expect(page).toHaveURL(/\/shops\/gadgets$/);
});

test("ordering with one address: reuse billing, WhatsApp never covers checkout", async ({ page }) => {
  const res = await page.request.post("/api/auth/register", {
    data: { name: "Ali Tester", email: `easy-${Date.now()}@example.test`, password: `Easy-pass-${Date.now()}` },
  });
  expect(res.status()).toBe(201);
  await page.goto(`/products/${PRODUCT_ID}`);
  await page.getByTestId("pdp-add-to-cart").click();
  await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 1 items");
  await page.goto("/checkout");
  await expect(page.getByTestId("whatsapp-float")).toHaveCount(0);
  const billing = page.locator("#panel-billing");
  await billing.getByLabel("Full name").fill("Ali Tester");
  await billing.getByLabel("Phone").fill("0151517451");
  await billing.getByLabel("Country").fill("Germany");
  await billing.getByLabel("City").fill("Berlin");
  await billing.getByLabel("State").fill("Berlin");
  await billing.getByLabel("Postal code").fill("10115");
  await billing.getByLabel("Street Address").fill("1 Test Street");
  await billing.getByRole("button", { name: "Save address" }).click();
  await page.getByRole("button", { name: "Use my billing address" }).click();
  await expect(page.getByTestId("address-status")).toContainText("Both addresses are saved");
  await expect(page.locator("#panel-shipping").getByLabel("City")).toHaveValue("Berlin");
  await page.getByTestId("payment-cod").check();
  await page.getByTestId("place-order").click();
  await expect(page).toHaveURL(/\/checkout\/success$/);
  const { orders } = await (await page.request.get("/api/orders")).json();
  expect(orders[0].shippingAddress).toMatchObject({ fullName: "Ali Tester", address: "1 Test Street", city: "Berlin" });
});
