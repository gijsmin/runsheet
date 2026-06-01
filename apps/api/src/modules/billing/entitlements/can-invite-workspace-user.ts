import type { Repositories } from "@runsheet/database";
import type { LimitCheckResult } from "./can-create-active-event";
import { getWorkspaceLimitUsage } from "./limit-usage";

/** Checks whether a workspace may add another active workspace member. */
export const canInviteWorkspaceUser = async (
  repos: Repositories,
  workspaceId: string,
): Promise<LimitCheckResult> => {
  const usage = await getWorkspaceLimitUsage(repos, workspaceId);
  const limit = usage.limits.workspaceUsers;
  if (limit === null || usage.counts.workspaceUsers < limit)
    return { ok: true };
  return {
    ok: false,
    reason: "limit",
    resource: "workspace_users",
    current: usage.counts.workspaceUsers,
    limit,
  };
};
