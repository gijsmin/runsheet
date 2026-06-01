import type { DbClient } from "../types";
import { createWorkspaceBillingOverLimitRepository } from "./workspace-billing/over-limit";
import { createWorkspaceBillingPaymentMethodRepository } from "./workspace-billing/payment-method";
import { createWorkspaceBillingSubscriptionRepository } from "./workspace-billing/subscription";

export type WorkspaceBillingRepository = ReturnType<
  typeof createWorkspaceBillingRepository
>;

/** Repository factory for the `workspace_billing` table. */
export const createWorkspaceBillingRepository = (db: DbClient) => ({
  ...createWorkspaceBillingSubscriptionRepository(db),
  ...createWorkspaceBillingPaymentMethodRepository(db),
  ...createWorkspaceBillingOverLimitRepository(db),
});
