import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { responseSchemas, successResponseSchema } from "@/core/http/schemas";
import { readBearerToken } from "../helpers/authenticate-request";
import { verifyAccessTokenIgnoringExpiry } from "../helpers/tokens";

export type MobileLogoutRouteOptions = {
  appContext: AppContext;
};

/**
 * POST /auth/mobile/logout — idempotently revokes the session named by the
 * bearer access token. Expiry is ignored on purpose: an expired access token
 * still names the session to revoke, matching the cookie logout route.
 */
export const mobileLogoutRoute: FastifyPluginAsync<
  MobileLogoutRouteOptions
> = async (app, { appContext }) => {
  app.post(
    "/auth/mobile/logout",
    {
      schema: {
        response: responseSchemas({
          200: successResponseSchema,
        }),
      },
    },
    async (request, reply) => {
      const bearer = readBearerToken(request);
      if (bearer) {
        const payload = await verifyAccessTokenIgnoringExpiry(
          bearer,
          env.TOKEN_SECRET,
        );
        if (payload) {
          await appContext.repos.authSessions.revoke(payload.sessionId);
        }
      }
      return reply.send({ success: true });
    },
  );
};
