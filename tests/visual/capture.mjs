// Visual capture + page health probe.
// Usage: node tests/visual/capture.mjs <baseUrl> <outDir> [widths=390,1440] [routes-json]
// Uses the installed Google Chrome (PW_CHANNEL overrides; no bundled browser download required).
import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const baseUrl = process.argv[2] ?? "http://localhost:3000";
const outDir = process.argv[3] ?? "./visual-out";
const widths = (process.argv[4] ?? "390,1440").split(",").map(Number);
const defaultRoutes = [
  ["home", "/"],
  ["shops", "/shops"],
  ["shop-gadgets", "/shops/gadgets"],
  ["shop-books", "/shops/books"],
  ["shop-clothing", "/shops/clothing"],
  ["search-gadgets", "/shops/gadgets?q=Accessory"],
  ["product", "/products/6b284f6230dc247e8676e40e"],
  ["login", "/login"],
  ["register", "/register"],
  ["contact", "/contact"],
  ["offers", "/offers"],
  ["not-found", "/this-page-does-not-exist"],
];
const routes = process.argv[5] ? JSON.parse(fs.readFileSync(process.argv[5], "utf8")) : defaultRoutes;

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: process.env.PW_CHANNEL ?? "chrome", headless: true });
const report = [];

for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 } });
  for (const [name, route] of routes) {
    const page = await context.newPage();
    const consoleErrors = [];
    const failedRequests = [];
    page.on("console", (m) => m.type() === "error" && consoleErrors.push(m.text().slice(0, 300)));
    page.on("pageerror", (e) => consoleErrors.push(`pageerror: ${e.message.slice(0, 300)}`));
    page.on("response", (r) => {
      if (r.status() >= 400 && !r.url().includes("favicon")) failedRequests.push(`${r.status()} ${r.url()}`);
    });
    page.on("requestfailed", (r) => {
      const err = r.failure()?.errorText ?? "";
      if (!err.includes("ERR_ABORTED")) failedRequests.push(`FAILED ${r.url()} ${err}`);
    });
    let status = 0;
    try {
      const resp = await page.goto(baseUrl + route, { waitUntil: "networkidle", timeout: 45000 });
      status = resp?.status() ?? 0;
    } catch (e) {
      consoleErrors.push(`navigation: ${e.message.slice(0, 200)}`);
    }
    // Scroll through the page so lazy-loaded images are fetched before capture.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 120));
      }
      window.scrollTo(0, 0);
    });
    await page.waitForLoadState("networkidle").catch(() => {});
    await page.waitForTimeout(600);
    const health = await page.evaluate(() => {
      const doc = document.documentElement;
      const broken = [...document.images]
        .filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute("src"))
        .map((i) => i.getAttribute("src"));
      return {
        overflowX: doc.scrollWidth > window.innerWidth + 1,
        scrollWidth: doc.scrollWidth,
        brokenImages: broken.slice(0, 10),
        title: document.title,
        h1: [...document.querySelectorAll("h1")].map((h) => h.textContent?.trim()).slice(0, 3),
      };
    });
    const file = path.join(outDir, `${name}-${width}.png`);
    await page.screenshot({ path: file, fullPage: true });
    report.push({ name, route, width, status, ...health, consoleErrors, failedRequests });
    await page.close();
  }
  await context.close();
}
await browser.close();
fs.writeFileSync(path.join(outDir, "page-health.json"), JSON.stringify(report, null, 2));
for (const r of report) {
  const issues = [
    r.status >= 400 ? `HTTP ${r.status}` : "",
    r.overflowX ? `overflow ${r.scrollWidth}px` : "",
    r.brokenImages.length ? `${r.brokenImages.length} broken img` : "",
    r.consoleErrors.length ? `${r.consoleErrors.length} console err` : "",
    r.failedRequests.length ? `${r.failedRequests.length} failed req` : "",
  ].filter(Boolean);
  console.log(`${String(r.width).padEnd(5)} ${r.name.padEnd(16)} ${issues.length ? issues.join(", ") : "ok"}`);
}
