import { defineConfig } from "vitest/config";
import { dashboardViteResolve } from "./vite.shared";
import { storybookProject } from "./vitest.storybook.config";

// Storybook's addon-vitest runner auto-discovers standard Vitest config files
// and checks for @storybook/addon-vitest before booting its MCP/UI test path.
export default defineConfig({
  ...dashboardViteResolve,
  test: {
    projects: ["vitest.unit.config.ts", storybookProject],
  },
});
