import { fileURLToPath } from "node:url";
import type { StorybookConfig } from "@storybook/react-vite";
import tailwindcss from "@tailwindcss/vite";
import { mergeConfig } from "vite";

const STORYBOOK_API_URL = "https://api.example.invalid";
const dashboardSrcAlias = fileURLToPath(new URL("../src", import.meta.url));
const uiSrcAlias = fileURLToPath(
  new URL("../../../packages/ui/src", import.meta.url),
);

const config = {
  stories: [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/ui/src/components/feedback/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/ui/src/components/forms/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/ui/src/components/data-display/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/ui/src/components/layout/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../../packages/ui/src/data-table/*.stories.@(js|jsx|mjs|ts|tsx)",
  ],
  staticDirs: ["../public"],
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-vitest",
    "@storybook/addon-themes",
    "@storybook/addon-mcp",
    "msw-storybook-addon",
  ],
  framework: {
    name: "@storybook/react-vite",
    options: {},
  },
  env: (env = {}) => ({
    ...env,
    VITE_API_URL: env.VITE_API_URL ?? STORYBOOK_API_URL,
  }),
  viteFinal: async (viteConfig) =>
    mergeConfig(viteConfig, {
      define: {
        "import.meta.env.VITE_API_URL": JSON.stringify(STORYBOOK_API_URL),
      },
      plugins: [tailwindcss()],
      resolve: {
        alias: {
          "@": dashboardSrcAlias,
          "@runsheet/ui": uiSrcAlias,
        },
        dedupe: ["react", "react-dom"],
      },
    }),
} satisfies StorybookConfig;

export default config;
