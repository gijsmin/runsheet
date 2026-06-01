import type { PubSub } from "@google-cloud/pubsub";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";
import type { PubSubHandlers } from "../../types";

export type GcpPubSubPublisherOptions = {
  projectId: string;
  /** Inject a client for tests; otherwise a real `PubSub` client is created. */
  pubSubClient?: PubSub;
};

/**
 * GCP Pub/Sub push message. GCP includes both camelCase and snake_case forms of
 * `messageId`/`publishTime`, and `deliveryAttempt` may appear here or at the top
 * level of the push body.
 */
export const gcpPushMessageSchema = z.object({
  data: z.string(),
  messageId: z.string().optional(),
  message_id: z.string().optional(),
  publishTime: z.string().optional(),
  publish_time: z.string().optional(),
  attributes: z.record(z.string(), z.string()).optional(),
  deliveryAttempt: z.number().optional(),
});

/** GCP Pub/Sub push request body. */
export const gcpPushBodySchema = z.object({
  message: gcpPushMessageSchema,
  subscription: z.string().optional(),
  deliveryAttempt: z.number().optional(),
});

export type GcpPushBody = z.infer<typeof gcpPushBodySchema>;

/** Minimal structural logger so the route does not depend on a concrete logger. */
export type PubSubRouteLogger = {
  info: (obj: Record<string, unknown>) => void;
  warn: (obj: Record<string, unknown>) => void;
};

export type RegisterGcpPubSubPushRouteOptions = {
  app: FastifyInstance;
  path: string;
  handlers: PubSubHandlers;
  logger?: PubSubRouteLogger;
  onInvalidMessage?: (info: { reason: string; topic?: string }) => void;
  onUnhandledTopic?: (info: { topic: string }) => void;
  /** Return `false` to reject the push request (responds 401) before processing. */
  verifyRequest?: (request: FastifyRequest) => boolean | Promise<boolean>;
};
