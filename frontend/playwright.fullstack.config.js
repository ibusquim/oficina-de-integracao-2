import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e/full-stack",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: "http://127.0.0.1:4174",
    trace: "on-first-retry",
    screenshot: "only-on-failure"
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] }
    }
  ],
  webServer: [
    {
      command: "npm --prefix ../backend run start",
      url: "http://127.0.0.1:3001/api/health",
      reuseExistingServer: true,
      timeout: 120000,
      env: {
        NODE_ENV: "development",
        AUTH_MODE: "dev",
        ALLOW_DEV_AUTH: "true"
      }
    },
    {
      command: "npm run dev -- --port 4174 --host 127.0.0.1 --strictPort",
      url: "http://127.0.0.1:4174",
      reuseExistingServer: false,
      timeout: 120000,
      env: {
        VITE_AUTH_MODE: "dev",
        VITE_API_MODE: "api",
        VITE_API_URL: "http://127.0.0.1:3001/api"
      }
    }
  ]
});
