import { eq } from "drizzle-orm";
import { throwRepoInvariant } from "../../errors";
import {
  type WorkspaceBilling,
  workspaceBilling,
} from "../../schema/workspace-billing";
import type { DbClient } from "../../types";
import type { SetOverLimitInput } from "./types";

/** Builds workspace billing usage-limit repository methods. */
export const createWorkspaceBillingOverLimitRepository = (db: DbClient) => ({
  /** Updates only the over-limit flag for a workspace billing row. */
  setOverLimit: (args: SetOverLimitInput): Promise<WorkspaceBilling> =>
    db
      .update(workspaceBilling)
      .set({ overLimit: args.overLimit })
      .where(eq(workspaceBilling.workspaceId, args.workspaceId))
      .returning()
      .then(([row]) => {
        if (!row) {
          return throwRepoInvariant(
            "workspaceBilling",
            "setOverLimit",
            "update returned no rows",
          );
        }
        return row;
      }),
});
