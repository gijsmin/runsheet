import type {
  BillingInterval as GraphQLBillingInterval,
  Plan as GraphQLPlan,
  PlanKey as GraphQLPlanKey,
  SubscriptionStatus as GraphQLSubscriptionStatus,
  WorkspaceBilling as GraphQLWorkspaceBilling,
} from "@generated/resolvers";
import type { BillingInterval, PlanConfig, PlanKey } from "@runsheet/billing";
import { PLANS } from "@runsheet/billing";
import type { WorkspaceBilling } from "@runsheet/database";

export const toGraphQLPlanKey = (planKey: PlanKey): GraphQLPlanKey => {
  switch (planKey) {
    case PLANS.FREE:
      return "FREE";
    case PLANS.PRO:
      return "PRO";
    case PLANS.SCALE:
      return "SCALE";
    case PLANS.ENTERPRISE:
      return "ENTERPRISE";
  }
};

export const fromGraphQLPlanKey = (planKey: GraphQLPlanKey): PlanKey => {
  switch (planKey) {
    case "FREE":
      return PLANS.FREE;
    case "PRO":
      return PLANS.PRO;
    case "SCALE":
      return PLANS.SCALE;
    case "ENTERPRISE":
      return PLANS.ENTERPRISE;
  }
};

export const fromGraphQLBillingInterval = (
  interval: GraphQLBillingInterval,
): BillingInterval => {
  switch (interval) {
    case "MONTHLY":
      return "monthly";
    case "YEARLY":
      return "yearly";
  }
};

const toGraphQLBillingInterval = (
  interval: WorkspaceBilling["billingInterval"],
): GraphQLBillingInterval | null => {
  switch (interval) {
    case "monthly":
      return "MONTHLY";
    case "yearly":
      return "YEARLY";
    case null:
      return null;
    default:
      return null;
  }
};

const toGraphQLSubscriptionStatus = (
  status: WorkspaceBilling["subscriptionStatus"],
): GraphQLSubscriptionStatus => {
  switch (status) {
    case PLANS.FREE:
      return "FREE";
    case "trialing":
      return "TRIALING";
    case "active":
      return "ACTIVE";
    case "past_due":
      return "PAST_DUE";
    case "canceled":
      return "CANCELED";
    case "unpaid":
      return "UNPAID";
    case "incomplete":
      return "INCOMPLETE";
    default:
      return "FREE";
  }
};

export const toWorkspaceBillingGraphQL = (
  row: WorkspaceBilling,
): GraphQLWorkspaceBilling => ({
  workspaceId: row.workspaceId,
  planKey: toGraphQLPlanKey(row.planKey as PlanKey),
  billingInterval: toGraphQLBillingInterval(row.billingInterval),
  subscriptionStatus: toGraphQLSubscriptionStatus(row.subscriptionStatus),
  currentPeriodEnd: row.currentPeriodEnd,
  cancelAtPeriodEnd: row.cancelAtPeriodEnd,
  overLimit: row.overLimit,
  lastSyncedAt: row.lastSyncedAt,
  pendingPlanKey: row.pendingPlanKey
    ? toGraphQLPlanKey(row.pendingPlanKey as PlanKey)
    : null,
  pendingInterval: toGraphQLBillingInterval(row.pendingInterval),
  pendingEffectiveAt: row.pendingEffectiveAt,
  billingEmail: row.billingEmail,
  defaultPaymentMethod:
    row.paymentMethodBrand && row.paymentMethodLast4
      ? {
          brand: row.paymentMethodBrand,
          last4: row.paymentMethodLast4,
          expMonth: row.paymentMethodExpMonth,
          expYear: row.paymentMethodExpYear,
        }
      : null,
  nextPaymentAttemptAt: row.nextPaymentAttemptAt,
});

export const toPlanGraphQL = (plan: PlanConfig): GraphQLPlan => ({
  key: toGraphQLPlanKey(plan.planKey),
  displayName: plan.displayName,
  yearlyMonthlyPriceCents: plan.prices.yearlyMonthly,
  monthlyPriceCents: plan.prices.monthly,
  currency: plan.prices.currency,
  limits: plan.limits,
  features: plan.features,
});
