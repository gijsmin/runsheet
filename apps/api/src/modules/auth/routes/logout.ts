import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { responseSchemas, successResponseSchema } from "@/core/http/schemas";
import { revokeCurrentSessionAndClearCookies } from "../helpers/logout";

export type LogoutRouteOptions = {
  appContext: AppContext;
};

/** POST /auth/logout — idempotently revokes the current session and clears auth cookies. */
export const logoutRoute: FastifyPluginAsync<LogoutRouteOptions> = async (
  app,
  { appContext },
) => {
  app.post(
    "/auth/logout",
    {
      schema: {
        response: responseSchemas({
          200: successResponseSchema,
        }),
      },
    },
    async (request, reply) => {
      await revokeCurrentSessionAndClearCookies({
        repos: appContext.repos,
        request,
        reply,
      });
      return reply.send({ success: true });
    },
  );
};
