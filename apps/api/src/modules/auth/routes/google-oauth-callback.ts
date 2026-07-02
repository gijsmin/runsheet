import type { FastifyPluginAsync, FastifyReply, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { isApiError } from "@/core/errors/api-error";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AUTH_PROVIDER_GOOGLE,
  AUTH_RATE_LIMIT_PER_MINUTE,
} from "../constants";
import {
  setAccessCookie,
  setCsrfCookie,
  setRefreshCookie,
} from "../helpers/cookies";
import { generateCsrfToken, signAccessToken } from "../helpers/tokens";
import { importGoogleAvatarBestEffort } from "../oauth/avatar-import";
import {
  clearOAuthCookie,
  OAUTH_COOKIE_NAME,
  readOAuthCookie,
} from "../oauth/cookie";
import { runGoogleOAuthFlow } from "../oauth/flows";
import { exchangeGoogleAuthorizationCode } from "../oauth/google-client";
import { verifyGoogleIdToken } from "../oauth/google-token";
import {
  buildDashboardRedirect,
  buildOAuthFailureRedirect,
} from "../oauth/redirects";
import { loadAuthenticatedRequest } from "../oauth/request-auth";
import {
  hashOAuthNonce,
  hashOAuthState,
  hashProviderAccountIdForLog,
  timingSafeStringEqual,
} from "../oauth/state";
import type { OAuthFailureReason, OAuthIntent } from "../oauth/types";

export type GoogleOAuthCallbackRouteOptions = {
  appContext: AppContext;
};

type GoogleOAuthCallbackQuery = {
  code?: unknown;
  error?: unknown;
  state?: unknown;
};

export const googleOAuthCallbackRoute: FastifyPluginAsync<
  GoogleOAuthCallbackRouteOptions
> = async (app, { appContext }) => {
  const rateLimit = app.createRateLimit({
    max: AUTH_RATE_LIMIT_PER_MINUTE,
    timeWindow: 60_000,
  });

  app.get<{ Querystring: GoogleOAuthCallbackQuery }>(
    "/auth/oauth/google/callback",
    async (request, reply) => {
      const rateLimitResult = await rateLimit(request);
      if (!rateLimitResult.isAllowed && rateLimitResult.isExceeded) {
        request.log.warn({
          bucket: "google-oauth-callback",
          msg: "rate_limit.exceeded",
        });
        return failOAuth(request, reply, { reason: "rate_limited" });
      }

      const query = request.query;
      if (typeof query.error === "string") {
        return failOAuth(request, reply, { reason: "provider_error" });
      }
      if (typeof query.code !== "string" || typeof query.state !== "string") {
        return failOAuth(request, reply, { reason: "invalid_request" });
      }
      const returnedState = query.state;

      const hasCookie =
        typeof request.cookies?.[OAUTH_COOKIE_NAME] === "string";
      if (!hasCookie) {
        return failOAuth(request, reply, { reason: "missing_cookie" });
      }
      const cookie = await readOAuthCookie(request);
      if (!cookie) {
        return failOAuth(request, reply, { reason: "malformed_cookie" });
      }
      if (!timingSafeStringEqual(returnedState, cookie.state)) {
        return failOAuth(request, reply, { reason: "state_mismatch" });
      }

      const consumedState = await appContext.db.transaction(async ({ repos }) =>
        repos.oauthStates.consumeByStateHash({
          provider: AUTH_PROVIDER_GOOGLE,
          stateHash: hashOAuthState(returnedState),
          consumedAt: new Date(),
        }),
      );
      if (!consumedState) {
        return failOAuth(request, reply, { reason: "state_not_found" });
      }

      const intent = consumedState.intent as OAuthIntent;
      if (
        !timingSafeStringEqual(
          consumedState.nonceHash,
          hashOAuthNonce(cookie.nonce),
        )
      ) {
        return failOAuth(request, reply, {
          reason: "id_token_invalid",
          intent,
        });
      }

      let idToken: string;
      try {
        idToken = await exchangeGoogleAuthorizationCode({
          code: query.code,
          pkceVerifier: cookie.pkceVerifier,
        });
      } catch {
        return failOAuth(request, reply, {
          reason: "token_exchange_failed",
          intent,
        });
      }

      let claims: Awaited<ReturnType<typeof verifyGoogleIdToken>>;
      try {
        claims = await verifyGoogleIdToken(idToken, {
          expectedNonce: cookie.nonce,
        });
      } catch {
        return failOAuth(request, reply, {
          reason: "id_token_invalid",
          intent,
        });
      }

      try {
        const currentAuth = await loadAuthenticatedRequest(appContext, request);
        const result = await runGoogleOAuthFlow({
          appContext,
          request,
          logger: request.log,
          stateRow: consumedState,
          claims,
          currentAuth,
        });

        if (result.session) {
          const { token: accessToken, expiresAt: accessExpiresAt } =
            await signAccessToken({
              userId: result.userId,
              sessionId: result.session.sessionId,
              secret: env.TOKEN_SECRET,
              ttlSeconds: ACCESS_TOKEN_TTL_SECONDS,
            });
          setAccessCookie(reply, accessToken, accessExpiresAt);
          setCsrfCookie(reply, generateCsrfToken());
          setRefreshCookie(reply, result.session.raw, result.session.expiresAt);
        }

        clearOAuthCookie(reply);
        if (result.avatar) {
          void importGoogleAvatarBestEffort(appContext, {
            userId: result.avatar.userId,
            providerAccountId: result.avatar.providerAccountId,
            pictureUrl: result.avatar.pictureUrl,
            logger: request.log,
          });
        }
        return reply.redirect(buildDashboardRedirect(result.redirectPath));
      } catch (err) {
        return failOAuth(request, reply, {
          reason: "flow_rejected",
          intent,
          redirectPath: consumedState.redirectPath,
          providerAccountId: claims.sub,
          reasonCode: isApiError(err) ? err.code : "INTERNAL_SERVER_ERROR",
        });
      }
    },
  );
};

const failOAuth = (
  request: FastifyRequest,
  reply: FastifyReply,
  args: {
    reason: OAuthFailureReason;
    redirectReason?: "unavailable" | "failed";
    intent?: OAuthIntent | undefined;
    userId?: string | undefined;
    providerAccountId?: string | undefined;
    reasonCode?: string | undefined;
    redirectPath?: string | null | undefined;
  },
) => {
  clearOAuthCookie(reply);
  request.log.warn({
    event: "auth.oauth_callback_rejected",
    user_id: args.userId,
    provider: AUTH_PROVIDER_GOOGLE,
    intent: args.intent,
    reason_code: args.reasonCode ?? args.reason,
    request_id: String(request.id),
    provider_account_id_hash: args.providerAccountId
      ? hashProviderAccountIdForLog(args.providerAccountId)
      : undefined,
    msg: "auth.oauth_callback_rejected",
  });
  return reply.redirect(
    buildOAuthFailureRedirect(
      args.redirectReason ?? "failed",
      args.redirectPath,
    ),
  );
};
