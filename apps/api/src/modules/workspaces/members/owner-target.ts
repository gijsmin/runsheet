import { ApiError } from "@/core/errors/api-error";

export type AssertOwnerTargetArgs = {
  callerRoleId: string;
  targetCurrentRoleId: string;
  targetNextRoleId?: string | null;
  ownerRoleId: string;
};

/** Rejects non-Owner callers from acting on Owner memberships or assigning Owner. */
export const assertCallerCanManageOwnerTarget = (
  args: AssertOwnerTargetArgs,
): void => {
  const touchesOwner =
    args.targetCurrentRoleId === args.ownerRoleId ||
    args.targetNextRoleId === args.ownerRoleId;
  if (touchesOwner && args.callerRoleId !== args.ownerRoleId) {
    throw new ApiError("FORBIDDEN", "Only Owner can manage Owner memberships", {
      details: { code: "OWNER_TARGET_PROTECTED" },
      exposeDetails: true,
    });
  }
};

/** Rejects non-Owner callers from assigning the Owner role on creation flows (invites) where there is no existing "current" role. */
export const assertCallerCanAssignOwnerRole = (args: {
  callerRoleId: string;
  nextRoleId: string;
  ownerRoleId: string;
}): void =>
  assertCallerCanManageOwnerTarget({
    callerRoleId: args.callerRoleId,
    targetCurrentRoleId: args.nextRoleId,
    targetNextRoleId: null,
    ownerRoleId: args.ownerRoleId,
  });
