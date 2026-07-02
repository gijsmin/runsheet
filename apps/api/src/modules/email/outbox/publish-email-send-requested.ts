import { logger } from "@runsheet/observability";
import type { PubSubPublisher } from "@runsheet/pubsub";

export type PublishEmailSendRequestedArgs = {
  outboxId: string;
  /** Optional: account-level emails (auth/security) have no workspace. */
  workspaceId?: string;
  correlationId?: string;
  actorId?: string;
};

/**
 * Best-effort, post-commit trigger for a durable email outbox row. The outbox
 * row is the source of truth; the worker backstop can recover missed publishes,
 * while this push path gives low-latency delivery. Call only AFTER the
 * transaction that wrote the outbox row has committed.
 */
export const publishEmailSendRequested = async (
  pubsub: PubSubPublisher,
  args: PublishEmailSendRequestedArgs,
): Promise<void> => {
  const workspaceScope =
    args.workspaceId !== undefined ? { workspaceId: args.workspaceId } : {};
  const publishMeta = {
    ...workspaceScope,
    ...(args.correlationId !== undefined
      ? { correlationId: args.correlationId }
      : {}),
    ...(args.actorId !== undefined ? { actorId: args.actorId } : {}),
  };
  try {
    await pubsub.publish(
      "emailSendRequested",
      { outboxId: args.outboxId, ...workspaceScope },
      publishMeta,
    );
  } catch (error) {
    // The committed outbox row remains recoverable by the worker backstop; keep
    // enough context for operators when the backstop is disabled or delayed.
    logger.warn({
      err: error,
      event: "pubsub.publish_failed",
      topic: "email.send.requested.v1",
      outboxId: args.outboxId,
      ...publishMeta,
      manualRecoveryRequired: true,
      msg: "pubsub.publish_failed",
    });
  }
};
