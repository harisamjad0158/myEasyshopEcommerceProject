import { expect, test, type Page } from "@playwright/test";
import { auditA11y, expectNoHorizontalOverflow, trackConsole } from "./helpers";

const productPath = async (page: Page, query: string) => {
  const { products } = await (await page.request.get(`/api/products?${query}`)).json();
  return products as { _id: string; title: string; image: string[] }[];
};
const openPhone = async (page: Page) => {
  const [phone] = await productPath(page, "shop_category=mobile-electronics&limit=1");
  await page.goto(`/products/${phone._id}`);
  await page.waitForLoadState("networkidle");
  await page.getByTestId("open-viewer").first().click();
  const viewer = page.getByTestId("image-viewer");
  await expect(viewer).toBeVisible();
  return viewer;
};
const zoomLevel = async (page: Page) => Number((await page.getByTestId("zoom-level").textContent())!.replace("%", ""));

test.describe("Product image viewer", () => {
  test("zooms with buttons, wheel, click and keys, pans, and closes with Escape", async ({ page }) => {
    const errors = trackConsole(page);
    const viewer = await openPhone(page);
    await expect(viewer.getByRole("button", { name: "Zoom out" })).toBeDisabled();
    await viewer.getByRole("button", { name: "Zoom in" }).click();
    expect(await zoomLevel(page)).toBe(150);
    await viewer.getByRole("button", { name: "Zoom out" }).click();
    expect(await zoomLevel(page)).toBe(100);

    const stage = viewer.getByTestId("viewer-stage");
    const box = (await stage.boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -400);
    await expect.poll(() => zoomLevel(page)).toBeGreaterThan(150);

    // Dragging moves the zoomed image.
    const image = stage.locator("img");
    const before = await image.evaluate((el) => el.style.transform);
    await page.mouse.down();
    await page.mouse.move(x + 60, y + 30, { steps: 4 });
    await page.mouse.up();
    expect(await image.evaluate((el) => el.style.transform)).not.toBe(before);

    await viewer.getByRole("button", { name: "Reset zoom" }).click();
    expect(await zoomLevel(page)).toBe(100);
    await page.mouse.click(x, y);
    expect(await zoomLevel(page)).toBe(250);
    await page.mouse.click(x, y);
    expect(await zoomLevel(page)).toBe(100);
    await page.keyboard.press("+");
    expect(await zoomLevel(page)).toBe(150);
    await page.keyboard.press("0");
    expect(await zoomLevel(page)).toBe(100);

    await page.keyboard.press("Escape");
    await expect(viewer).toHaveCount(0);
    await expect(page.getByTestId("open-viewer").first()).toBeFocused();
    expect(errors).toEqual([]);
  });

  test("steps through several images with arrows, buttons and thumbnails", async ({ page }) => {
    const several = (await productPath(page, "search=Z207")).find((p) => p.image.length > 1);
    expect(several, "a product with several images").toBeTruthy();
    await page.goto(`/products/${several!._id}`);
    await page.waitForLoadState("networkidle");
    await page.getByTestId("open-viewer").first().click();
    const viewer = page.getByTestId("image-viewer");
    const count = several!.image.length;
    await expect(viewer.getByRole("status")).toContainText(`Image 1 of ${count}`);
    await page.keyboard.press("ArrowRight");
    await expect(viewer.getByRole("status")).toContainText(`Image 2 of ${count}`);
    await viewer.getByRole("button", { name: "Previous image" }).click();
    await expect(viewer.getByRole("status")).toContainText(`Image 1 of ${count}`);
    await viewer.getByRole("button", { name: "Show image 2" }).click();
    await expect(viewer.getByRole("status")).toContainText(`Image 2 of ${count}`);
  });

  test("the mouse magnifies the photo on the product page", async ({ page }) => {
    const [phone] = await productPath(page, "shop_category=mobile-electronics&limit=1");
    await page.goto(`/products/${phone._id}`);
    await page.getByTestId("open-viewer").first().hover();
    await expect
      .poll(() => page.getByTestId("open-viewer").first().locator("img").evaluate((el) => getComputedStyle(el).transform))
      .toBe("matrix(2, 0, 0, 2, 0, 0)");
  });
});

test.describe("Product image viewer on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("two fingers zoom in", async ({ page }) => {
    const viewer = await openPhone(page);
    await expectNoHorizontalOverflow(page);
    const box = (await viewer.getByTestId("viewer-stage").boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", gap?: number) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: gap === undefined ? [] : [{ x: x - gap, y, id: 1 }, { x: x + gap, y, id: 2 }],
      });
    await touch("touchStart", 30);
    for (const gap of [45, 60, 75, 90]) await touch("touchMove", gap);
    await touch("touchEnd");
    expect(await zoomLevel(page)).toBeGreaterThan(200);
  });
});

test.describe("Search suggestions", () => {
  test("lists matching products while typing and opens the chosen one", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    const field = page.getByRole("searchbox", { name: "Search products" }).filter({ visible: true }).first();
    await field.pressSequentially("galaxy s26");
    const list = page.getByRole("list", { name: "Product suggestions" }).filter({ visible: true });
    await expect(list.getByRole("link").first()).toContainText(/Galaxy S26/);
    expect(await auditA11y(page)).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(list).toHaveCount(0);
    await field.pressSequentially(" ultra");
    await list.getByRole("link").first().click();
    await expect(page).toHaveURL(/\/products\//);
  });
});

test.describe("Security", () => {
  test("pages send the security headers and the policy blocks foreign scripts", async ({ page }) => {
    const response = (await page.goto("/"))!;
    const headers = response.headers();
    expect(headers["content-security-policy"]).toContain("'strict-dynamic'");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
    const ran = await page.evaluate(() => {
      const script = document.createElement("div");
      script.innerHTML = '<img src="x" onerror="window.__xss = true">';
      document.body.append(script);
      return new Promise((resolve) => setTimeout(() => resolve("__xss" in window), 500));
    });
    expect(ran).toBe(false);
  });

  test("reflected search text is shown as text", async ({ page }) => {
    await page.goto(`/search?q=${encodeURIComponent('<img src=x onerror="window.__xss=1">')}`);
    expect(await page.evaluate(() => "__xss" in window)).toBe(false);
  });

  test("password guessing is slowed down", async ({ request }) => {
    const data = { email: `nobody-${Date.now()}@example.test`, password: "wrong-password-1" };
    for (let i = 0; i < 10; i++) expect((await request.post("/api/auth/login", { data })).status()).toBe(401);
    const blocked = await request.post("/api/auth/login", { data });
    expect(blocked.status()).toBe(429);
    expect(Number(blocked.headers()["retry-after"])).toBeGreaterThan(0);
  });

  test("injection and foreign access attempts are refused", async ({ request }) => {
    expect((await request.post("/api/auth/login", { data: { email: { $ne: null }, password: { $ne: null } } })).status()).toBe(400);
    expect((await request.post("/api/products", { data: { title: "x" } })).status()).toBe(401);
    expect((await request.get("/api/orders")).status()).toBe(401);
    const user = await request.post("/api/auth/register", {
      data: { name: "Mass Assign", email: `mass-${Date.now()}@example.test`, password: "Str0ng-pass-1", role: "admin" },
    });
    if (user.ok()) expect((await (await request.get("/api/auth/me")).json()).user?.role ?? "user").toBe("user");
    expect((await request.post("/api/products", { data: { title: "x" } })).status()).toBeGreaterThanOrEqual(401);
  });
});
