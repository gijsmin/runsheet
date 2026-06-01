export const buildBillingPath = (workspaceSlug: string): string =>
  `/${encodeURIComponent(workspaceSlug)}/settings/billing`;

export const buildBillingPlansPath = (workspaceSlug: string): string =>
  `/${encodeURIComponent(workspaceSlug)}/settings/billing/plans`;

export const buildBillingUpgradePath = (workspaceSlug: string): string =>
  buildBillingPlansPath(workspaceSlug);
