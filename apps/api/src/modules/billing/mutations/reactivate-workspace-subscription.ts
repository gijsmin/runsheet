import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError, isApiError } from "@/core/errors/api-error";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { assertWorkspaceActive } from "@/modules/workspaces/helpers/assertions";
import { requireWorkspacePermission } from "@/modules/workspaces/members/access";
import { recordBillingSubscriptionReactivated } from "../activity";
import { enqueueBillingSubscriptionReactivatedEmail } from "../helpers/billing-emails";
import {
  isPaidPlanKey,
  requireBillingInterval,
  safeStripeFailureReason,
} from "../helpers/coerce";
import { buildBillingIdempotencyKey } from "../helpers/idempotency";
import { toWorkspaceBillingGraphQL } from "../mapper";
import { normalizeStripeSubscription } from "../webhook/stripe-objects";

export const reactivateWorkspaceSubscriptionResolver: NonNullable<
  MutationResolvers["reactivateWorkspaceSubscription"]
> = async (_parent, { workspaceId }, ctx) => {
  await requireWorkspacePermission(
    ctx,
    workspaceId,
    "workspace.billing.change_plan",
  );

  const workspace = await ctx.loaders.workspaceById.load(workspaceId);
  assertWorkspaceActive(workspace);

  try {
    // Phase 1: load + validate. Reactivation requires an existing schedule
    // to cancel (asymmetric vs cancel which is idempotent on `true`).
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
          "A paid subscription is required before reactivating",
        );
      }
      if (!billing.cancelAtPeriodEnd) {
        throw new ApiError(
          "INVALID_INPUT",
          "Subscription is not scheduled for cancellation",
        );
      }
      return {
        billing,
        paidPlanKey: billing.planKey,
        subscriptionId: billing.stripeSubscriptionId,
        // Include the current period end in the idempotency key so a later
        // cancel-then-reactivate cycle uses a different key.
        currentPeriodEndIso:
          billing.currentPeriodEnd?.toISOString() ?? "no-period",
      };
    });

    // Phase 2: Stripe call outside the row lock.
    const subscription =
      await ctx.billingStripe.setSubscriptionCancelAtPeriodEnd(
        {
          subscriptionId: intent.subscriptionId,
          cancelAtPeriodEnd: false,
        },
        {
          idempotencyKey: buildBillingIdempotencyKey(
            "reactivate",
            workspaceId,
            intent.subscriptionId,
            intent.currentPeriodEndIso,
          ),
        },
      );
    const normalized = normalizeStripeSubscription(subscription);

    // Phase 3: persist + activity + email with a re-read guard.
    let reactivatedEmailOutboxId: string | undefined;
    const row = await ctx.db.transaction(async ({ repos }) => {
      const fresh =
        await repos.workspaceBilling.findByWorkspaceIdForUpdate(workspaceId);
      if (!fresh) {
        throw new ApiError(
          "INTERNAL_SERVER_ERROR",
          "Workspace billing row is missing",
        );
      }
      if (!fresh.cancelAtPeriodEnd) return fresh;

      const updated =
        await repos.workspaceBilling.setCancelAtPeriodEndFromStripe({
          workspaceId,
          cancelAtPeriodEnd: false,
          currentPeriodEnd: normalized.currentPeriodEnd,
        });
      await recordBillingSubscriptionReactivated(repos, {
        workspaceId,
        planKey: intent.paidPlanKey,
      });
      const reactivatedEmail = await enqueueBillingSubscriptionReactivatedEmail(
        repos,
        env.email,
        {
          workspaceId,
          planKey: intent.paidPlanKey,
          billingInterval: requireBillingInterval(
            intent.billing.billingInterval,
          ),
          currentPeriodEnd: normalized.currentPeriodEnd,
        },
      );
      if (reactivatedEmail?.status === "queued") {
        reactivatedEmailOutboxId = reactivatedEmail.id;
      }
      return updated;
    });

    // No poller fallback: trigger the reactivated-email outbox row after commit.
    if (reactivatedEmailOutboxId) {
      await publishEmailSendRequested(ctx.pubsub, {
        outboxId: reactivatedEmailOutboxId,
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
      msg: "billing.subscription_reactivate_failed",
    });
    throw new ApiError(
      "BILLING_STRIPE_UPDATE_FAILED",
      "Subscription could not be reactivated",
    );
  }
};
