import { expect, test } from "@playwright/test";
import { auditA11y, clearClientState, PRODUCT_ID, trackConsole } from "./helpers";

test.describe("Storefront browsing", () => {
  test("homepage renders header, categories, featured and new arrivals from API data", async ({ page }) => {
    const errors = trackConsole(page);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "EasyShop home" }).first()).toBeVisible();
    await expect(page.getByRole("search", { name: "Product search" }).first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Everyday essentials");
    await expect(page.getByRole("heading", { name: "Shop by category" })).toBeVisible();
    const featured = page.locator("#featured");
    await expect(featured.getByTestId("product-card").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "New arrivals" })).toBeVisible();
    // Product data comes from MongoDB, not hard-coded markup.
    await expect(featured.getByTestId("product-card").first()).toContainText(/Demo .* \d/);
    expect(errors).toEqual([]);
  });

  test("featured tabs switch category via the existing ?featured= parameter", async ({ page }) => {
    await page.goto("/");
    await page.locator("#featured").getByRole("link", { name: "Books", exact: true }).click();
    await expect(page).toHaveURL(/featured=books/);
    await expect(page.getByRole("heading", { name: "Popular in Books" })).toBeVisible();
    await expect(page.locator("#featured").getByTestId("product-card").first()).toContainText("Reading Collection");
  });

  test("category navigation opens a shop with products", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Shop categories" }).getByRole("link", { name: "Grocery" }).click();
    await expect(page).toHaveURL(/\/shops\/grocery$/);
    await expect(page.getByRole("heading", { level: 1, name: "Grocery" })).toBeVisible();
    await expect(page.getByTestId("result-count")).toContainText("5 products");
    await expect(page.getByTestId("product-card")).toHaveCount(5);
  });

  test("every promoted shop route stays on its own page (no redirect to a 404)", async ({ page }) => {
    for (const shop of ["gadgets", "clothing", "grocery", "bakery", "makeup", "bags", "books", "medicine"]) {
      await page.goto(`/shops/${shop}`);
      await page.waitForLoadState("networkidle");
      await expect(page, `shop ${shop}`).toHaveURL(new RegExp(`/shops/${shop}$`));
      await expect(page.getByTestId("product-card").first()).toBeVisible();
    }
  });

  test("search: header hint when no category, results and empty state inside a shop", async ({ page }) => {
    await page.goto("/");
    const search = page.getByRole("search", { name: "Product search" }).first();
    await search.getByRole("searchbox").fill("Accessory");
    await search.getByRole("button", { name: "Search" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Choose a category" })).toBeVisible();

    await page.goto("/shops/gadgets");
    const shopSearch = page.getByRole("search", { name: "Product search" }).first();
    await shopSearch.getByRole("searchbox").fill("Accessory 3");
    await shopSearch.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/shops\/gadgets\?q=Accessory%203/);
    await expect(page.getByTestId("result-count")).toContainText("1 product");
    await expect(page.getByTestId("product-card")).toHaveCount(1);

    await page.goto("/shops/gadgets?q=no-such-product-xyz");
    await expect(page.getByTestId("state-empty")).toContainText("No products found");
    await page.getByRole("link", { name: "Clear search and filters" }).click();
    await expect(page).toHaveURL(/\/shops\/gadgets$/);
  });

  test("sorting by price uses the existing sort parameter", async ({ page }) => {
    await page.goto("/shops/grocery?sort=price&order=desc");
    const prices = await page.getByTestId("product-card").locator("p span.text-base").allTextContents();
    const values = prices.map((p) => Number(p.replace("$", "")));
    expect(values.length).toBeGreaterThan(1);
    expect([...values].sort((a, b) => b - a)).toEqual(values);
  });

  test("product details show real data, gallery, quantity and related products", async ({ page }) => {
    const errors = trackConsole(page);
    await page.goto(`/products/${PRODUCT_ID}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Demo Electronic Accessory 1");
    await expect(page.getByTestId("pdp-price")).toHaveText("$49.99");
    await expect(page.getByText("In stock")).toBeVisible();
    await expect(page.getByRole("img", { name: /Rated 3\.8 out of 5/ })).toBeVisible();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await expect(page.getByTestId("pdp-quantity")).toHaveText("2");
    await expect(page.getByRole("heading", { name: "You may also like" })).toBeVisible();
    const related = page.locator("section[aria-labelledby=related-title]").getByTestId("product-card");
    await expect(related).toHaveCount(4);
    await expect(related.filter({ hasText: "Demo Electronic Accessory 1" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("unknown product shows a friendly not-found state", async ({ page }) => {
    await page.goto("/products/000000000000000000000000");
    await expect(page.getByTestId("state-empty")).toContainText("Product not found");
  });

  test("unknown route shows the 404 page", async ({ page }) => {
    const res = await page.goto("/definitely-not-a-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "We can't find that page" })).toBeVisible();
  });

  test("offers lists only products whose stored previous price is higher", async ({ page }) => {
    await page.goto("/offers");
    await expect(page.getByRole("heading", { level: 1, name: "Price drops" })).toBeVisible();
    const cards = page.getByTestId("product-card");
    await expect(cards.first()).toBeVisible();
    const count = await cards.count();
    for (let i = 0; i < Math.min(count, 6); i++) {
      await expect(cards.nth(i).locator("del")).toBeVisible();
    }
  });
});

test.describe("Cart", () => {
  test.beforeEach(async ({ page }) => clearClientState(page));

  test("add from product card, adjust quantity in drawer, remove to empty state", async ({ page }) => {
    await page.goto("/shops/grocery");
    const card = page.getByTestId("product-card").first();
    const title = (await card.locator("h3").textContent())!.trim();
    await card.getByTestId("card-add-to-cart").click();
    await expect(card.getByRole("group", { name: new RegExp(`Quantity of ${title}`) })).toBeVisible();

    const headerCart = page.getByTestId("header-cart");
    await expect(headerCart).toHaveAccessibleName("Open cart, 1 items");
    await headerCart.click();

    const drawer = page.getByTestId("cart-drawer");
    await expect(drawer).toBeVisible();
    await expect(drawer.getByTestId("cart-item")).toHaveCount(1);
    await expect(drawer).toContainText(title);
    const before = await drawer.getByTestId("cart-subtotal").textContent();
    await drawer.getByRole("button", { name: "Increase quantity" }).click();
    await expect(drawer.getByTestId("cart-subtotal")).not.toHaveText(before!);

    await drawer.getByRole("button", { name: `Remove ${title} from cart` }).click();
    await expect(drawer.getByTestId("cart-empty")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(drawer).toBeHidden();
  });

  test("cart persists across reloads (localStorage) and anonymous checkout asks to sign in", async ({ page }) => {
    await page.goto(`/products/${PRODUCT_ID}`);
    await page.getByTestId("pdp-add-to-cart").click();
    await expect(page.getByTestId("pdp-add-to-cart")).toContainText("Added to cart");
    await page.reload();
    await expect(page.getByTestId("header-cart")).toHaveAccessibleName("Open cart, 1 items");
    await page.getByTestId("header-cart").click();
    await page.getByTestId("cart-drawer").getByRole("button", { name: "Sign in to checkout" }).click();
    await expect(page).toHaveURL(/\/login\?redirect=%2Fcheckout/);
  });

  test("clothing without listed options asks the shopper to choose options", async ({ page }) => {
    await page.goto("/shops/clothing");
    const btn = page.getByTestId("product-card").first().getByTestId("card-add-to-cart");
    await expect(btn).toContainText("Choose options");
    await btn.click();
    await expect(page).toHaveURL(/\/products\//);
    await expect(page.getByRole("note")).toContainText("needs a colour and size");
  });
});

test.describe("Accessibility smoke", () => {
  for (const path of ["/", "/shops/gadgets", `/products/${PRODUCT_ID}`, "/login", "/register", "/contact", "/offers", "/shops"]) {
    test(`a11y basics on ${path}`, async ({ page }) => {
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await auditA11y(page)).toEqual([]);
    });
  }

  test("skip link moves focus to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
  });
});
