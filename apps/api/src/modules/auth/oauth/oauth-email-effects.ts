import type { PubSubPublisher } from "@runsheet/pubsub";
import type { FastifyRequest } from "fastify";
import { publishAuthEmailSendRequests } from "../helpers/email-publish";

export const publishOAuthLinkedIdentityEmail = async (args: {
  pubsub: PubSubPublisher;
  linkedEmailId: string | undefined;
  request: FastifyRequest;
  actorId: string;
}): Promise<void> => {
  // Best-effort post-commit trigger over the durable security-notification
  // email outbox row. There is no poller fallback.
  await publishAuthEmailSendRequests({
    pubsub: args.pubsub,
    outboxIds: args.linkedEmailId ? [args.linkedEmailId] : [],
    correlationId: String(args.request.id),
    actorId: args.actorId,
  });
};
