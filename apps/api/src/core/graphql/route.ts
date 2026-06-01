import { type Logger, withLoggerContext } from "@runsheet/observability";
import type { FastifyInstance } from "fastify";
import type { AppContext } from "@/app/app-context";
import { createAuthGraphqlRateLimitPreHandler } from "@/core/http/rate-limit";
import { buildYoga } from "./server";

export type RegisterGraphqlRouteOptions = {
  appContext: AppContext;
};

export const registerGraphqlRoute = (
  app: FastifyInstance,
  { appContext }: RegisterGraphqlRouteOptions,
): void => {
  const yoga = buildYoga({ appContext });
  const authRateLimit = createAuthGraphqlRateLimitPreHandler(app);

  app.route({
    url: yoga.graphqlEndpoint,
    method: ["POST", "OPTIONS"],
    preHandler: authRateLimit,
    handler: (req, reply) => {
      reply.header("Cache-Control", "no-store, private");
      reply.header("Vary", "Cookie, Origin");
      return withLoggerContext(req.log as Logger, () =>
        yoga.handleNodeRequestAndResponse(req, reply, { req, reply }),
      );
    },
  });
};
