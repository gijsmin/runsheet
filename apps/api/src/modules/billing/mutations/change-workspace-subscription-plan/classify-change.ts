import { ApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { isPaidPlanKey } from "../../helpers/coerce";
import { isImmediateChange } from "./plan-change-policy";
import type { ChangePlanTarget, ClassifiedChange } from "./types";

export const classifySubscriptionPlanChange = (
  ctx: GraphQLContext,
  args: { workspaceId: string } & ChangePlanTarget,
): Promise<ClassifiedChange> =>
  ctx.db.transaction(async ({ repos }) => {
    const billing = await repos.workspaceBilling.findByWorkspaceIdForUpdate(
      args.workspaceId,
    );
    if (!billing) {
      throw new ApiError(
        "INTERNAL_SERVER_ERROR",
        "Workspace billing row is missing",
      );
    }
    if (!billing.stripeSubscriptionId || !isPaidPlanKey(billing.planKey)) {
      throw new ApiError(
        "BILLING_NO_SUBSCRIPTION",
        "A paid subscription is required before changing plan",
      );
    }

    const fromPaidPlanKey = billing.planKey;
    if (
      billing.planKey === args.targetPlanKey &&
      billing.billingInterval === args.targetInterval &&
      !billing.pendingPlanKey &&
      !billing.pendingInterval &&
      !billing.pendingEffectiveAt &&
      !billing.stripeSubscriptionScheduleId
    ) {
      return { kind: "noop", billing };
    }

    return {
      kind: "proceed",
      billing,
      fromPaidPlanKey,
      subscriptionId: billing.stripeSubscriptionId,
      scheduleIdFromBilling: billing.stripeSubscriptionScheduleId,
      immediate: isImmediateChange(
        fromPaidPlanKey,
        billing.billingInterval,
        args.targetPlanKey,
        args.targetInterval,
      ),
    };
  });
