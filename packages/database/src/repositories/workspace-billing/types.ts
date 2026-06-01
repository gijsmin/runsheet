import type {
  BillingInterval,
  BillingPlanKey,
  BillingSubscriptionStatus,
} from "../../enums";
import type { NewWorkspaceBilling } from "../../schema/workspace-billing";

export type CreateFreeWorkspaceBillingInput = Pick<
  NewWorkspaceBilling,
  "workspaceId"
>;

export type SyncStripeSubscriptionInput = {
  workspaceId: string;
  stripeCustomerId: string;
  stripeSubscriptionId: string;
  planKey: BillingPlanKey;
  billingInterval: BillingInterval;
  subscriptionStatus: BillingSubscriptionStatus;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  clearPending?: boolean;
  syncedAt?: Date;
};

export type SetPendingPlanChangeInput = {
  workspaceId: string;
  pendingPlanKey: BillingPlanKey;
  pendingInterval: BillingInterval;
  pendingEffectiveAt: Date;
  stripeSubscriptionScheduleId: string;
  syncedAt?: Date;
};

type BillingPaymentMethodSummaryInput = {
  brand: string;
  last4: string;
  expMonth?: number | null;
  expYear?: number | null;
};

export type UpdateBillingSummaryInput = {
  workspaceId: string;
  expectedStripeCustomerId: string;
  expectedStripeSubscriptionId: string | null;
  billingEmail?: string | null;
  paymentMethod?: BillingPaymentMethodSummaryInput | null;
  nextPaymentAttemptAt?: Date | null;
  syncedAt?: Date;
};

export type SetOverLimitInput = {
  workspaceId: string;
  overLimit: boolean;
};
