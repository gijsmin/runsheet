import { logger } from "@runsheet/observability";
import type { PubSubPublisher } from "@runsheet/pubsub";

export type PublishBillingActionRequestedArgs = {
  workspaceId: string;
  outboxId: string;
  correlationId?: string;
  actorId?: string;
};

/**
 * Best-effort, post-commit trigger for a durable billing action outbox row. The
 * outbox row is the source of truth, but there is no poller fallback, so a
 * failed publish is logged with manual-recovery context and swallowed — it never
 * fails the already-committed request. Call this only AFTER the transaction that
 * wrote the outbox row has committed.
 */
export const publishBillingActionRequested = async (
  pubsub: PubSubPublisher,
  args: PublishBillingActionRequestedArgs,
): Promise<void> => {
  try {
    await pubsub.publish(
      "billingActionRequested",
      { workspaceId: args.workspaceId, outboxId: args.outboxId },
      {
        workspaceId: args.workspaceId,
        ...(args.correlationId !== undefined
          ? { correlationId: args.correlationId }
          : {}),
        ...(args.actorId !== undefined ? { actorId: args.actorId } : {}),
      },
    );
  } catch (error) {
    // No poller fallback: the durable billing action outbox row is committed but
    // will NOT be processed automatically when this publish fails — it needs
    // manual recovery (see docs/pubsub-migration.md). Log enough context to find
    // + replay the row.
    logger.warn({
      err: error,
      event: "pubsub.publish_failed",
      topic: "billing.action.requested.v1",
      outboxId: args.outboxId,
      workspaceId: args.workspaceId,
      ...(args.correlationId !== undefined
        ? { correlationId: args.correlationId }
        : {}),
      ...(args.actorId !== undefined ? { actorId: args.actorId } : {}),
      manualRecoveryRequired: true,
      msg: "pubsub.publish_failed",
    });
  }
};
