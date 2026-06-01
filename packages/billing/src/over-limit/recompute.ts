import type { Repositories } from "@runsheet/database";
import { getWorkspaceLimitUsage } from "./limit-usage-read-model";

/** Recomputes and persists the workspace-wide over-limit flag from current usage. */
export const recomputeOverLimit = async (
  repos: Repositories,
  workspaceId: string,
): Promise<void> => {
  const usage = await getWorkspaceLimitUsage(repos, workspaceId);
  await repos.workspaceBilling.setOverLimit({
    workspaceId,
    overLimit: usage.violations.length > 0,
  });
};
