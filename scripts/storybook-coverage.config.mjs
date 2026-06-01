export const storybookCoverageConfig = {
  strict: [
    {
      root: "packages/ui/src/components/feedback",
      pattern: "*.tsx",
    },
    {
      root: "packages/ui/src/components/forms",
      pattern: "*.tsx",
    },
    {
      root: "packages/ui/src/components/data-display",
      pattern: "*.tsx",
    },
    {
      root: "packages/ui/src/components/layout",
      pattern: "*.tsx",
    },
  ],
  advisory: [
    {
      root: "apps/dashboard/src/components",
      pattern: "**/*.tsx",
    },
    {
      root: "apps/dashboard/src/modules",
      pattern: "**/components/*.tsx",
    },
  ],
  ignore: [],
};
