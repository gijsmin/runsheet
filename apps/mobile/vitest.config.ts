import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
    passWithNoTests: true,
  },
  resolve: {
    alias: [
      {
        find: "@sentry/react-native",
        replacement: new URL("./src/test/sentry.ts", import.meta.url).pathname,
      },
      {
        find: /^@\//,
        replacement: new URL("./src/", import.meta.url).pathname,
      },
    ],
  },
});
