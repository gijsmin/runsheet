export type DeleteRoleCounts = {
  assignedMemberCount: number;
  openInvitationCount: number;
  eventMembershipCount: number;
};

export type DeleteRoleBranch =
  | { kind: "confirm" }
  | { kind: "rejection"; counts: DeleteRoleCounts };

/** Selects whether role deletion should confirm or reject before mutation. */
export const selectDeleteRoleBranch = (
  counts: DeleteRoleCounts,
): DeleteRoleBranch =>
  counts.assignedMemberCount > 0 ||
  counts.openInvitationCount > 0 ||
  counts.eventMembershipCount > 0
    ? { kind: "rejection", counts }
    : { kind: "confirm" };
