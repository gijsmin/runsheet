import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Logic-only unit tests (state machine + API client). No jsdom / render tests —
// visual verification of the renderer is task 07 / manual QA (per task 06).
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
