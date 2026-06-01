import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Node env only: DataTable's testable logic is pure. Component behavior is
    // exercised through Storybook in apps/dashboard, never jsdom/RTL here.
    environment: "node",
    globals: false,
    include: ["src/**/*.test.ts"],
  },
});
