export type LeaveWorkspaceDecision =
  | { enabled: true; reason?: undefined }
  | { enabled: false; reason: "last-owner" };

type LeaveWorkspaceArgs = {
  callerIsOwner: boolean;
  activeOwnerCount: number;
};

/**
 * Returns whether the active caller can self-remove without violating
 * last-Owner protection.
 */
export const canLeaveWorkspace = ({
  callerIsOwner,
  activeOwnerCount,
}: LeaveWorkspaceArgs): LeaveWorkspaceDecision =>
  callerIsOwner && activeOwnerCount <= 1
    ? { enabled: false, reason: "last-owner" }
    : { enabled: true };

/** Chooses the post-leave route from the freshly-refetched memberships. */
export const getLeaveWorkspaceNavigationTarget = (
  remainingMemberships: readonly unknown[],
): "/workspaces" | "/workspaces/new" =>
  remainingMemberships.length > 0 ? "/workspaces" : "/workspaces/new";
