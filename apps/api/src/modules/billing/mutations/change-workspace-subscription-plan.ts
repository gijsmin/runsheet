import type { MutationResolvers } from "@generated/resolvers";
import type { BillingInterval } from "@runsheet/billing";
import { resolveStripePriceId } from "@runsheet/billing/stripe-client";
import type { WorkspaceBilling } from "@runsheet/database";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError, isApiError } from "@/core/errors/api-error";
import type { GraphQLContext } from "@/core/graphql/context";
import { assertWorkspaceActive } from "@/modules/workspaces/helpers/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordBillingPlanChanged } from "../activity";
import {
  billingIntervalOrNull,
  isPaidPlanKey,
  safeStripeFailureReason,
} from "../helpers/coerce";
import { buildBillingIdempotencyKey } from "../helpers/idempotency";
import {
  fromGraphQLBillingInterval,
  fromGraphQLPlanKey,
  toWorkspaceBillingGraphQL,
} from "../mapper";
import {
  getPrimarySubscriptionItemSnapshot,
  getStripeObjectId,
  type NormalizedStripeSubscription,
  normalizeStripeSubscription,
  type PaidPlanKey,
} from "../webhook/stripe-objects";

type ClassifiedChange =
  | { kind: "noop"; billing: WorkspaceBilling }
  | {
      kind: "proceed";
      billing: WorkspaceBilling;
      fromPaidPlanKey: PaidPlanKey;
      subscriptionId: string;
      scheduleIdFromBilling: string | null;
      immediate: boolean;
    };

type AppliedStripeChange =
  | {
      kind: "immediate";
      normalized: NormalizedStripeSubscription;
    }
  | {
      kind: "scheduled";
      scheduleId: string;
      effectiveAt: Date;
    };

export const changeWorkspaceSubscriptionPlanResolver: NonNullable<
  MutationResolvers["changeWorkspaceSubscriptionPlan"]
> = async (_parent, { workspaceId, planKey, interval }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.billing.change_plan",
  );

  const targetPlanKey = fromGraphQLPlanKey(planKey);
  if (!isPaidPlanKey(targetPlanKey)) {
    throw new ApiError(
      "BILLING_INVALID_TARGET_PLAN",
      "Paid subscription changes are available only for Pro and Scale",
    );
  }
  const targetInterval = fromGraphQLBillingInterval(interval);

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  assertWorkspaceActive(workspace);

  try {
    const intent = await classifyChange(ctx, {
      workspaceId,
      targetPlanKey,
      targetInterval,
    });
    if (intent.kind === "noop")
      return toWorkspaceBillingGraphQL(intent.billing);

    const stripeChange = await applyStripeChange(ctx, {
      workspaceId,
      intent,
      targetPlanKey,
      targetInterval,
    });
    const row = await commitToDb(ctx, {
      workspaceId,
      intent,
      stripeChange,
      targetPlanKey,
      targetInterval,
    });
    return toWorkspaceBillingGraphQL(row);
  } catch (err) {
    if (isApiError(err)) throw err;
    logger.warn({
      workspace_id: workspaceId,
      target_plan_key: targetPlanKey,
      target_interval: targetInterval,
      reason: safeStripeFailureReason(err),
      msg: "billing.subscription_update_failed",
    });
    throw new ApiError(
      "BILLING_STRIPE_UPDATE_FAILED",
      "Subscription could not be updated",
    );
  }
};

const classifyChange = (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    targetPlanKey: PaidPlanKey;
    targetInterval: BillingInterval;
  },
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

const applyStripeChange = async (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    intent: Extract<ClassifiedChange, { kind: "proceed" }>;
    targetPlanKey: PaidPlanKey;
    targetInterval: BillingInterval;
  },
): Promise<AppliedStripeChange> => {
  const subscription = await ctx.billingStripe.retrieveSubscription(
    args.intent.subscriptionId,
  );
  const item = getPrimarySubscriptionItemSnapshot(subscription);
  const targetPriceId = resolveStripePriceId(
    env.stripe,
    args.targetPlanKey,
    args.targetInterval,
  );

  if (args.intent.immediate) {
    const updatedSubscription = await ctx.billingStripe.updateSubscriptionPrice(
      {
        subscriptionId: args.intent.subscriptionId,
        subscriptionItemId: item.subscriptionItemId,
        priceId: targetPriceId,
      },
      {
        idempotencyKey: buildBillingIdempotencyKey(
          "update-subscription-price",
          args.workspaceId,
          args.intent.subscriptionId,
          targetPriceId,
        ),
      },
    );
    return {
      kind: "immediate",
      normalized: normalizeStripeSubscription(updatedSubscription),
    };
  }

  const scheduleId =
    args.intent.scheduleIdFromBilling ??
    getStripeObjectId(subscription.schedule) ??
    (
      await ctx.billingStripe.createSubscriptionScheduleFromSubscription(
        { subscriptionId: args.intent.subscriptionId },
        {
          idempotencyKey: buildBillingIdempotencyKey(
            "schedule-create",
            args.workspaceId,
            args.intent.subscriptionId,
          ),
        },
      )
    ).id;
  const schedule = await ctx.billingStripe.updateSubscriptionSchedule(
    {
      scheduleId,
      currentPriceId: item.priceId,
      targetPriceId,
      currentPeriodStart: item.currentPeriodStart,
      currentPeriodEnd: item.currentPeriodEnd,
      quantity: item.quantity,
    },
    {
      idempotencyKey: buildBillingIdempotencyKey(
        "schedule-update",
        args.workspaceId,
        scheduleId,
        targetPriceId,
        String(Math.floor(item.currentPeriodEnd.getTime() / 1000)),
      ),
    },
  );
  return {
    kind: "scheduled",
    scheduleId: schedule.id,
    effectiveAt: item.currentPeriodEnd,
  };
};

const commitToDb = (
  ctx: GraphQLContext,
  args: {
    workspaceId: string;
    intent: Extract<ClassifiedChange, { kind: "proceed" }>;
    stripeChange: AppliedStripeChange;
    targetPlanKey: PaidPlanKey;
    targetInterval: BillingInterval;
  },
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

const PLAN_RANK: Record<PaidPlanKey, number> = {
  pro: 1,
  scale: 2,
};

const isImmediateChange = (
  currentPlanKey: PaidPlanKey,
  currentInterval: string | null,
  targetPlanKey: PaidPlanKey,
  targetInterval: BillingInterval,
): boolean => {
  if (PLAN_RANK[targetPlanKey] > PLAN_RANK[currentPlanKey]) return true;
  if (PLAN_RANK[targetPlanKey] < PLAN_RANK[currentPlanKey]) return false;
  return currentInterval === "monthly" && targetInterval === "yearly";
};
