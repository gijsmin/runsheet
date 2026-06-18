// Re-uses the dashboard's proven Storybook setup (vite + tailwind v4 + aliases,
// all resolved from apps/dashboard/node_modules inside that module) and narrows
// `stories` to ONLY the @runsheet/ui design-system stories, so the converter's
// component list is exactly our sync scope (not the 151 dashboard app stories).
// The scoped preview in this directory (app-provider-free) replaces the
// dashboard preview, so the converter's decorator bundle never pulls in app code.
import baseConfig from "../../apps/dashboard/.storybook/main";

const config = {
  ...baseConfig,
  stories: [
    "../../packages/ui/src/components/ui/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../packages/ui/src/components/feedback/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../packages/ui/src/components/forms/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../packages/ui/src/components/data-display/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../packages/ui/src/components/layout/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../packages/ui/src/data-table/*.stories.@(js|jsx|mjs|ts|tsx)",
  ],
  staticDirs: ["../../apps/dashboard/public"],
};

export default config;
