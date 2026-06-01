import type { FastifyReply, FastifyRequest } from "fastify";
import { dispatchMessage, interpretEnvelope } from "../../consumer";
import {
  gcpPushBodySchema,
  type RegisterGcpPubSubPushRouteOptions,
} from "./types";

/**
 * Registers a Fastify POST route that consumes GCP Pub/Sub push deliveries.
 *
 * Response matrix (see refinements): decode error, unknown topic, invalid
 * payload, and missing handler all log/hook and return 204 so GCP stops
 * retrying. A handler error is allowed to propagate, producing a non-2xx
 * response so GCP redelivers. App handlers never see the GCP request body.
 */
export const registerGcpPubSubPushRoute = (
  options: RegisterGcpPubSubPushRouteOptions,
): void => {
  const {
    app,
    path,
    handlers,
    logger,
    onInvalidMessage,
    onUnhandledTopic,
    verifyRequest,
  } = options;

  app.post(
    path,
    async (
      request: FastifyRequest,
      reply: FastifyReply,
    ): Promise<FastifyReply> => {
      if (verifyRequest) {
        const ok = await verifyRequest(request);
        if (!ok) {
          logger?.warn({ msg: "pubsub.push_unauthorized" });
          return reply.code(401).send();
        }
      }

      const parsedBody = gcpPushBodySchema.safeParse(request.body);
      if (!parsedBody.success) {
        logger?.warn({ msg: "pubsub.push_invalid_body" });
        onInvalidMessage?.({ reason: "invalid_push_body" });
        return reply.code(204).send();
      }

      const { message } = parsedBody.data;
      const providerMessageId = message.messageId ?? message.message_id;
      const deliveryAttempt =
        parsedBody.data.deliveryAttempt ?? message.deliveryAttempt;

      const decoded = Buffer.from(message.data, "base64").toString("utf8");
      const result = interpretEnvelope(decoded, {
        ...(deliveryAttempt !== undefined ? { deliveryAttempt } : {}),
        ...(providerMessageId !== undefined ? { providerMessageId } : {}),
      });

      if (result.status === "decode_error") {
        logger?.warn({
          msg: "pubsub.push_decode_error",
          reason: result.error.reason,
        });
        onInvalidMessage?.({ reason: result.error.reason });
        return reply.code(204).send();
      }
      if (result.status === "unknown_topic") {
        logger?.warn({ msg: "pubsub.push_unknown_topic", topic: result.topic });
        onUnhandledTopic?.({ topic: result.topic });
        return reply.code(204).send();
      }
      if (result.status === "invalid_payload") {
        logger?.warn({
          msg: "pubsub.push_invalid_payload",
          topic: result.topic,
        });
        onInvalidMessage?.({ reason: "invalid_payload", topic: result.topic });
        return reply.code(204).send();
      }

      // Handler errors intentionally propagate (→ non-2xx → GCP redelivers).
      const outcome = await dispatchMessage(handlers, result.message);
      if (outcome === "no_handler") {
        logger?.warn({
          msg: "pubsub.push_no_handler",
          topic: result.message.topic,
        });
        onUnhandledTopic?.({ topic: result.message.topic });
      }
      return reply.code(204).send();
    },
  );
};
