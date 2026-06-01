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
 * row is the source of truth, but there is no poller fallback, so a failed
 * publish is logged with manual-recovery context and swallowed — it never fails
 * the already-committed request. Call this only AFTER the transaction that wrote
 * the outbox row has committed.
 */
export const publishEmailSendRequested = async (
  pubsub: PubSubPublisher,
  args: PublishEmailSendRequestedArgs,
): Promise<void> => {
  try {
    await pubsub.publish(
      "emailSendRequested",
      {
        outboxId: args.outboxId,
        ...(args.workspaceId !== undefined
          ? { workspaceId: args.workspaceId }
          : {}),
      },
      {
        ...(args.workspaceId !== undefined
          ? { workspaceId: args.workspaceId }
          : {}),
        ...(args.correlationId !== undefined
          ? { correlationId: args.correlationId }
          : {}),
        ...(args.actorId !== undefined ? { actorId: args.actorId } : {}),
      },
    );
  } catch (error) {
    // No poller fallback: the durable outbox row is committed but will NOT be
    // processed automatically when this publish fails — it needs manual recovery
    // (see docs/pubsub-migration.md). Log enough context to find + replay the row.
    logger.warn({
      err: error,
      event: "pubsub.publish_failed",
      topic: "email.send.requested.v1",
      outboxId: args.outboxId,
      ...(args.workspaceId !== undefined
        ? { workspaceId: args.workspaceId }
        : {}),
      ...(args.correlationId !== undefined
        ? { correlationId: args.correlationId }
        : {}),
      ...(args.actorId !== undefined ? { actorId: args.actorId } : {}),
      manualRecoveryRequired: true,
      msg: "pubsub.publish_failed",
    });
  }
};
