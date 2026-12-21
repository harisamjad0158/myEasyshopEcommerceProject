import { defineConfig } from "@playwright/test";

/**
 * Browser tests for the storefront. Runs against an already-running server
 * (E2E_BASE_URL, default http://localhost:3001) using the installed Chrome,
 * one worker to keep laptop CPU usage moderate.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/e2e-results.json" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3001",
    channel: process.env.PW_CHANNEL ?? "chrome",
    headless: true,
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
});
