import type { IncomingMessage, ServerResponse } from "node:http";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { isHealthcheckPath, logger } from "@runsheet/observability";
import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  type RawServerDefault,
} from "fastify";
import { registerGraphqlRoute } from "@/core/graphql/route";
import {
  getGraphqlOperation,
  nameRequestSpan,
} from "@/core/http/request-span-name";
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

  // One structured line per request (Fastify's built-in request logging is disabled
  // above so we own the shape and keep it filterable). Health probes are skipped.
  // trace_id/span_id are injected by the OpenTelemetry pino instrumentation, so logs
  // link straight to the request's trace in Grafana/Tempo. Log the route pattern, never the
  // raw URL (query strings can carry secrets and aren't covered by pino's redact here).
  app.addHook("onResponse", (request, reply, done) => {
    if (!isHealthcheckPath(request.url)) {
      const route =
        request.routeOptions?.url ?? request.url.split("?")[0] ?? request.url;
      nameRequestSpan(request, request.method, route);
      // One readable line per request. For GraphQL, surface the operation
      // name/type (safe, low-cardinality) and read the msg as "GraphQL query
      // GetCurrentUser → 200". Never the variables, query text, or raw URL.
      const operation = getGraphqlOperation(request);
      request.log.info({
        event: "http.request",
        method: request.method,
        route,
        statusCode: reply.statusCode,
        durationMs: Math.round(reply.elapsedTime * 100) / 100,
        reqId: request.id,
        ...(operation
          ? {
              operationName: operation.operationName,
              operationType: operation.operationType,
            }
          : {}),
        msg: operation
          ? `GraphQL ${operation.operationType} ${operation.operationName} → ${reply.statusCode} (${Math.round(reply.elapsedTime)}ms)`
          : `${request.method} ${route} → ${reply.statusCode} (${Math.round(reply.elapsedTime)}ms)`,
      });
    }
    done();
  });

  await app.register(helmet, { contentSecurityPolicy: false });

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

  await app.register(cookie, {
    secret: env.TOKEN_SECRET,
    hook: "onRequest",
  });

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
    // origin check; dashboard CORS is never broadened.
    if (request.url.startsWith(BRIEFING_RESOLVE_PATH)) {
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
