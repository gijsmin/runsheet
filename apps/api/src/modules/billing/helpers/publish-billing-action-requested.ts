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
 * outbox row is the source of truth; the worker backstop can recover missed
 * publishes, while this push path gives low-latency delivery. Call only AFTER
 * the transaction that wrote the outbox row has committed.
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
    // The committed outbox row remains recoverable by the worker backstop; keep
    // enough context for operators when the backstop is disabled or delayed.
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
