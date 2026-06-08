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
    {
      root: "apps/dashboard/src/components/inline-edit",
      pattern: "*.tsx",
    },
    {
      root: "apps/dashboard/src/components/settings",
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
  ignore: [
    {
      path: "apps/dashboard/src/modules/partners/components/partner-activity-tab.tsx",
      reason: "Internal partner drawer split; covered by PartnerDrawerFrame stories.",
    },
    {
      path: "apps/dashboard/src/modules/partners/components/partner-contacts-tab.tsx",
      reason: "Internal partner drawer split; covered by PartnerDrawerFrame stories.",
    },
    {
      path: "apps/dashboard/src/modules/partners/components/partner-details-tab.tsx",
      reason: "Internal partner drawer split; covered by PartnerDrawerFrame stories.",
    },
    {
      path: "apps/dashboard/src/modules/partners/components/partner-drawer-header.tsx",
      reason: "Internal partner drawer split; covered by PartnerDrawerFrame stories.",
    },
    {
      path: "apps/dashboard/src/modules/partners/components/partner-editor-panes.tsx",
      reason: "Internal partner drawer split; covered by PartnerDrawerFrame stories.",
    },
  ],
};
