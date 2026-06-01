import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    globals: false,
    setupFiles: ["./test/setup.ts"],
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    exclude: ["src/**/*.integration.test.ts", "test/**/*.integration.test.ts"],
  },
  resolve: {
    alias: {
      "@generated": path.resolve(__dirname, "./generated"),
      "@test": path.resolve(__dirname, "./test"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
