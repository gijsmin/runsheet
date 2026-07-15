import { mobileRefreshInputSchema } from "@runsheet/validation";
import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { createAuthRefreshRateLimitPreHandler } from "@/core/http/rate-limit";
import {
  errorResponseSchema,
  rateLimitedResponseSchema,
  responseSchemas,
} from "@/core/http/schemas";
import { REFRESH_TOKEN_TTL_SECONDS } from "../constants";
import {
  buildMobileSessionResponse,
  mobileSessionResponseSchema,
} from "../helpers/mobile-session";
import { computeRefreshExpiresAt } from "../helpers/sessions";
import { generateRefreshToken, hashRefreshToken } from "../helpers/tokens";

export type MobileRefreshRouteOptions = {
  appContext: AppContext;
};

/**
 * POST /auth/mobile/refresh — single-use rotation of a native refresh token.
 * The token is the credential; the session id must match the row the token
 * belongs to. A mismatch aborts the transaction so the token is not consumed
 * by a request that could not name its own session.
 */
export const mobileRefreshRoute: FastifyPluginAsync<
  MobileRefreshRouteOptions
> = async (app, { appContext }) => {
  app.post(
    "/auth/mobile/refresh",
    {
      schema: {
        response: responseSchemas({
          200: mobileSessionResponseSchema,
          401: errorResponseSchema,
          429: rateLimitedResponseSchema,
        }),
      },
      preHandler: createAuthRefreshRateLimitPreHandler(app),
    },
    async (request, reply) => {
      const parsed = parseInput(mobileRefreshInputSchema, request.body);
      const hash = hashRefreshToken(parsed.refreshToken, env.TOKEN_SECRET);

      const newRaw = generateRefreshToken();
      const newHash = hashRefreshToken(newRaw, env.TOKEN_SECRET);
      const newExpiresAt = computeRefreshExpiresAt(REFRESH_TOKEN_TTL_SECONDS);

      const rotated = await appContext.db.transaction(async ({ repos }) => {
        const row = await repos.authSessions.rotateRefreshByHash({
          currentHash: hash,
          newHash,
          newExpiresAt,
        });
        // Roll back a successful rotation when the caller named the wrong
        // session: the update must not consume a token the caller cannot bind.
        if (row && row.id !== parsed.sessionId) {
          throw new ApiError("UNAUTHENTICATED", "Refresh token invalid");
        }
        return row;
      });
      if (!rotated) {
        // Same semantics as the cookie refresh route: either a stale token
        // that was already rotated, or a replay with a stolen token. Log as a
        // security event without leaking the token or hash.
        request.log.warn({
          event: "auth.refresh_token_rotation_miss",
          msg: "auth.refresh_token_rotation_miss",
          transport: "mobile",
        });
        throw new ApiError("UNAUTHENTICATED", "Refresh token invalid");
      }

      const payload = await buildMobileSessionResponse({
        userId: rotated.userId,
        sessionId: rotated.id,
        refreshToken: newRaw,
        refreshExpiresAt: newExpiresAt,
      });
      reply.header("Cache-Control", "no-store");
      reply.header("Pragma", "no-cache");
      return reply.send(payload);
    },
  );
};
