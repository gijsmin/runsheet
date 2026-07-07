import { processBillingOutboxRowById } from "@runsheet/billing/outbox";
import { logger } from "@runsheet/observability";
import type { MessageHandler } from "@runsheet/pubsub";
import type { PubSubHandlerDeps } from "./deps";

/**
 * Worker side of the `billing.action.requested.v1` trigger. Loads + processes
 * the durable billing action outbox row by id, reusing the existing Stripe
 * dispatch + retry/backoff/idempotency semantics. Idempotent: a redelivered
 * message whose row is already processed is a no-op; a fresh lock leaves the
 * entry unacked so it is retried until reclaimable. Trusts only the
 * `outboxId` from the payload. Does NOT catch errors: an unexpected failure
 * propagates so the stream consumer skips the ack and the entry is reclaimed and
 * retried. Missed publishes are drained by the low-frequency outbox backstop;
 * payment guarantees remain behind the durable outbox row.
 */
export const createBillingActionRequestedHandler =
  (deps: PubSubHandlerDeps): MessageHandler<"billingActionRequested"> =>
  async (message) => {
    const { outboxId, workspaceId } = message.payload;
    logger.info({
      event: "pubsub.handling",
      topic: "billing.action.requested.v1",
      messageId: message.id,
      outboxId,
      workspaceId,
      deliveryAttempt: message.metadata.deliveryAttempt,
    });

    const outcome = await processBillingOutboxRowById(
      { db: deps.db, repos: deps.repos, billingStripe: deps.billingStripe },
      {
        outboxId,
        leaseSeconds: deps.billingLeaseSeconds,
        maxAttempts: deps.billingMaxAttempts,
        logger,
      },
    );

    logger.info({
      event: "pubsub.handled",
      topic: "billing.action.requested.v1",
      messageId: message.id,
      outboxId,
      outcome,
    });
  };
