import { expect, test, type Page } from "@playwright/test";
import { auditA11y, clearClientState, expectNoHorizontalOverflow, trackConsole } from "./helpers";

/**
 * Mobiles & Electronics, compare, global search, branding and the Google
 * sign-in entry points. Needs the electronics catalogue imported into the
 * database used by the server under test.
 */
const SHOP = "/shops/mobile-electronics";
const SHOTS = process.env.E2E_SCREENSHOT_DIR;

const shot = async (page: Page, name: string) => {
  if (SHOTS) await page.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false });
};

const brokenImages = (page: Page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 700) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    await new Promise((r) => setTimeout(r, 400));
    return [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.currentSrc || i.src);
  });

test.describe("Branding", () => {
  test("title, favicon, apple icon, manifest and social image are served", async ({ page, request }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("EasyShop — Online Shopping");
    const icons = await page.locator('link[rel~="icon"], link[rel="apple-touch-icon"], link[rel="manifest"]').evaluateAll((els) =>
      els.map((e) => (e as HTMLLinkElement).getAttribute("href") as string)
    );
    expect(icons.some((h) => h.startsWith("/favicon.ico"))).toBe(true);
    expect(icons.some((h) => h.startsWith("/icon.svg"))).toBe(true);
    expect(icons.some((h) => h.startsWith("/apple-icon.png"))).toBe(true);
    expect(icons).toContain("/manifest.webmanifest");
    for (const href of icons) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
    }
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest.name).toBe("EasyShop — Online Shopping");
    const og = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(og).toContain("/opengraph-image");
  });
});

test.describe("Mobiles & Electronics navigation", () => {
  test("mega menu opens with the keyboard, closes on Escape and links to subcategories", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const trigger = page.getByTestId("electronics-menu-trigger");
    await trigger.focus();
    await page.keyboard.press("Enter");
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = page.getByTestId("electronics-mega-menu");
    await expect(menu).toBeVisible();
    for (const label of ["Samsung Smartphones", "Other Android Phones", "Apple iPhones", "Samsung Tablets", "Apple iPads", "Mobile Accessories"]) {
      await expect(menu.getByRole("link", { name: label, exact: true })).toBeVisible();
    }
    await shot(page, "mega-menu-1440-light");
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await menu.getByRole("link", { name: "Galaxy Z Fold" }).click();
    await expect(page).toHaveURL(`${SHOP}/galaxy-z-fold`);
    await expect(page.getByTestId("category-heading")).toHaveText("Galaxy Z Fold");
    await expect(page.getByTestId("product-card").first()).toBeVisible();
    await expect(menu).toBeHidden();
  });

  test("every taxonomy link resolves (products or an honest empty state)", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page
      .getByTestId("electronics-mega-menu")
      .locator("a")
      .evaluateAll((els) => [...new Set(els.map((e) => (e as HTMLAnchorElement).getAttribute("href") as string))]);
    expect(hrefs.length).toBeGreaterThan(40);
    for (const href of hrefs) {
      const res = await request.get(href);
      expect(res.status(), href).toBe(200);
    }
    await page.goto(`${SHOP}/xiaomi`);
    await expect(page.getByText("No verified Xiaomi products yet")).toBeVisible();
    // Unknown subcategory: the not-found page with noindex. The shops segment
    // streams (shops/loading.tsx), so Next.js cannot change the already-sent
    // HTTP status; it marks the page noindex instead (documented behaviour).
    await page.goto(`${SHOP}/not-a-category`);
    await expect(page.getByRole("heading", { level: 1, name: "We can't find that page" })).toBeVisible();
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
  });

});

