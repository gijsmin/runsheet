import type { WorkspaceMembershipResolvers } from "@generated/resolvers";
import { loadRequired } from "@/core/graphql/loaders/required";
import { toAuthUser } from "@/modules/auth/mapper";
import { toUser } from "@/modules/users/mapper";
import { toGraphQLRole } from "../roles/mapper";
import { toGraphQLWorkspace } from "../workspace/mapper";

/** Field resolvers for the dashboard-facing `WorkspaceMembership` type. */
export const workspaceMembershipFieldResolvers: WorkspaceMembershipResolvers = {
  workspace: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.workspaceById.load(parent.workspaceId),
      "Workspace could not be resolved",
    ).then(toGraphQLWorkspace),
  user: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.userById.load(parent.userId),
      "User could not be resolved",
    ).then((row) => toUser(toAuthUser(row))),
  role: (parent, _args, ctx) =>
    loadRequired(
      ctx.loaders.roleById.load(parent.roleId),
      "Workspace membership role could not be resolved",
    ).then((row) =>
      toGraphQLRole(row, { workspaceContextId: parent.workspaceId }),
    ),
};
