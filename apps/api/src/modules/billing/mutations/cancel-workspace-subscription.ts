import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError, isApiError } from "@/core/errors/api-error";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { assertWorkspaceActive } from "@/modules/workspaces/helpers/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordBillingSubscriptionCanceled } from "../activity";
import { enqueueBillingSubscriptionCanceledEmail } from "../helpers/billing-emails";
import {
  isPaidPlanKey,
  requireBillingInterval,
  safeStripeFailureReason,
} from "../helpers/coerce";
import { buildBillingIdempotencyKey } from "../helpers/idempotency";
import { toWorkspaceBillingGraphQL } from "../mapper";
import { normalizeStripeSubscription } from "../webhook/stripe-objects";

export const cancelWorkspaceSubscriptionResolver: NonNullable<
  MutationResolvers["cancelWorkspaceSubscription"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.billing.change_plan",
  );

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  assertWorkspaceActive(workspace);

  try {
    // Phase 1: load + validate. Short-circuit early on idempotent retries.
    const intent = await ctx.db.transaction(async ({ repos }) => {
      const billing =
        await repos.workspaceBilling.findByWorkspaceIdForUpdate(workspaceId);
      if (!billing) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Workspace billing row is missing",
        );
      }
      if (!billing.stripeSubscriptionId || !isPaidPlanKey(billing.planKey)) {
        throw new ApiError(
          "BILLING_NO_SUBSCRIPTION",
          "A paid subscription is required before canceling",
        );
      }
      if (billing.cancelAtPeriodEnd) return { kind: "noop" as const, billing };
      return {
        kind: "proceed" as const,
        billing,
        paidPlanKey: billing.planKey,
        subscriptionId: billing.stripeSubscriptionId,
      };
    });
    if (intent.kind === "noop")
      return toWorkspaceBillingGraphQL(intent.billing);

    // Phase 2: Stripe call outside the row lock, idempotent by subscription id.
    const subscription =
      await ctx.billingStripe.setSubscriptionCancelAtPeriodEnd(
        {
          subscriptionId: intent.subscriptionId,
          cancelAtPeriodEnd: true,
        },
        {
          idempotencyKey: buildBillingIdempotencyKey(
            "cancel-at-period-end",
            workspaceId,
            intent.subscriptionId,
          ),
        },
      );
    const normalized = normalizeStripeSubscription(subscription);
    const cancellationEffectiveAt = requireCurrentPeriodEnd(
      normalized.currentPeriodEnd,
    );

    // Phase 3: persist + activity + email. Re-read the row; if a webhook beat
    // us to it, return the already-canceling billing row as the no-op.
    let canceledEmailOutboxId: string | undefined;
    const row = await ctx.db.transaction(async ({ repos }) => {
      const fresh =
        await repos.workspaceBilling.findByWorkspaceIdForUpdate(workspaceId);
      if (!fresh) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Workspace billing row is missing",
        );
      }
      if (fresh.cancelAtPeriodEnd) return fresh;

      const updated =
        await repos.workspaceBilling.setCancelAtPeriodEndFromStripe({
          workspaceId,
          cancelAtPeriodEnd: true,
          currentPeriodEnd: cancellationEffectiveAt,
        });
      await recordBillingSubscriptionCanceled(repos, {
        workspaceId,
        planKey: intent.paidPlanKey,
        interval: requireBillingInterval(intent.billing.billingInterval),
        cancelAtPeriodEnd: true,
        effectiveAt: cancellationEffectiveAt,
      });
      const canceledEmail = await enqueueBillingSubscriptionCanceledEmail(
        repos,
        env.email,
        {
          workspaceId,
          planKey: intent.paidPlanKey,
          billingInterval: requireBillingInterval(
            intent.billing.billingInterval,
          ),
          cancellationEffectiveAt,
        },
      );
      if (canceledEmail?.status === "queued") {
        canceledEmailOutboxId = canceledEmail.id;
      }
      return updated;
    });

    // No poller fallback: trigger the canceled-email outbox row after commit.
    if (canceledEmailOutboxId) {
      await publishEmailSendRequested(ctx.pubsub, {
        outboxId: canceledEmailOutboxId,
        workspaceId,
        correlationId: ctx.requestId,
        ...(ctx.session ? { actorId: ctx.session.userId } : {}),
      });
    }

    return toWorkspaceBillingGraphQL(row);
  } catch (err) {
    if (isApiError(err)) throw err;
    logger.warn({
      workspace_id: workspaceId,
      reason: safeStripeFailureReason(err),
      msg: "billing.subscription_cancel_failed",
    });
    throw new ApiError(
      "BILLING_STRIPE_UPDATE_FAILED",
      "Subscription could not be canceled",
    );
  }
};

const requireCurrentPeriodEnd = (value: Date | null): Date => {
  if (value) return value;
  throw new ApiError(
    "INTERNAL_SERVER_ERROR",
    "Paid subscription period end is missing",
  );
};
