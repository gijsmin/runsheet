import type { MutationResolvers } from "@generated/resolvers";
import type {
  Repositories,
  Role,
  WorkspaceMembership,
} from "@runsheet/database";
import { idSchema, z } from "@runsheet/validation";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { resolveMembershipAccess } from "@/modules/workspaces/members/access";
import { assertFound, assertInvariant } from "../helpers/assertions";
import {
  recordWorkspaceMemberRoleChanged,
  recordWorkspaceOwnershipTransferred,
} from "../members/activity";
import { userDisplayLabel } from "../members/labels";
import { toWorkspaceMemberParent } from "../members/mapper";
import { assertCallerCanManageOwnerTarget } from "../members/owner-target";
import { toGraphQLWorkspace } from "../workspace/mapper";

const transferWorkspaceOwnershipArgsSchema = z.object({
  workspaceId: idSchema,
  targetMembershipId: idSchema,
  demoteCallerToRoleId: idSchema,
});

type TransferWorkspaceOwnershipArgs = z.infer<
  typeof transferWorkspaceOwnershipArgsSchema
>;

type TransferValidationResult = {
  caller: WorkspaceMembership;
  target: WorkspaceMembership;
  demoteRole: Role;
  ownerRole: Role;
};

type TransferActor = {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
};

/** Atomically transfers the Owner role to another active member and demotes the caller. */
export const transferWorkspaceOwnershipResolver: NonNullable<
  MutationResolvers["transferWorkspaceOwnership"]
> = async (_parent, args, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(transferWorkspaceOwnershipArgsSchema, args);
  const authedUser = ctx.user;

  const ownerRole = await loadOwnerRole(ctx.repos);

  await validateTransferInputs(ctx.repos, authedUser.id, {
    ...parsed,
    ownerRole,
  });

  const result = await ctx.db.transaction(async ({ repos }) =>
    executeOwnershipTransfer(repos, authedUser, parsed),
  );

  return {
    workspace: toGraphQLWorkspace(result.workspace),
    previousOwner: toWorkspaceMemberParent(result.previousOwner),
    newOwner: toWorkspaceMemberParent(result.newOwner),
  };
};

const loadOwnerRole = async (repos: Repositories): Promise<Role> => {
  const ownerRole = await repos.roles.findByScopeAndKey({
    scope: "workspace",
    key: "owner",
  });
  assertInvariant(ownerRole, "System Owner role missing");
  return ownerRole;
};

const executeOwnershipTransfer = async (
  repos: Repositories,
  authedUser: TransferActor,
  parsed: TransferWorkspaceOwnershipArgs,
): Promise<{
  workspace: NonNullable<
    Awaited<ReturnType<Repositories["workspaces"]["findById"]>>
  >;
  previousOwner: WorkspaceMembership;
  newOwner: WorkspaceMembership;
}> => {
  await repos.workspaceMemberships.lockWorkspaceMemberships(parsed.workspaceId);

  const lockedOwnerRole = await loadOwnerRole(repos);
  const locked = await validateTransferInputs(repos, authedUser.id, {
    ...parsed,
    ownerRole: lockedOwnerRole,
  });

  const updatedTarget = await repos.workspaceMemberships.updateRole({
    id: locked.target.id,
    roleId: locked.ownerRole.id,
  });
  const updatedCaller = await repos.workspaceMemberships.updateRole({
    id: locked.caller.id,
    roleId: locked.demoteRole.id,
  });

  await recordTransferActivity(repos, authedUser, parsed.workspaceId, locked);

  const workspace = await repos.workspaces.findById(parsed.workspaceId);
  assertInvariant(workspace, "Workspace could not be resolved");

  return {
    workspace,
    previousOwner: updatedCaller,
    newOwner: updatedTarget,
  };
};

