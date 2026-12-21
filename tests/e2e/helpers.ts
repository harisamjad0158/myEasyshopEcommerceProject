import { expect, Page } from "@playwright/test";

export const PRODUCT_ID = "6b284f6230dc247e8676e40e"; // seeded "Demo Electronic Accessory 1"

/** Collects console errors, ignoring the expected anonymous 401 from /api/auth/check. */
export const trackConsole = (page: Page) => {
  const errors: string[] = [];
  page.on("console", (m) => {
    if (m.type() !== "error") return;
    const t = m.text();
    if (t.includes("401 (Unauthorized)")) return; // anonymous session check
    if (t.includes("404 (Not Found)")) return; // asserted separately where relevant
    errors.push(t);
  });
  page.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
  return errors;
};

export const expectNoHorizontalOverflow = async (page: Page) => {
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, "page should not scroll horizontally").toBeLessThanOrEqual(innerWidth + 1);
};

export const clearClientState = async (page: Page) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.context().clearCookies();
};

/** Lightweight a11y audit: image alts, named controls, labelled inputs, one h1. */
export const auditA11y = async (page: Page) =>
  page.evaluate(() => {
    const issues: string[] = [];
    const hiddenFromAT = (el: Element) => Boolean(el.closest("[aria-hidden=true]"));
    const visible = (el: Element) => {
      if (hiddenFromAT(el)) return false;
      const r = (el as HTMLElement).getBoundingClientRect();
      const s = getComputedStyle(el);
      return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
    };
    document.querySelectorAll("img").forEach((img) => {
      if (!img.hasAttribute("alt")) issues.push(`img without alt: ${img.getAttribute("src")}`);
    });
    document.querySelectorAll("button, a[href], [role=button]").forEach((el) => {
      if (!visible(el)) return;
      const name =
        el.getAttribute("aria-label") ||
        el.getAttribute("aria-labelledby") ||
        el.getAttribute("title") ||
        (el.textContent ?? "").trim() ||
        el.querySelector("img[alt]:not([alt=''])")?.getAttribute("alt");
      if (!name) issues.push(`unnamed control: ${el.outerHTML.slice(0, 120)}`);
    });
    document.querySelectorAll("input:not([type=hidden]), textarea, select").forEach((el) => {
      if (!visible(el)) return;
      const id = el.getAttribute("id");
      const labelled =
        el.getAttribute("aria-label") ||
        el.getAttribute("aria-labelledby") ||
        (id && document.querySelector(`label[for="${CSS.escape(id)}"]`)) ||
        el.closest("label");
      if (!labelled) issues.push(`unlabelled field: ${el.outerHTML.slice(0, 120)}`);
    });
    const h1s = [...document.querySelectorAll("h1")].filter(visible);
    if (h1s.length !== 1) issues.push(`expected 1 visible h1, found ${h1s.length}`);
    if (!document.documentElement.lang) issues.push("html lang missing");
    return issues;
  });
