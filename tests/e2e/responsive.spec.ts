import { expect, test } from "@playwright/test";
import { expectNoHorizontalOverflow, PRODUCT_ID } from "./helpers";

const widths = [390, 768, 1024, 1440, 1920];
const pages = ["/", "/shops", "/shops/gadgets", "/shops/books", `/products/${PRODUCT_ID}`, "/login", "/register", "/offers", "/contact"];

for (const width of widths) {
  test.describe(`viewport ${width}px`, () => {
    test.use({ viewport: { width, height: 900 } });

    test("no horizontal overflow and no broken images", async ({ page }) => {
      for (const path of pages) {
        await page.goto(path);
        await page.waitForLoadState("networkidle");
        await expectNoHorizontalOverflow(page);
        const broken = await page.evaluate(async () => {
          for (let y = 0; y < document.body.scrollHeight; y += 700) {
            window.scrollTo(0, y);
            await new Promise((r) => setTimeout(r, 80));
          }
          await new Promise((r) => setTimeout(r, 400));
          return [...document.images]
            .filter((i) => i.complete && i.naturalWidth === 0)
            .map((i) => i.currentSrc || i.src);
        });
        expect(broken, `broken images on ${path}`).toEqual([]);
      }
    });

    test("navigation pattern matches the breakpoint", async ({ page }) => {
      await page.goto("/");
      const bottomBar = page.getByRole("navigation", { name: "Mobile navigation" });
      const categoryRow = page.getByRole("navigation", { name: "Shop categories" });
      if (width < 768) {
        await expect(bottomBar).toBeVisible();
        await expect(categoryRow).toBeHidden();
        await bottomBar.getByRole("button", { name: "Open menu" }).click();
        const menu = page.getByRole("dialog", { name: "Main menu" });
        await expect(menu).toBeVisible();
        await menu.getByRole("link", { name: "Books" }).click();
        await expect(page).toHaveURL(/\/shops\/books$/);
        await expect(menu).toBeHidden();
      } else if (width < 1024) {
        await expect(bottomBar).toBeHidden();
        await page.getByRole("banner").getByRole("button", { name: "Open menu" }).click();
        await expect(page.getByRole("dialog", { name: "Main menu" })).toBeVisible();
        await page.keyboard.press("Escape");
        await expect(page.getByRole("dialog", { name: "Main menu" })).toBeHidden();
      } else {
        await expect(categoryRow).toBeVisible();
        await expect(bottomBar).toBeHidden();
      }
    });

    test("layout is stable after load (CLS)", async ({ page }) => {
      await page.goto("/");
      const cls = await page.evaluate(
        () =>
          new Promise<number>((resolve) => {
            let total = 0;
            new PerformanceObserver((list) => {
              for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) {
                if (!e.hadRecentInput) total += e.value;
              }
            }).observe({ type: "layout-shift", buffered: true });
            setTimeout(() => resolve(total), 2500);
          })
      );
      expect(cls).toBeLessThan(0.1);
    });
  });
}
