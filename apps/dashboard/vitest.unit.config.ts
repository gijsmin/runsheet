import { defineConfig } from "vitest/config";
import { dashboardViteResolve } from "./vite.shared";

export default defineConfig({
  test: {
    name: "unit",
    environment: "node",
    globals: false,
    include: ["src/**/*.test.ts"],
    exclude: ["src/**/*.integration.test.ts"],
  },
  ...dashboardViteResolve,
});
