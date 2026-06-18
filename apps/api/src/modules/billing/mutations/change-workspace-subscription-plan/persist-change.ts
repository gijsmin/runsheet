import type { WorkspaceBilling } from "@runsheet/database";
import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { recordBillingPlanChanged } from "../../activity";
import { recomputeOverLimit } from "../../entitlements";
import { billingIntervalOrNull } from "../../helpers/coerce";
import type {
  AppliedStripeChange,
  ChangePlanTarget,
  ProceedingChange,
} from "./types";

export const persistSubscriptionPlanChange = (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    intent: ProceedingChange;
    stripeChange: AppliedStripeChange;
  } & ChangePlanTarget,
): Promise<WorkspaceBilling> =>
  ctx.db.transaction(async ({ repos }) => {
    const fresh = await repos.workspaceBilling.findByWorkspaceIdForUpdate(
      args.workspaceId,
    );
    if (!fresh) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Workspace billing row is missing",
      );
    }

    if (args.stripeChange.kind === "immediate") {
      const { normalized } = args.stripeChange;
      if (
        fresh.planKey === normalized.planKey &&
        fresh.billingInterval === normalized.billingInterval &&
        fresh.stripeSubscriptionId === normalized.stripeSubscriptionId
      ) {
        return fresh;
      }
      const updated = await repos.workspaceBilling.syncStripeSubscription({
        workspaceId: args.workspaceId,
        stripeCustomerId: normalized.stripeCustomerId,
        stripeSubscriptionId: normalized.stripeSubscriptionId,
        planKey: normalized.planKey,
        billingInterval: normalized.billingInterval,
        subscriptionStatus: normalized.subscriptionStatus,
        currentPeriodEnd: normalized.currentPeriodEnd,
        cancelAtPeriodEnd: normalized.cancelAtPeriodEnd,
      });
      await recordBillingPlanChanged(repos, {
        workspaceId: args.workspaceId,
        fromPlanKey: args.intent.fromPaidPlanKey,
        toPlanKey: args.targetPlanKey,
        fromInterval: billingIntervalOrNull(
          args.intent.billing.billingInterval,
        ),
        toInterval: args.targetInterval,
        effectiveAt: new Date(),
      });
      // Recompute in the same tx so an immediate upgrade clears over-limit at
      // once. The scheduled branch below leaves the current plan unchanged, so
      // its recompute waits for the subscription.updated webhook that applies it.
      await recomputeOverLimit(repos, args.workspaceId);
      return updated;
    }

    if (
      fresh.pendingPlanKey === args.targetPlanKey &&
      fresh.pendingInterval === args.targetInterval &&
      fresh.stripeSubscriptionScheduleId === args.stripeChange.scheduleId
    ) {
      return fresh;
    }
    const updated = await repos.workspaceBilling.setPendingPlanChange({
      workspaceId: args.workspaceId,
      pendingPlanKey: args.targetPlanKey,
      pendingInterval: args.targetInterval,
      pendingEffectiveAt: args.stripeChange.effectiveAt,
      stripeSubscriptionScheduleId: args.stripeChange.scheduleId,
    });
    await recordBillingPlanChanged(repos, {
      workspaceId: args.workspaceId,
      fromPlanKey: args.intent.fromPaidPlanKey,
      toPlanKey: args.targetPlanKey,
      fromInterval: billingIntervalOrNull(args.intent.billing.billingInterval),
      toInterval: args.targetInterval,
      effectiveAt: args.stripeChange.effectiveAt,
    });
    return updated;
  });
