import type { Repositories } from "@runsheet/database";
import type { LimitViolation } from "./limit-usage";
import { getWorkspaceLimitUsage } from "./limit-usage";

export type LimitCheckResult =
  | { ok: true }
  | ({ ok: false; reason: "limit" } & LimitViolation);

/** Checks whether a workspace may create or restore another billable event. */
export const canCreateActiveEvent = async (
  repos: Repositories,
  workspaceId: string,
): Promise<LimitCheckResult> => {
  const usage = await getWorkspaceLimitUsage(repos, workspaceId);
  const limit = usage.limits.activeEvents;
  if (limit === null || usage.counts.activeEvents < limit) return { ok: true };
  return {
    ok: false,
    reason: "limit",
    resource: "active_events",
    current: usage.counts.activeEvents,
    limit,
  };
};
