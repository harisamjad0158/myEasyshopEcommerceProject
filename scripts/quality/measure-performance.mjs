#!/usr/bin/env node
// Lab page metrics from Chrome's own performance entries (no Lighthouse score).
//   node scripts/quality/measure-performance.mjs <base-url> <output.json> [runs]
// Mobile profile: 412x823, 4x CPU slowdown, 1.6 Mbit/s, 150 ms latency
// (Lighthouse's mobile throttling values). The median of the runs is reported.
import { writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const [base = 'http://127.0.0.1:3100', out, runs = '3'] = process.argv.slice(2);
const pages = ['/', '/shops/mobile-electronics', '/shops/shoes', '/login'];
const profiles = {
  mobile: { viewport: { width: 412, height: 823 }, cpu: 4, net: { latency: 150, downloadThroughput: 200_000, uploadThroughput: 93_750 } },
  desktop: { viewport: { width: 1350, height: 940 }, cpu: 1, net: { latency: 40, downloadThroughput: 1_250_000, uploadThroughput: 1_250_000 } },
};
const median = (values) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)];

const browser = await chromium.launch({ channel: 'chrome' });
const list = await (await fetch(`${base}/api/products?shop_category=mobile-electronics&limit=1`)).json();
pages.push(`/products/${list.products[0]._id}`);
const result = {};
for (const [name, profile] of Object.entries(profiles)) {
  for (const path of pages) {
    const samples = [];
    for (let i = 0; i < Number(runs); i++) {
      const context = await browser.newContext({ viewport: profile.viewport });
      const page = await context.newPage();
      const cdp = await context.newCDPSession(page);
      await cdp.send('Network.enable');
      await cdp.send('Network.emulateNetworkConditions', { offline: false, ...profile.net });
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
      let bytes = 0;
      let js = 0;
      const types = new Map();
      cdp.on('Network.responseReceived', (e) => types.set(e.requestId, e.type));
      cdp.on('Network.loadingFinished', (e) => {
        bytes += e.encodedDataLength;
        if (types.get(e.requestId) === 'Script') js += e.encodedDataLength;
      });
      await page.addInitScript(() => {
        window.__m = { lcp: 0, cls: 0, tbt: 0 };
        const watch = (type, fn) => new PerformanceObserver((l) => l.getEntries().forEach(fn)).observe({ type, buffered: true });
        watch('largest-contentful-paint', (e) => (window.__m.lcp = e.startTime));
        watch('layout-shift', (e) => !e.hadRecentInput && (window.__m.cls += e.value));
        watch('longtask', (e) => (window.__m.tbt += Math.max(0, e.duration - 50)));
      });
      await page.goto(base + path, { waitUntil: 'load' });
      await page.waitForTimeout(1500);
      samples.push(await page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        const fcp = performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0;
        return { ttfb: nav.responseStart, fcp, load: nav.loadEventEnd, ...window.__m };
      }));
      Object.assign(samples.at(-1), { kB: bytes / 1024, jsKB: js / 1024 });
      await context.close();
    }
    const label = path.startsWith('/products/') ? '/products/[phone]' : path;
    result[`${name} ${label}`] = Object.fromEntries(
      Object.keys(samples[0]).map((k) => [k, Number(median(samples.map((s) => s[k])).toFixed(k === 'cls' ? 3 : 0))])
    );
  }
}
await browser.close();
console.table(result);
if (out) await writeFile(out, `${JSON.stringify({ measuredAt: new Date().toISOString(), base, runs: Number(runs), result }, null, 2)}\n`);
