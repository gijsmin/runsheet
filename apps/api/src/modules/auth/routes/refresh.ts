import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { createAuthRefreshRateLimitPreHandler } from "@/core/http/rate-limit";
import {
  errorResponseSchema,
  rateLimitedResponseSchema,
  responseSchemas,
  successResponseSchema,
} from "@/core/http/schemas";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from "../constants";
import {
  clearAccessCookie,
  clearCsrfCookie,
  clearRefreshCookie,
  readRefreshCookie,
  setAccessCookie,
  setCsrfCookie,
  setRefreshCookie,
} from "../helpers/cookies";
import { computeRefreshExpiresAt } from "../helpers/sessions";
import {
  generateCsrfToken,
  generateRefreshToken,
  hashRefreshToken,
  signAccessToken,
} from "../helpers/tokens";

export type RefreshRouteOptions = {
  appContext: AppContext;
};

/** POST /auth/refresh — rotates the refresh token and reissues both auth cookies. Clears cookies on failure so the browser drops stale credentials in the same response. */
export const refreshRoute: FastifyPluginAsync<RefreshRouteOptions> = async (
  app,
  { appContext },
) => {
  app.post(
    "/auth/refresh",
    {
      schema: {
        response: responseSchemas({
          200: successResponseSchema,
          401: errorResponseSchema,
          429: rateLimitedResponseSchema,
        }),
      },
      preHandler: createAuthRefreshRateLimitPreHandler(app),
    },
    async (request, reply) => {
      const raw = readRefreshCookie(request);
      if (!raw) {
        clearAccessCookie(reply);
        clearCsrfCookie(reply);
        clearRefreshCookie(reply);
        throw new ApiError("UNAUTHENTICATED", "Refresh token missing");
      }
      const hash = hashRefreshToken(raw, env.TOKEN_SECRET);

      const newRaw = generateRefreshToken();
      const newHash = hashRefreshToken(newRaw, env.TOKEN_SECRET);
      const newExpiresAt = computeRefreshExpiresAt(REFRESH_TOKEN_TTL_SECONDS);

      const rotated = await appContext.db.transaction(async ({ repos }) =>
        repos.authSessions.rotateRefreshByHash({
          currentHash: hash,
          newHash,
          newExpiresAt,
        }),
      );
      if (!rotated) {
        // The cookie carried a structurally valid signed refresh token (the
        // Fastify cookie hook verified the signature before this handler
        // ran), but no live session row matches its hash. The most common
        // cause is benign: a stale tab whose token was already rotated by a
        // newer tab. It can also be a replay attempt with a stolen token
        // after legitimate rotation. Log it as a security event so an
        // operator can correlate spikes, without leaking the token or hash.
        request.log.warn({
          event: "auth.refresh_token_rotation_miss",
          msg: "auth.refresh_token_rotation_miss",
        });
        clearAccessCookie(reply);
        clearCsrfCookie(reply);
        clearRefreshCookie(reply);
        throw new ApiError("UNAUTHENTICATED", "Refresh token invalid");
      }

      const { token: accessToken, expiresAt: accessExpiresAt } =
        await signAccessToken({
          userId: rotated.userId,
          sessionId: rotated.id,
          secret: env.TOKEN_SECRET,
          ttlSeconds: ACCESS_TOKEN_TTL_SECONDS,
        });
      setAccessCookie(reply, accessToken, accessExpiresAt);
      setCsrfCookie(reply, generateCsrfToken());
      setRefreshCookie(reply, newRaw, newExpiresAt);

      return reply.send({ success: true });
    },
  );
};
