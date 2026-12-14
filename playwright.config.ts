import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:3015",
    trace: "on-first-retry",
    channel: "chrome",
  },
  projects: [
    {
      name: "desktop-chrome",
      use: {
        ...devices["Desktop Chrome"],
        channel: "chrome",
        viewport: { width: 1366, height: 768 },
      },
    },
  ],
  webServer: {
    command: "pnpm exec next start -H 127.0.0.1 -p 3015",
    url: "http://127.0.0.1:3015",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
