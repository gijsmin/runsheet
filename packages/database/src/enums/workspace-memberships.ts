export const workspaceMembershipStatusValues = ["active", "removed"] as const;
export type WorkspaceMembershipStatus =
  (typeof workspaceMembershipStatusValues)[number];
