export type TransferOwnershipRole = {
  id: string;
  name: string;
  key?: string | null | undefined;
  scope?: string | null | undefined;
  isDeleted?: boolean | null | undefined;
};

export type TransferOwnershipPayload = {
  workspaceId: string;
  targetMembershipId: string;
  demoteCallerToRoleId: string;
};

type TransferVisibilityArgs = {
  callerRoleKey?: string | null | undefined;
  targetRoleKey?: string | null | undefined;
  targetStatus?: string | null | undefined;
  isSelf: boolean;
};

export type TransferOwnershipTarget = {
  id: string;
  status?: string | null | undefined;
  user: {
    id: string;
  };
  role: {
    key?: string | null | undefined;
  };
};

/**
 * Mirrors the owner-only transfer affordance rules; backend authorization
 * remains the authority.
 */
export const isTransferOwnershipVisible = ({
  callerRoleKey,
  targetRoleKey,
  targetStatus,
  isSelf,
}: TransferVisibilityArgs): boolean =>
  callerRoleKey === "owner" &&
  (targetStatus === "active" || targetStatus === "ACTIVE") &&
  targetRoleKey !== "owner" &&
  !isSelf;

/** Workspace settings transfer affordance is only available to current Owners. */
export const shouldShowWorkspaceSettingsTransferOwnership = (
  callerRoleKey?: string | null | undefined,
): boolean => callerRoleKey === "owner";

/** Returns active non-Owner members who can receive ownership. */
export const selectTransferOwnershipTargets = <
  TTarget extends TransferOwnershipTarget,
>(
  members: readonly TTarget[],
  callerUserId: string | null | undefined,
): TTarget[] =>
  members.filter(
    (member) =>
      (member.status === "active" || member.status === "ACTIVE") &&
      member.role.key !== "owner" &&
      member.user.id !== callerUserId,
  );

/** Returns true when a role is a valid role for the current Owner demotion. */
export const isEligibleDemoteRole = (role: TransferOwnershipRole): boolean =>
  role.key !== "owner" &&
  (role.scope === "workspace" || role.scope === "WORKSPACE") &&
  role.isDeleted !== true;

/** Picks Admin first, then the first non-Owner workspace role. */
export const selectDefaultDemoteRole = (
  roles: readonly TransferOwnershipRole[],
): TransferOwnershipRole | null => {
  const eligible = roles.filter(isEligibleDemoteRole);
  return eligible.find((role) => role.key === "admin") ?? eligible[0] ?? null;
};

/** Builds the transfer mutation payload when the selected role is eligible. */
export const buildTransferOwnershipPayload = ({
  workspaceId,
  targetMembershipId,
  demoteCallerToRole,
}: {
  workspaceId: string;
  targetMembershipId: string;
  demoteCallerToRole: TransferOwnershipRole | null | undefined;
}): TransferOwnershipPayload | null =>
  demoteCallerToRole && isEligibleDemoteRole(demoteCallerToRole)
    ? {
        workspaceId,
        targetMembershipId,
        demoteCallerToRoleId: demoteCallerToRole.id,
      }
    : null;
