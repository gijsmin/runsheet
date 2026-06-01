import { BillingPaymentMethodFragment } from "@/graphql/fragments/billing-payment-method";
import { graphql } from "@/lib/graphql";

/**
 * Snapshot of a workspace's current billing state.
 *
 * `billingEmail`, `defaultPaymentMethod`, and `nextPaymentAttemptAt` are
 * persisted safe summary fields. UI must still degrade when null because
 * Stripe webhooks/outbox sync can lag Customer Portal changes.
 */
export const WorkspaceBillingFragment = graphql(
  `
    fragment WorkspaceBillingFields on WorkspaceBilling {
      workspaceId
      planKey
      billingInterval
      subscriptionStatus
      currentPeriodEnd
      cancelAtPeriodEnd
      overLimit
      lastSyncedAt
      pendingPlanKey
      pendingInterval
      pendingEffectiveAt
      billingEmail
      nextPaymentAttemptAt
      defaultPaymentMethod {
        ...BillingPaymentMethodFields
      }
    }
  `,
  [BillingPaymentMethodFragment],
);
