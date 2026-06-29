import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { authRoutes } from "@/modules/auth/module";
import { billingRoutes } from "@/modules/billing/module";
import { briefingRoutes } from "@/modules/briefing/routes";
import { emailRoutes } from "@/modules/email/module";
import { isApiError } from "../errors/api-error";
import { STATUS_BY_CODE } from "../errors/http-status";
import { healthRoutes } from "./health.routes";
import { readinessRoutes } from "./readiness.routes";
import { realtimeRoutes } from "./realtime.routes";
import { rootRoutes } from "./root.routes";

export type RegisterHttpRoutesOptions = {
  appContext: AppContext;
};

export const registerHttpRoutes: FastifyPluginAsync<
  RegisterHttpRoutesOptions
> = async (app, { appContext }) => {
  app.setErrorHandler((err, request, reply) => {
    if (isApiError(err)) {
      const status = STATUS_BY_CODE[err.code];
      if (status >= 500) {
        request.log.error({ err, msg: "rest.unhandled_error" });
      } else {
        // Expected client error (4xx). Log compactly without the stack — a
        // routine 401 on /auth/refresh is not an operator-actionable event.
        request.log.debug({
          code: err.code,
          message: err.message,
          path: err.path,
          status,
          msg: "rest.handled_error",
        });
      }
      const error = { code: err.code, message: err.message, path: err.path };
      return reply.code(status).send({
        error,
      });
    }
    request.log.error({ err, msg: "rest.unhandled_error" });
    return reply.code(500).send({
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "Unexpected error",
      },
    });
  });

  await app.register(rootRoutes);
  await app.register(healthRoutes);
  await app.register(readinessRoutes, { appContext });
  await app.register(realtimeRoutes, { appContext });
  await app.register(authRoutes, { appContext });
  await app.register(emailRoutes, { appContext });
  await app.register(billingRoutes, { appContext });
  await app.register(briefingRoutes, { appContext });
};
