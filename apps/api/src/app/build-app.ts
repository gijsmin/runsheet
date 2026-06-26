import type { IncomingMessage, ServerResponse } from "node:http";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { logger } from "@runsheet/observability";
import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  type RawServerDefault,
} from "fastify";
import { registerGraphqlRoute } from "@/core/graphql/route";
import { registerHttpRoutes } from "@/core/http/routes";
import { BRIEFING_RESOLVE_PATH } from "@/modules/briefing/constants";
import type { AppContext } from "./app-context";
import { env } from "./config";
import {
  createRequestId,
  REQUEST_ID_HEADER,
  readRequestId,
} from "./request-id";
import {
  buildCsrfPreHandler,
  CSRF_MODE,
  UNSAFE_METHODS,
} from "./security/csrf";

const BODY_LIMIT_BYTES = 1_048_576;

/** Builds the Fastify application and registers transport, HTTP, and GraphQL plugins. */
export const buildApp = async (
  appContext: AppContext,
): Promise<FastifyInstance> => {
  const app = Fastify<
    RawServerDefault,
    IncomingMessage,
    ServerResponse,
    FastifyBaseLogger
  >({
    loggerInstance: logger,
    disableRequestLogging: true,
    genReqId: (req) =>
      readRequestId(req.headers[REQUEST_ID_HEADER]) ?? createRequestId(),
    bodyLimit: BODY_LIMIT_BYTES,
  });

  await app.register(helmet, { contentSecurityPolicy: false });

  // CORS
  await app.register(cors, {
    delegator: (req, cb) => {
      if (req.url.startsWith(BRIEFING_RESOLVE_PATH)) {
        cb(null, {
          origin: env.externalOrigins,
          credentials: false,
          methods: ["POST", "OPTIONS"],
          allowedHeaders: ["content-type"],
        });
        return;
      }
      cb(null, { origin: env.dashboardOrigins, credentials: true });
    },
  });

  // Cookies
  await app.register(cookie, {
    secret: env.TOKEN_SECRET,
    hook: "onRequest",
  });

  // Rate limiting
  await app.register(rateLimit, { global: false });

  app.addHook("onRequest", async (request, reply) => {
    if (!UNSAFE_METHODS.has(request.method)) return;
    const origin = request.headers.origin;
    if (origin === undefined || env.dashboardOrigins.includes(origin)) return;
    if (
      request.url.startsWith("/email/unsubscribe") &&
      origin === env.email.publicApiOrigin
    ) {
      return;
    }
    // The Stripe webhook is authenticated by request signature, not by origin
    // or CSRF token (it is in the CSRF exemption list for the same reason), so
    // it must accept server-to-server requests regardless of Origin header.
    if (request.url.startsWith("/webhooks/stripe")) {
      return;
    }
    // The public briefing resolve endpoint is non-credentialed (cookieless; the
    // bearer access key travels in the body) so it has no CSRF surface and is
    // reachable from the apps/external origin. It is exempt from the dashboard
    // origin check; dashboard CORS is never broadened (spec 0037, task 03).
    if (request.url.startsWith("/external/briefing/resolve")) {
      return;
    }

    return reply.code(403).send({
      error: {
        code: "FORBIDDEN",
        message: "Origin not allowed",
      },
    });
  });
  app.addHook("preHandler", buildCsrfPreHandler(CSRF_MODE));

  await app.register(registerHttpRoutes, { appContext });
  registerGraphqlRoute(app, { appContext });

  return app;
};
