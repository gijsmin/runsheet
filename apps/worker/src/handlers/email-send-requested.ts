import { processEmailOutboxRowById } from "@runsheet/email/worker";
import { logger } from "@runsheet/observability";
import type { MessageHandler } from "@runsheet/pubsub";
import type { PubSubHandlerDeps } from "./deps";

/**
 * Worker side of the `email.send.requested.v1` trigger. Loads + sends the
 * durable email outbox row by id, idempotently (a redelivered message whose row
 * is already sent is a no-op; a fresh lock leaves the entry unacked so it is
 * retried until reclaimable). Trusts only the `outboxId` from the payload. Does
 * NOT catch errors: an unexpected failure propagates so the stream consumer skips
 * the ack and the entry is reclaimed and retried. Missed publishes are drained
 * by the low-frequency outbox backstop.
 */
export const createEmailSendRequestedHandler =
  (deps: PubSubHandlerDeps): MessageHandler<"emailSendRequested"> =>
  async (message) => {
    const { outboxId, workspaceId } = message.payload;
    logger.info({
      event: "pubsub.handling",
      topic: "email.send.requested.v1",
      messageId: message.id,
      outboxId,
      workspaceId,
      deliveryAttempt: message.metadata.deliveryAttempt,
    });

    const { outcome } = await processEmailOutboxRowById({
      db: deps.db,
      repos: deps.repos,
      provider: deps.emailProvider,
      config: deps.emailWorkerConfig,
      logger,
      outboxId,
    });

    logger.info({
      event: "pubsub.handled",
      topic: "email.send.requested.v1",
      messageId: message.id,
      outboxId,
      outcome,
    });
  };
