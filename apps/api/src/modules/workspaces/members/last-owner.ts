import type { Repositories } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";

export type AssertLastOwnerArgs = {
  repos: Repositories;
  workspaceId: string;
  targetMembershipId: string;
  nextRoleId?: string | null;
  action: "remove" | "change_role";
};

export type OwnerRemovalIntent = {
  targetRoleId: string;
  ownerRoleId: string;
  nextRoleId: string | null | undefined;
  action: "remove" | "change_role";
};

export type LastOwnerDecision = OwnerRemovalIntent & {
  activeOwnerCount: number;
};

/** Returns true when the operation would remove Owner status from the target membership. */
export const wouldRemoveOwnerRole = (args: OwnerRemovalIntent): boolean => {
  if (args.targetRoleId !== args.ownerRoleId) return false;
  if (args.action === "change_role" && args.nextRoleId === args.ownerRoleId) {
    return false;
  }
  return true;
};

/** Returns true when the operation would leave the workspace with no active Owner. */
export const wouldRemoveLastOwner = (args: LastOwnerDecision): boolean =>
  wouldRemoveOwnerRole(args) && args.activeOwnerCount <= 1;

/** Rejects an operation that would leave a workspace with no active Owner. */
export const assertNotRemovingLastOwner = async (
  args: AssertLastOwnerArgs,
): Promise<void> => {
  const ownerRole = await args.repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  if (!ownerRole) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "Owner role not seeded");
  }

  const target = await args.repos.workspaceMemberships.findByIdActive(
    args.targetMembershipId,
  );
  if (!target) return;
  if (target.workspaceId !== args.workspaceId) return;

  if (
    !wouldRemoveOwnerRole({
      targetRoleId: target.roleId,
      ownerRoleId: ownerRole.id,
      nextRoleId: args.nextRoleId,
      action: args.action,
    })
  ) {
    return;
  }

  const activeOwnerCount =
    await args.repos.workspaceMemberships.countActiveOwners({
      workspaceId: args.workspaceId,
      ownerRoleId: ownerRole.id,
    });
  if (
    wouldRemoveLastOwner({
      targetRoleId: target.roleId,
      ownerRoleId: ownerRole.id,
      nextRoleId: args.nextRoleId,
      action: args.action,
      activeOwnerCount,
    })
  ) {
    throw new ApiError(
      "FORBIDDEN",
      "A workspace must always have at least one active Owner.",
      { details: { code: "LAST_OWNER_PROTECTED" }, exposeDetails: true },
    );
  }
};