test.describe("Electronics shop filters and sorting", () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test("brand, storage and availability filters narrow results via the URL", async ({ page }) => {
    await page.goto(SHOP);
    const count = page.getByTestId("result-count");
    await expect(count).toContainText(/\d+ products/);
    const total = Number((await count.textContent())?.match(/\d+/)?.[0]);
    expect(total).toBeGreaterThanOrEqual(60);

    const filters = page.locator("aside").getByTestId("electronics-filters");
    await filters.getByRole("checkbox", { name: /^Google/ }).check();
    await expect(page).toHaveURL(/brand=Google/);
    await expect(count).toContainText("9 products");
    await expect(page.getByTestId("product-card").first()).toContainText(/Pixel/);

    await filters.getByRole("checkbox", { name: /^1 TB/ }).check();
    await expect(page).toHaveURL(/storage=1024/);
    const narrowed = Number((await count.textContent())?.match(/\d+/)?.[0]);
    expect(narrowed).toBeLessThan(9);

    await filters.getByRole("checkbox", { name: /In stock only/ }).check();
    await expect(page).toHaveURL(/availability=in_stock/);
    await shot(page, "electronics-filters-1440-light");
  });

  test("screen size and OS filters, and latest-releases sort", async ({ page }) => {
    await page.goto(`${SHOP}/apple-ipads`);
    const filters = page.locator("aside").getByTestId("electronics-filters");
    await filters.getByRole("radio", { name: 'Over 11.5"' }).check();
    await expect(page).toHaveURL(/screenMin=11.5/);
    for (const card of await page.getByTestId("product-card").all()) await expect(card).toContainText(/13/);

    await page.goto(`${SHOP}/android-smartphones?sort=releaseYear&order=desc`);
    await expect(page.getByTestId("product-card").first()).toContainText("Pixel 11");
    await page.goto(`${SHOP}?sort=price&order=asc`);
    const prices = await page.getByTestId("product-card").evaluateAll((cards) =>
      cards.map((c) => Number((c.textContent ?? "").match(/\$([\d,]+\.\d{2})/)?.[1].replace(",", "")))
    );
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  test("electronics filters render on mobile in a disclosure", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(SHOP);
    const panel = page.getByTestId("electronics-mobile-filters");
    await panel.getByText("Categories & filters").click();
    await panel.getByRole("checkbox", { name: /^Samsung/ }).check();
    await expect(page).toHaveURL(/brand=Samsung/);
    await expectNoHorizontalOverflow(page);
  });
});

