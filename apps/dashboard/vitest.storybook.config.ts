import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import { dashboardViteResolve } from "./vite.shared";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const storybookConfigDir = path.join(dirname, ".storybook");
const storybookProjectName = `storybook:${path
  .normalize(storybookConfigDir)
  .replaceAll(path.sep, "/")}`;
const systemChromium = "/snap/bin/chromium";
const playwrightProvider = existsSync(systemChromium)
  ? playwright({ launchOptions: { executablePath: systemChromium } })
  : playwright({});

export const storybookProject = {
  extends: true as const,
  plugins: [
    storybookTest({
      configDir: storybookConfigDir,
    }),
  ],
  test: {
    name: storybookProjectName,
    setupFiles: [path.join(dirname, ".storybook/vitest.setup.ts")],
    browser: {
      enabled: true,
      headless: true,
      provider: playwrightProvider,
      instances: [{ browser: "chromium" as const }],
    },
  },
};

export default defineConfig({
  ...dashboardViteResolve,
  test: {
    projects: [storybookProject],
  },
});
