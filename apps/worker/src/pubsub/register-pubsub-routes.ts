import { timingSafeEqual } from "node:crypto";
import { logger } from "@runsheet/observability";
import type { PubSubHandlers } from "@runsheet/pubsub";
import {
  type PubSubRouteLogger,
  registerGcpPubSubPushRoute,
} from "@runsheet/pubsub/providers/gcp";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { env } from "../config";

const routeLogger: PubSubRouteLogger = {
  info: (obj) => {
    logger.info(obj);
  },
  warn: (obj) => {
    logger.warn(obj);
  },
};

/** Mounts the GCP Pub/Sub push route + handlers on the given Fastify instance. */
export const registerPubSubRoutes = (
  app: FastifyInstance,
  handlers: PubSubHandlers,
): void => {
  const { path, token } = env.pubsubPush;
  if (!token) {
    logger.warn({
      msg: "pubsub push route registered without PUBSUB_GCP_PUSH_TOKEN — requests are unauthenticated",
    });
  }
  registerGcpPubSubPushRoute({
    app,
    path,
    handlers,
    logger: routeLogger,
    ...(token ? { verifyRequest: createTokenVerifier(token) } : {}),
  });
};

/** Builds a constant-time shared-secret verifier for the push endpoint. */
const createTokenVerifier =
  (expected: string) =>
  (request: FastifyRequest): boolean => {
    const provided = readPushToken(request);
    return provided !== null && timingSafeEqualStrings(provided, expected);
  };

const readPushToken = (request: FastifyRequest): string | null => {
  const header = request.headers.authorization;
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice("Bearer ".length);
  }
  const query = request.query;
  if (typeof query === "object" && query !== null && "token" in query) {
    const token = (query as { token?: unknown }).token;
    if (typeof token === "string") return token;
  }
  return null;
};

const timingSafeEqualStrings = (a: string, b: string): boolean => {
  const aBuf = Buffer.from(a, "utf8");
  const bBuf = Buffer.from(b, "utf8");
  return aBuf.length === bBuf.length && timingSafeEqual(aBuf, bBuf);
};
