import type { Repositories, WorkspaceBilling } from "@runsheet/database";

/** Ensures the app seed workspace has a local billing row. Invoice history remains live Stripe data. */
export const seedAppBilling = (
  repos: Repositories,
  args: { workspaceId: string },
): Promise<WorkspaceBilling> =>
  repos.workspaceBilling.ensureFreeForWorkspace({
    workspaceId: args.workspaceId,
  });
