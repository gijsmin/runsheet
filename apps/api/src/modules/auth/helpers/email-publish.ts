import type { PubSubPublisher } from "@runsheet/pubsub";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";

/** Publishes send requests for auth security emails queued in the current request. */
export const publishAuthEmailSendRequests = async (args: {
  pubsub: PubSubPublisher;
  outboxIds: readonly string[];
  correlationId: string;
  actorId?: string | undefined;
}): Promise<void> => {
  for (const outboxId of args.outboxIds) {
    await publishEmailSendRequested(args.pubsub, {
      outboxId,
      correlationId: args.correlationId,
      ...(args.actorId ? { actorId: args.actorId } : {}),
    });
  }
};
