import type { QueryResolvers, Resolvers } from "@generated/resolvers";
import { activityLogEntryFieldResolvers } from "./fields";
import { workspaceActivityResolver } from "./queries/workspace-activity";

export const activityQueryResolvers = {
  workspaceActivity: workspaceActivityResolver,
} satisfies Pick<QueryResolvers, "workspaceActivity">;

export const activityTypeResolvers = {
  ActivityLogEntry: activityLogEntryFieldResolvers,
} satisfies Pick<Resolvers, "ActivityLogEntry">;
