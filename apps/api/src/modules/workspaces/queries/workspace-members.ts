import type { QueryResolvers } from "@generated/resolvers";
import type {
  WorkspaceMembership,
  WorkspaceMembershipStatus,
} from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { fromGqlWorkspaceMemberStatus } from "../helpers/graphql-enums";
import { toWorkspaceMemberParent } from "../members/mapper";

/** Lists workspace memberships filtered by status; defaults to active only when no status is supplied. */
export const workspaceMembersResolver: NonNullable<
  QueryResolvers["workspaceMembers"]
> = async (_parent, { workspaceId, status }, ctx) => {
  await requireWorkspacePermission(ctx, workspaceId, "workspace.members.view");

  let statuses: readonly WorkspaceMembershipStatus[];
  if (status === null || status === undefined) {
    statuses = ["active"];
  } else if (status.length === 0) {
    throw new ApiError("INVALID_INPUT", "status must not be empty");
  } else {
    statuses = status.map(fromGqlWorkspaceMemberStatus);
  }

  const rows = await ctx.repos.workspaceMemberships.listForWorkspace({
    workspaceId,
    statuses,
  });
  primeWorkspaceMembershipRows(ctx, rows);
  return rows.map(toWorkspaceMemberParent);
};

const primeWorkspaceMembershipRows = (
  ctx: GraphQLContext,
  rows: readonly WorkspaceMembership[],
): void => {
  for (const row of rows) {
    if (row.status !== "active") continue;
    ctx.loaders.workspaceMembershipByIdActive.clear(row.id).prime(row.id, row);
    ctx.loaders.workspaceMembershipByUserAndWorkspace
      .clear({ userId: row.userId, workspaceId: row.workspaceId })
      .prime({ userId: row.userId, workspaceId: row.workspaceId }, row);
  }
};
