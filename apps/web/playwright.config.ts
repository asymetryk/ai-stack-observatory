import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.PLAYWRIGHT_BASE_URL ?? "http://127.0.0.1:3000";

export default defineConfig({
  testDir: "./tests-e2e",
  use: { baseURL, browserName: "chromium", viewport: { width: 1920, height: 1080 } },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"] } }],
});
