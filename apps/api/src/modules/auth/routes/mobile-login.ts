import {
  equalizePasswordTiming,
  normalizeEmail,
  verifyPassword,
} from "@runsheet/auth/hashing";
import { mobileLoginInputSchema } from "@runsheet/validation";
import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { createAuthMobileLoginRateLimitPreHandler } from "@/core/http/rate-limit";
import {
  errorResponseSchema,
  rateLimitedResponseSchema,
  responseSchemas,
} from "@/core/http/schemas";
import {
  buildMobileSessionResponse,
  mobileSessionResponseSchema,
} from "../helpers/mobile-session";
import { issueSession } from "../helpers/sessions";

export type MobileLoginRouteOptions = {
  appContext: AppContext;
};

/**
 * POST /auth/mobile/login — native-client login. Same credential checks as the
 * GraphQL `login` mutation, but the session is returned as a bearer token
 * payload in the body instead of cookies. CSRF-exempt: there are no ambient
 * browser credentials on this surface.
 */
export const mobileLoginRoute: FastifyPluginAsync<
  MobileLoginRouteOptions
> = async (app, { appContext }) => {
  app.post(
    "/auth/mobile/login",
    {
      schema: {
        response: responseSchemas({
          200: mobileSessionResponseSchema,
          401: errorResponseSchema,
          403: errorResponseSchema,
          429: rateLimitedResponseSchema,
        }),
      },
      preHandler: createAuthMobileLoginRateLimitPreHandler(app),
    },
    async (request, reply) => {
      const parsed = parseInput(mobileLoginInputSchema, request.body);
      const email = normalizeEmail(parsed.email);

      const result =
        await appContext.repos.authIdentities.findPasswordIdentityByEmail(
          email,
        );
      if (!result?.identity.passwordHash) {
        await equalizePasswordTiming();
        throw new ApiError("INVALID_CREDENTIALS", "Invalid email or password");
      }
      const ok = await verifyPassword(
        result.identity.passwordHash,
        parsed.password,
      );
      if (!ok) {
        throw new ApiError("INVALID_CREDENTIALS", "Invalid email or password");
      }

      // Same ordering as the GraphQL login mutation: the verification check
      // runs only after a correct password so it never reveals account
      // existence to anonymous callers.
      if (result.user.emailVerifiedAt === null) {
        throw new ApiError(
          "EMAIL_NOT_VERIFIED",
          "Verify your email address to sign in",
        );
      }

      const {
        raw: refreshToken,
        expiresAt: refreshExpiresAt,
        sessionId,
      } = await appContext.db.transaction(async ({ repos }) =>
        issueSession(
          repos,
          result.user.id,
          request,
          parsed.deviceName ? { deviceLabel: parsed.deviceName } : undefined,
        ),
      );

      const payload = await buildMobileSessionResponse({
        userId: result.user.id,
        sessionId,
        refreshToken,
        refreshExpiresAt,
      });
      reply.header("Cache-Control", "no-store");
      reply.header("Pragma", "no-cache");
      return reply.send(payload);
    },
  );
};
