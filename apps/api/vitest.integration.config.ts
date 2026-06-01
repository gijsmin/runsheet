import path from "node:path";
import { defineConfig } from "vitest/config";
import { INTEGRATION_TEST_WORKERS } from "./test/constants";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    setupFiles: ["./test/setup.ts"],
    globalSetup: ["./test/global-setup.ts"],
    include: ["src/**/*.integration.test.ts", "test/**/*.integration.test.ts"],
    // Each worker targets its own database (see test/global-setup.ts), so files
    // run in parallel while keeping per-test TRUNCATE isolation.
    env: { TEST_DB_PER_WORKER: "1" },
    pool: "forks",
    maxWorkers: INTEGRATION_TEST_WORKERS,
  },
  resolve: {
    alias: {
      "@generated": path.resolve(__dirname, "./generated"),
      "@test": path.resolve(__dirname, "./test"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
