import { defineConfig, devices } from "@playwright/test";

process.loadEnvFile(".env");

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  webServer: {
    command: "E2E_TEST_MODE=true APP_ORIGIN=http://127.0.0.1:3317 npm run dev -- --hostname 127.0.0.1 --port 3317",
    url: "http://127.0.0.1:3317",
    reuseExistingServer: false,
    timeout: 120_000,
  },
  use: {
    baseURL: "http://127.0.0.1:3317",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
});
