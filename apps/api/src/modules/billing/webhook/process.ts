import { redactStripeError } from "@runsheet/billing";
import { logger } from "@runsheet/observability";
import { sql } from "drizzle-orm";
import type Stripe from "stripe";
import type { AppContext } from "@/app/app-context";
import {
  type DeferredOutboxPublish,
  publishDeferredOutboxTriggers,
} from "./deferred-publishes";
import { dispatchStripeWebhookEvent, hashStripeEventId } from "./dispatch";

type WebhookProcessOutcome =
  | { status: "processed" | "duplicate_processed" }
  | { status: "retry_later" }
  | { status: "failed"; errorMessageRedacted: string };

type StripeWebhookStageError = Error & {
  webhookStage?: string;
};

export const processStripeWebhookEvent = async (
  appContext: AppContext,
  event: Stripe.Event,
): Promise<WebhookProcessOutcome> => {
  const eventIdHash = hashStripeEventId(event.id);
  const deferredPublishes: DeferredOutboxPublish[] = [];
  const outcome = await appContext.db.transaction(
    async ({ repos, db }): Promise<WebhookProcessOutcome> => {
      const inserted = await repos.stripeEvents.insertPendingOrIgnore({
        stripeEventId: event.id,
        eventType: event.type,
      });
      const row =
        inserted ??
        (await repos.stripeEvents.findByStripeEventIdForUpdate(event.id));
      if (!row) {
        throw new Error("Stripe webhook idempotency row could not be resolved");
      }

      if (!inserted && row.processingStatus === "processed") {
        logger.info({
          event: "billing.webhook_duplicate_processed",
          event_type: event.type,
          stripe_event_id_hash: eventIdHash,
          msg: "billing.webhook_duplicate_processed",
        });
        return { status: "duplicate_processed" };
      }

      if (!inserted && row.processingStatus === "failed") {
        await repos.stripeEvents.resetFailedToPending(event.id);
        await repos.stripeEvents.acquireProcessingLock(event.id);
      } else if (!inserted && row.processingStatus === "pending") {
        const acquired = await repos.stripeEvents.tryAcquireProcessingLock(
          event.id,
        );
        if (!acquired) {
          logger.warn({
            event: "billing.webhook_pending_retry",
            event_type: event.type,
            stripe_event_id_hash: eventIdHash,
            msg: "billing.webhook_pending_retry",
          });
          return { status: "retry_later" };
        }
      } else {
        await repos.stripeEvents.acquireProcessingLock(event.id);
      }

      await db.execute(sql`SAVEPOINT stripe_webhook_effects`);
      try {
        await dispatchStripeWebhookEvent({
          repos,
          billingStripe: appContext.billingStripe,
          event,
          eventIdHash,
          deferredPublishes,
        });
        await repos.stripeEvents.markProcessed({
          stripeEventId: event.id,
        });
        logger.info({
          event: "billing.webhook_processed",
          event_type: event.type,
          stripe_event_id_hash: eventIdHash,
          msg: "billing.webhook_processed",
        });
        await db.execute(sql`RELEASE SAVEPOINT stripe_webhook_effects`);
        return { status: "processed" };
      } catch (err) {
        await db.execute(sql`ROLLBACK TO SAVEPOINT stripe_webhook_effects`);
        await db.execute(sql`RELEASE SAVEPOINT stripe_webhook_effects`);
        const failureStage = getWebhookFailureStage(err);
        const errorMessageRedacted = redactStripeWebhookError(err);
        await repos.stripeEvents.markFailed({
          stripeEventId: event.id,
          eventType: event.type,
          errorMessageRedacted,
        });
        logger.error({
          event: "billing.webhook_failed",
          event_type: event.type,
          stripe_event_id_hash: eventIdHash,
          failure_stage: failureStage,
          error_message_redacted: errorMessageRedacted,
          msg: "billing.webhook_failed",
        });
        return { status: "failed", errorMessageRedacted };
      }
    },
  );

  // Publish outbox triggers only AFTER the tx commits with effects intact. A
  // savepoint rollback yields a non-`processed` outcome, so nothing is published
  // for rolled-back rows. Best-effort; the producer helpers log failures while
  // the committed rows remain recoverable by the worker backstop.
  if (outcome.status === "processed") {
    await publishDeferredOutboxTriggers(appContext.pubsub, deferredPublishes, {
      correlationId: eventIdHash,
    });
  }
  return outcome;
};

const redactStripeWebhookError = (err: unknown): string => {
  return redactStripeError(err, "Stripe webhook processing failed");
};

const getWebhookFailureStage = (err: unknown): string | null => {
  if (
    err instanceof Error &&
    "webhookStage" in err &&
    typeof (err as StripeWebhookStageError).webhookStage === "string"
  ) {
    return (err as StripeWebhookStageError).webhookStage ?? null;
  }
  return null;
};