const recordTransferActivity = async (
  repos: Repositories,
  authedUser: TransferActor,
  workspaceId: string,
  locked: TransferValidationResult,
): Promise<void> => {
  await recordWorkspaceMemberRoleChanged(repos, {
    workspaceId,
    actorUserId: locked.caller.userId,
    memberId: locked.target.id,
    previousRoleId: locked.target.roleId,
    newRoleId: locked.ownerRole.id,
  });
  await recordWorkspaceMemberRoleChanged(repos, {
    workspaceId,
    actorUserId: locked.caller.userId,
    memberId: locked.caller.id,
    previousRoleId: locked.caller.roleId,
    newRoleId: locked.demoteRole.id,
  });

  const [actor, newOwner] = await Promise.all([
    repos.users.findById(locked.caller.userId),
    repos.users.findById(locked.target.userId),
  ]);

  await recordWorkspaceOwnershipTransferred(repos, {
    workspaceId,
    actorUserId: locked.caller.userId,
    fromMembershipId: locked.caller.id,
    toMembershipId: locked.target.id,
    demotedToRoleId: locked.demoteRole.id,
    summary: `${userDisplayLabel(
      actor ?? authedUser,
    )} transferred ownership to ${userDisplayLabel(
      newOwner ?? {},
    )} and became ${roleLabel(locked.demoteRole)}`,
  });
};

async function validateTransferInputs(
  repos: Repositories,
  userId: string,
  args: {
    workspaceId: string;
    targetMembershipId: string;
    demoteCallerToRoleId: string;
    ownerRole: Role;
  },
): Promise<TransferValidationResult> {
  const access = await resolveMembershipAccess(repos, userId, args.workspaceId);
  if (!access) {
    // Enumeration safety: a caller with no active membership in this
    // workspace must be indistinguishable from a non-existent workspace.
    // Returning FORBIDDEN here would let an attacker iterating workspace
    // UUIDs distinguish "exists but not mine" from "no such workspace".
    // See docs/specs/0014-member-self-leave-and-ownership-transfer.md
    // §Decisions Applied ("Cross-workspace IDs return NOT_FOUND").
    throw new ApiError("NOT_FOUND", "Workspace not found");
  }

  assertCallerCanManageOwnerTarget({
    callerRoleId: access.membership.roleId,
    targetCurrentRoleId: args.ownerRole.id,
    targetNextRoleId: args.ownerRole.id,
    ownerRoleId: args.ownerRole.id,
  });

  const target = await repos.workspaceMemberships.findActiveByIdInWorkspace({
    id: args.targetMembershipId,
    workspaceId: args.workspaceId,
  });
  assertFound(target, "Workspace member not found");
  if (target.id === access.membership.id) {
    throw new ApiError(
      "INVALID_INPUT",
      "Cannot transfer ownership to yourself.",
      { details: { code: "SELF_TRANSFER_TARGET" }, exposeDetails: true },
    );
  }
  if (target.roleId === args.ownerRole.id) {
    throw new ApiError("INVALID_INPUT", "Member is already the Owner.", {
      details: { code: "TARGET_ALREADY_OWNER" },
      exposeDetails: true,
    });
  }

  const demoteRole = await repos.roles.findActiveVisibleByIdForWorkspace({
    id: args.demoteCallerToRoleId,
    workspaceId: args.workspaceId,
  });
  validateDemoteRole(demoteRole, args.ownerRole.id);

  return {
    caller: access.membership,
    target,
    demoteRole,
    ownerRole: args.ownerRole,
  };
}

function validateDemoteRole(
  role: Role | null,
  ownerRoleId: string,
): asserts role is Role {
  if (!role) {
    throw new ApiError("NOT_FOUND", "Role not found");
  }
  if (role.scope !== "workspace") {
    throw new ApiError("INVALID_INPUT", "Role must be workspace-scoped");
  }
  if (role.id === ownerRoleId) {
    throw new ApiError("INVALID_INPUT", "Cannot demote caller to Owner role.");
  }
}

function roleLabel(role: Role): string {
  return role.name || role.key || "a workspace role";
}
