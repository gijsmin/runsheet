import { logger } from "@runsheet/observability";
import type { PubSubHandlers } from "@runsheet/pubsub";
import Fastify from "fastify";
import { env } from "../config";
import { registerPubSubRoutes } from "./register-pubsub-routes";

export type PubSubPushServer = { stop: () => Promise<void> };

/**
 * Starts a small dedicated Fastify server that receives GCP Pub/Sub push
 * deliveries. Kept separate from the plain-HTTP health server so the worker's
 * existing liveness/readiness surface is untouched.
 */
export const startPubSubPushServer = async (args: {
  handlers: PubSubHandlers;
}): Promise<PubSubPushServer> => {
  const app = Fastify({ logger: false });
  registerPubSubRoutes(app, args.handlers);
  await app.listen({ port: env.pubsubPush.port, host: env.pubsubPush.host });
  logger.info({
    msg: "Worker pub/sub push server listening",
    port: env.pubsubPush.port,
    path: env.pubsubPush.path,
  });

  return {
    stop: async () => {
      await app.close();
      logger.info({ msg: "Worker pub/sub push server stopped" });
    },
  };
};
