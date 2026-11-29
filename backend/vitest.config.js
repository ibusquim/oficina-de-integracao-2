import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.js"],
    environment: "node",
    pool: "vmForks",
    clearMocks: true,
    fileParallelism: false,
    globalSetup: ["./src/__tests__/helpers/globalSetup.js"],
    setupFiles: ["./src/__tests__/helpers/setup.js"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.js"],
      exclude: [
        "src/**/*.test.js",
        "src/__tests__/**",
        "src/server.js",
        "src/db/migrate.js",
        "src/db/seed.js"
      ],
      reporter: ["text", "html"],
      thresholds: {
        statements: 80,
        branches: 80,
        functions: 80,
        lines: 80
      }
    }
  }
});
