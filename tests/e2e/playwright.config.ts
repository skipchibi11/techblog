import { defineConfig, devices } from "@playwright/test";

/**
 * E2E テスト設定。
 * 対象環境は E2E_BASE_URL で指定する（既定: http://localhost:3000）。
 * アプリケーションの起動は Docker Compose が担うため、webServer は使用しない。
 */
export default defineConfig({
  testDir: "./specs",
  globalSetup: "./global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? [["list"], ["junit", { outputFile: "results/junit.xml" }]] : "list",
  outputDir: "results/artifacts",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
