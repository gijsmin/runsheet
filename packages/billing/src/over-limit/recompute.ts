import type { Repositories } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { getWorkspaceLimitUsage } from "./limit-usage-read-model";

/**
 * Recomputes and persists the workspace-wide over-limit flag from current usage.
 * The flag is always rewritten (self-healing), but the AC15 transition logs
 * (`billing.over_limit_entered` / `_cleared`) fire only when the flag actually
 * changes, so steady-state recomputes (e.g. the hourly job) stay quiet.
 */
export const recomputeOverLimit = async (
  repos: Repositories,
  workspaceId: string,
): Promise<void> => {
  const billing = await repos.workspaceBilling.findByWorkspaceId(workspaceId);
  const usage = await getWorkspaceLimitUsage(repos, workspaceId);
  const previous = billing?.overLimit ?? false;
  const next = usage.violations.length > 0;
  await repos.workspaceBilling.setOverLimit({ workspaceId, overLimit: next });
  if (next === previous) return;
  logger.info(
    next
      ? {
          event: "billing.over_limit_entered",
          workspace_id: workspaceId,
          plan_key: usage.planKey,
          violations: usage.violations,
          msg: "billing.over_limit_entered",
        }
      : {
          event: "billing.over_limit_cleared",
          workspace_id: workspaceId,
          plan_key: usage.planKey,
          msg: "billing.over_limit_cleared",
        },
  );
};
