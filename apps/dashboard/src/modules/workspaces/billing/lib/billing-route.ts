export const buildBillingPath = (workspaceSlug: string): string =>
  `/${encodeURIComponent(workspaceSlug)}/settings/billing`;

export const buildBillingPlansPath = (workspaceSlug: string): string =>
  `/${encodeURIComponent(workspaceSlug)}/settings/billing/plans`;
