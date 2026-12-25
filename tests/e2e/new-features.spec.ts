import { expect, test, type Page } from "@playwright/test";
import { auditA11y, clearClientState, expectNoHorizontalOverflow, PRODUCT_ID, trackConsole } from "./helpers";

const stamp = Date.now();
const user = { name: "Remove Shopper", email: `e2e-remove-${stamp}@example.test`, password: `E2e-pass-${stamp}` };
const address = { fullName: user.name, address: "1 Test Street", city: "Sample City", state: "Sample State", zipCode: "12345", country: "Testland", phone: "+15555550100" };

const german = async (page: Page) => {
  await page.getByRole("button", { name: "Deutsch" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", "de");
};

test.describe("Language", () => {
  test("English is the default, German is remembered, and English comes back", async ({ page }) => {
    const errors = trackConsole(page);
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await german(page);
    await expect(page.getByRole("heading", { level: 1 })).not.toContainText("Your Everyday Needs");
    await expect(page.getByRole("heading", { name: "Meistverkaufte Produkte" })).toBeVisible();
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("lang", "de");
    await page.waitForLoadState("networkidle");
    await page.getByRole("button", { name: "English" }).first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Your Everyday Needs");
    expect(errors).toEqual([]);
  });

  for (const width of [390, 1280]) {
    test(`German pages fit and stay accessible at ${width}px`, async ({ page }) => {
      const errors = trackConsole(page);
      await page.setViewportSize({ width, height: 850 });
      await page.goto("/");
      await page.waitForLoadState("networkidle");
      await german(page);
      for (const path of ["/", "/shops", "/shops/shoes", "/shops/leather/belts", "/checkout", "/contact", "/login"]) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await expectNoHorizontalOverflow(page);
        expect(await auditA11y(page), path).toEqual([]);
      }
      expect(errors).toEqual([]);
    });
  }
});

test.describe("New shops", () => {
  for (const [path, product] of [
    ["perfume/men", "Sauvage"],
    ["shoes/winter", "Winter Boots"],
    ["shoes/headbands", "Headband"],
    ["leather/winter-jackets", "Winter"],
    ["gaming/playstation-5", "PlayStation 5"],
    ["gaming/xbox", "Xbox"],
    ["computer/printers", "HP"],
    ["computer/scanners", "Canon"],
    ["movies/new-releases", "Spider-Man"],
    ["books/magazines", "National Geographic"],
    ["mobile-electronics/power-banks", "Anker"],
    ["mobile-electronics/cables", "Cable"],
  ]) {
    test(`/shops/${path} lists products`, async ({ page }) => {
      await page.goto(`/shops/${path}`);
      await expect(page.getByTestId("product-card").filter({ hasText: product }).first()).toBeVisible();
    });
  }

  test("the menu opens a shop from the row and one from More", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const nav = page.getByRole("navigation", { name: "Shop categories" });
    await nav.getByRole("link", { name: "Perfume" }).click();
    await expect(page).toHaveURL(/\/shops\/perfume$/);
    await nav.getByRole("button", { name: "More" }).click();
    await page.getByRole("menuitem", { name: "Movies" }).click();
    await expect(page).toHaveURL(/\/shops\/movies$/);
  });
});

test.describe.serial("Orders", () => {
  test("the chosen size is on the order, and Remove order takes it off the list and returns stock", async ({ page }) => {
    await clearClientState(page);
    await page.goto("/register");
    await page.getByLabel("Full name").fill(user.name);
    await page.getByLabel("Email").fill(user.email);
    await page.getByLabel("Password").fill(user.password);
    await page.getByRole("button", { name: "Create account" }).click();
    await expect(page.getByTestId("account-menu")).toBeVisible();

    const findShoe = async () => {
      const list = await (await page.request.get("/api/products?shop_category=shoes&search=Running&limit=5")).json();
      return list.products.find((p: { sizes?: string[] }) => p.sizes?.length);
    };
    const shoe = await findShoe();
    const size = shoe.sizes[1];
    const stock = async () => (await findShoe()).amount;
    const before = await stock();

    // A size chosen on one product does not stick to the next one.
    await page.goto("/shops/shoes");
    await page.waitForLoadState("networkidle");
    await page.getByTestId("product-card").first().getByRole("link").first().click();
    await expect(page).toHaveURL(/\/products\//);
    await page.locator("main").getByRole("combobox").filter({ hasText: "Select a size" }).click();
    await page.getByRole("option").first().click();
    await page.getByRole("navigation", { name: "Shop categories" }).getByRole("link", { name: "Perfume" }).click();
    await expect(page).toHaveURL(/\/shops\/perfume$/);
    await page.getByTestId("card-add-to-cart").first().click();
    const cart = await page.evaluate(() => JSON.parse(localStorage.getItem("cartItems") ?? "[]"));
    expect(cart).toHaveLength(1);
    expect(cart[0].selectedSize).toBeUndefined();
    await page.evaluate(() => localStorage.removeItem("cartItems"));

    // Through the real screens: choose a size, order it with cash on delivery.
    await page.goto(`/products/${shoe._id}`);
    await page.waitForLoadState("networkidle");
    await page.locator("main").getByRole("combobox").filter({ hasText: "Select a size" }).click();
    await page.getByRole("option", { name: size, exact: true }).click();
    await page.getByTestId("pdp-add-to-cart").click();
    await page.goto("/checkout");
    await page.getByTestId("payment-cod").check();
    const panel = page.locator("#panel-billing");
    await panel.getByLabel("Full name").fill(address.fullName);
    await panel.getByLabel("Phone").fill(address.phone);
    await panel.getByLabel("Country").fill(address.country);
    await panel.getByLabel("City").fill(address.city);
    await panel.getByLabel("State").fill(address.state);
    await panel.getByLabel("Postal code").fill(address.zipCode);
    await panel.getByLabel("Street Address").fill(address.address);
    await panel.getByRole("button", { name: "Save address" }).click();
    await page.getByRole("tab", { name: /Shipping address/ }).click();
    await page.getByRole("button", { name: /Use my billing address/ }).click();
    await page.getByTestId("place-order").click();
    await expect(page).toHaveURL(/\/checkout\/success$/, { timeout: 20_000 });
    expect(await stock()).toBe(before - 1);

    await page.goto("/profile/orders");
    await expect(page.getByTestId("order-item-variant").first()).toContainText(size);
    await expect(page.getByText("Product unavailable")).toHaveCount(0);

    // Changing one's mind keeps the order.
    await page.getByTestId("remove-order").click();
    await page.getByRole("button", { name: "Keep order" }).click();
    await expect(page.getByTestId("remove-order")).toHaveCount(1);

    await page.getByTestId("remove-order").click();
    await page.getByTestId("confirm-remove-order").click();
    await expect(page.getByRole("heading", { name: "No orders yet" })).toBeVisible();
    expect(await stock()).toBe(before);
    await page.reload();
    await expect(page.getByRole("heading", { name: "No orders yet" })).toBeVisible();
  });

  test("an order can only be removed by its owner", async ({ request }) => {
    const response = await request.delete(`/api/orders/${PRODUCT_ID}?remove=true`);
    expect(response.status()).toBe(401);
  });
});
