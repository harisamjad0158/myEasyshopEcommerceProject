import { devices, expect, Page, test } from "@playwright/test";
import { expectNoHorizontalOverflow, PRODUCT_ID, trackConsole } from "./helpers";

// Android Chrome emulation: touch taps, mobile viewport and user agent.
// Creates accounts and orders: run against the isolated test stack only.
const phones = {
  "Pixel 7": devices["Pixel 7"],
  "small Galaxy (360px)": { ...devices["Galaxy S9+"], viewport: { width: 360, height: 640 } },
};
const SHOTS = process.env.ANDROID_SHOTS;
let counter = 0;

const signUp = async (page: Page) => {
  const res = await page.request.post("/api/auth/register", {
    data: {
      name: "Ali Tester",
      email: `android-${Date.now()}-${process.pid}-${counter++}@example.test`,
      password: `Droid-pass-${Date.now()}`,
    },
  });
  expect(res.status()).toBe(201);
};

for (const [name, phone] of Object.entries(phones)) {
  const { userAgent, viewport, deviceScaleFactor, isMobile, hasTouch } = phone;
  const width = viewport.width;

  test.describe(`Android ${name}`, () => {
    test.use({ userAgent, viewport, deviceScaleFactor, isMobile, hasTouch });

    const shot = async (page: Page, label: string) => {
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/${width}-${label}.png` });
    };
    const bottomBar = (page: Page) => page.getByRole("navigation", { name: "Mobile navigation" });

    test("every page fits the screen, with images and no script errors", async ({ page }) => {
      test.setTimeout(90_000);
      const errors = trackConsole(page);
      await signUp(page);
      const pages = [
        "/", "/shops", "/shops/gadgets", "/shops/clothing", "/shops/mobile-electronics", `/products/${PRODUCT_ID}`,
        "/offers", "/contact", "/compare", "/checkout", "/profile", "/profile/orders", "/profile/wishlists",
        "/profile/change-password", "/login", "/register",
      ];
      const problems: string[] = [];
      for (const path of pages) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await shot(page, `page${path.replace(/\W+/g, "-")}`);
        const result = await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 600) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 50));
          }
          await new Promise((r) => setTimeout(r, 400));
          return {
            overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
            broken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).map((i) => i.src),
          };
        });
        if (result.overflow > 1) problems.push(`${path}: ${result.overflow}px too wide`);
        if (result.broken.length) problems.push(`${path}: broken ${result.broken.join(", ")}`);
      }
      expect(problems).toEqual([]);
      expect(errors).toEqual([]);
    });

    test("bottom bar, main menu, theme, search and sign out respond to taps", async ({ page }) => {
      await signUp(page);
      await page.goto("/");
      await bottomBar(page).getByRole("button", { name: "Open menu" }).tap();
      const menu = page.getByRole("dialog", { name: "Main menu" });
      await expect(menu).toBeVisible();
      await shot(page, "menu");
      await menu.getByRole("button", { name: "Toggle theme" }).tap();
      await page.getByRole("menuitem", { name: "Dark" }).tap();
      await expect(page.locator("html")).toHaveClass(/dark/);
      await shot(page, "menu-dark");
      await menu.getByRole("link", { name: "Clothing" }).tap();
      await expect(page).toHaveURL(/\/shops\/clothing$/);
      await expect(menu).toHaveCount(0);

      await page.getByRole("combobox", { name: "Search category" }).filter({ visible: true }).tap();
      await page.getByRole("option", { name: "All shops" }).tap();
      const search = page.getByRole("searchbox", { name: "Search products" }).filter({ visible: true });
      await search.tap();
      await search.fill("iphone");
      await search.press("Enter");
      await expect(page).toHaveURL(/iphone/i);
      await expect(page.locator("main").getByRole("link", { name: /iphone/i }).first()).toBeVisible();
      await shot(page, "search");

      // Account button in the bottom bar: every link, then a real sign out.
      for (const [link, url] of [
        ["Profile", /\/profile$/],
        ["My Orders", /\/profile\/orders$/],
        ["My Wishlists", /\/profile\/wishlists$/],
        ["Check out", /\/checkout$/],
      ] as const) {
        await bottomBar(page).getByRole("button", { name: "Account menu" }).tap();
        await page.getByTestId("mobile-account-menu").getByRole("link", { name: link }).tap();
        await expect(page).toHaveURL(url);
        await expect(page.getByTestId("mobile-account-menu")).toHaveCount(0);
      }
      await bottomBar(page).getByRole("button", { name: "Account menu" }).tap();
      await shot(page, "account");
      await page.getByTestId("mobile-account-menu").getByRole("button", { name: "Sign out" }).tap();
      await page.getByRole("dialog").getByRole("button", { name: "Sign out" }).tap();
      await expect(page).toHaveURL(/\/login/);
      expect((await page.request.get("/api/auth/me")).status()).toBe(401);
      await expect(bottomBar(page).getByRole("button", { name: "Sign in" })).toBeVisible();
    });

    test("filter panel sorts products and always closes", async ({ page }) => {
      await page.goto("/shops/clothing");
      const panel = page.getByTestId("mobile-filter");
      const openFilter = () => page.getByRole("button", { name: "Filter", exact: true }).tap();
      await openFilter();
      await panel.getByRole("button", { name: "Close filters" }).dispatchEvent("click"); // mid-animation
      await expect(panel).toHaveCount(0);
      await openFilter();
      await panel.getByRole("button", { name: "SortBy" }).tap();
      await shot(page, "filter");
      await panel.getByText("Price (High to Low)").tap();
      await expect(page).toHaveURL(/sort=price&order=desc/);
      await expect(panel).toHaveCount(0);
      // The sorted products replace loading placeholders, so wait for them.
      await expect(async () => {
        const prices = (await page.getByTestId("product-card").locator("p span.text-base").allTextContents())
          .map((p) => Number(p.replace("$", "")));
        expect(prices.length).toBeGreaterThan(1);
        expect(prices).toEqual([...prices].sort((a, b) => b - a));
      }).toPass({ timeout: 10_000 });
    });

    test("clothing size, cart drawer, addresses and cash on delivery", async ({ page }) => {
      await signUp(page);
      await page.goto("/shops/clothing");
      await page.getByTestId("product-card").first().getByRole("link", { name: /Demo Clothing Item/ }).tap();
      await expect(page).toHaveURL(/\/products\//);
      const add = page.getByTestId("pdp-add-to-cart");
      await expect(add).toBeDisabled();
      await page.locator("main").getByRole("combobox").filter({ hasText: "Select a size" }).tap();
      await page.getByRole("option", { name: /md/i }).tap();
      await add.tap();
      await page.getByTestId("header-cart").tap();
      await shot(page, "cart");
      await page.getByTestId("cart-drawer").getByRole("button", { name: "Checkout" }).tap();
      await expect(page).toHaveURL(/\/checkout$/);

      for (const panelId of ["#panel-billing", "#panel-shipping"]) {
        const panel = page.locator(panelId);
        await expect(panel).toBeVisible();
        await panel.getByLabel("Full name").fill("Ali Tester");
        await panel.getByLabel("Phone").fill("0151517451");
        await panel.getByLabel("Country").fill("Germany");
        await panel.getByLabel("City").fill("Berlin");
        await panel.getByLabel("State").fill("Berlin");
        await panel.getByLabel("Postal code").fill("10115");
        await panel.getByLabel("Street Address").fill("1 Test Street");
        await panel.getByRole("button", { name: "Save address" }).tap();
        // The confirmation must be on screen, not scrolled away above the form.
        await expect(page.getByTestId("address-status")).toBeInViewport();
        await shot(page, `saved${panelId.slice(6)}`);
      }
      await page.getByTestId("payment-cod").tap();
      await page.getByTestId("place-order").scrollIntoViewIfNeeded();
      await shot(page, "payment");
      await expectNoHorizontalOverflow(page);
      await page.getByTestId("place-order").tap();
      await expect(page).toHaveURL(/\/checkout\/success$/);
      await page.getByRole("link", { name: "View my orders" }).tap();
      await expect(page.getByRole("heading", { name: "My Orders" })).toBeVisible();
      await expectNoHorizontalOverflow(page);
      await shot(page, "orders");
    });
  });
}
