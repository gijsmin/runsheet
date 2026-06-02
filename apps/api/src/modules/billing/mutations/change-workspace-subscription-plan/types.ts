import type { BillingInterval } from "@runsheet/billing";
import type { WorkspaceBilling } from "@runsheet/database";
import type {
  NormalizedStripeSubscription,
  PaidPlanKey,
} from "../../webhook/stripe-objects";

export type ChangePlanTarget = {
  targetPlanKey: PaidPlanKey;
  targetInterval: BillingInterval;
};

export type ClassifiedChange =
  | { kind: "noop"; billing: WorkspaceBilling }
  | {
      kind: "proceed";
      billing: WorkspaceBilling;
      fromPaidPlanKey: PaidPlanKey;
      subscriptionId: string;
      scheduleIdFromBilling: string | null;
      immediate: boolean;
    };

export type ProceedingChange = Extract<ClassifiedChange, { kind: "proceed" }>;

export type AppliedStripeChange =
  | {
      kind: "immediate";
      normalized: NormalizedStripeSubscription;
    }
  | {
      kind: "scheduled";
      scheduleId: string;
      effectiveAt: Date;
    };