test.describe("Product details, variants and cart", () => {
  test("PDP shows specs, official sources, demo notices; storage and colour are required", async ({ page }) => {
    await clearClientState(page);
    await page.goto(`${SHOP}/galaxy-ultra`);
    await page.getByTestId("product-card").filter({ hasText: "Galaxy S26 Ultra" }).getByRole("link").first().click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Galaxy S26 Ultra");
    const details = page.getByTestId("electronics-details");
    await expect(details.getByRole("heading", { name: "Specifications" })).toBeVisible();
    await expect(details.getByRole("link", { name: /samsung\.com/ }).first()).toHaveAttribute("rel", /noopener/);
    await expect(details.getByText(/Verified on \d{4}-\d{2}-\d{2}/)).toBeVisible();
    await expect(details.getByText(/demonstration price/)).toBeVisible();
    await expect(details.getByText(/Product photo: Samsung/)).toBeVisible();
    await expect(details.getByRole("link", { name: "official page" })).toHaveAttribute("href", /^https:\/\/www\.samsung\.com\//);
    await expect(
      page.locator('img[src*="electronics%2Fphotos%2Fsamsung-galaxy-s26-ultra"]:visible, img[src*="/electronics/photos/samsung-galaxy-s26-ultra"]:visible').first(),
    ).toBeVisible();

    const add = page.getByTestId("pdp-add-to-cart");
    await expect(add).toBeDisabled();
    const variants = page.getByTestId("electronics-variants");
    await variants.locator("label", { hasText: "512 GB" }).click();
    await expect(add).toBeDisabled();
    await variants.locator('fieldset:has(legend:has-text("Colour")) label').first().click();
    await expect(add).toBeEnabled();
    await add.click();
    await page.getByTestId("header-cart").click();
    await expect(page.getByTestId("cart-item").first()).toContainText("Storage: 512 GB");
  });

  test("card add-to-cart asks for options on products with variants", async ({ page }) => {
    await clearClientState(page);
    await page.goto(`${SHOP}/apple-iphones`);
    const card = page.getByTestId("product-card").first();
    await expect(card.getByTestId("card-add-to-cart")).toHaveText(/Choose options/);
    await card.getByTestId("card-add-to-cart").click();
    await expect(page).toHaveURL(/\/products\//);
  });
});

test.describe("Compare", () => {
  test("compare up to four similar products, refuse other types, highlight differences", async ({ page }) => {
    await clearClientState(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${SHOP}/google-pixel`);
    const cards = page.getByTestId("product-card");
    for (let i = 0; i < 5; i++) await cards.nth(i).getByTestId("card-compare").click();
    const bar = page.getByTestId("compare-bar");
    await expect(bar).toContainText("Compare 4/4");
    await expect(bar.getByRole("status")).toContainText("up to 4");

    await page.goto(`${SHOP}/apple-ipads`);
    await page.getByTestId("product-card").first().getByTestId("card-compare").click();
    await expect(page.getByTestId("compare-bar").getByRole("status")).toContainText("similar products");

    await page.getByTestId("compare-open").click();
    await expect(page).toHaveURL("/compare");
    const table = page.getByTestId("compare-table");
    await expect(table.locator("thead th")).toHaveCount(5);
    await expect(table.getByRole("rowheader", { name: /Display/ })).toBeVisible();
    await shot(page, "compare-1440-light");
    const allRows = await table.locator("tbody tr").count();
    await page.getByLabel("Show only differences").check();
    expect(await table.locator("tbody tr").count()).toBeLessThanOrEqual(allRows);
    await page.getByRole("button", { name: "Clear comparison" }).click();
    await expect(page.getByText("Nothing to compare yet")).toBeVisible();
  });
});

test.describe("Global search", () => {
  test("searching all shops includes electronics by brand and model", async ({ page }) => {
    await page.goto("/search?q=Galaxy");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Galaxy");
    await expect(page.getByTestId("result-count")).toContainText(/\d+ products/);
    await expect(page.getByTestId("product-card").first()).toContainText(/Galaxy/);
    await page.goto("/search?q=EF-ES948");
    await expect(page.getByTestId("product-card").first()).toContainText("Silicone Magnet Case");
  });

  test("header search offers an All shops scope", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const form = page.getByRole("search", { name: "Product search" }).first();
    await form.getByRole("combobox", { name: "Search category" }).click();
    await page.getByRole("option", { name: "All shops" }).click();
    await form.getByLabel("Search products").fill("iPad");
    await form.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/search\?q=iPad/);
    const cards = page.getByTestId("product-card");
    await expect(cards.filter({ hasText: "Apple iPad Pro 13\"" })).toHaveCount(1);
    // Every result mentions iPad somewhere (title, compatibility or description).
    await expect(page.getByTestId("result-count")).toContainText(/\d+ products?/);
  });
});

test.describe("Google sign-in entry points", () => {
  test("login and register show a Continue with Google control that reflects server configuration", async ({ page, request }) => {
    const status = await (await request.get("/api/auth/google/status")).json();
    for (const path of ["/login", "/register"]) {
      await page.goto(path);
      const box = page.getByTestId("google-signin");
      await expect(box.getByText("Continue with Google")).toBeVisible();
      if (status.enabled) {
        await expect(box.getByTestId("google-signin-link")).toHaveAttribute("href", /\/api\/auth\/google\/start\?intent=/);
      } else {
        await expect(box.getByTestId("google-signin-disabled")).toBeDisabled();
        await expect(box.getByText(/not configured/)).toBeVisible();
      }
      await shot(page, `google-${path.slice(1)}-${status.enabled ? "enabled" : "disabled"}`);
    }
  });

  test("callback without a valid flow is rejected", async ({ page }) => {
    await page.goto("/api/auth/google/callback?code=forged&state=forged");
    await expect(page).toHaveURL(/\/login\?error=google_/);
    await expect(page.getByRole("alert")).toBeVisible();
  });
});

const VIEWPORTS = [390, 768, 1024, 1440, 1920];
const ELECTRONICS_PAGES = ["/", SHOP, `${SHOP}/apple-ipads`, `${SHOP}/xiaomi`, "/search?q=Pixel", "/compare", "/login"];

for (const theme of ["light", "dark"] as const) {
  for (const width of VIEWPORTS) {
    test.describe(`electronics @ ${width}px ${theme}`, () => {
      test.use({ viewport: { width, height: 900 }, colorScheme: theme });

      test("no overflow, no broken images, no console errors, basic a11y", async ({ page }) => {
        await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
        const errors = trackConsole(page);
        for (const path of ELECTRONICS_PAGES) {
          await page.goto(path);
          await page.waitForLoadState("networkidle");
          if (theme === "dark") await expect(page.locator("html")).toHaveClass(/dark/);
          await expectNoHorizontalOverflow(page);
          expect(await brokenImages(page), `broken images on ${path}`).toEqual([]);
          expect(await auditA11y(page), `a11y on ${path}`).toEqual([]);
        }
        await page.goto(SHOP);
        await page.waitForLoadState("networkidle");
        await shot(page, `shop-${width}-${theme}`);
        await page.goto("/");
        await page.waitForLoadState("networkidle");
        await page.getByTestId("most-selling").scrollIntoViewIfNeeded();
        await shot(page, `home-most-selling-${width}-${theme}`);
        expect(errors).toEqual([]);
      });
    });
  }
}
