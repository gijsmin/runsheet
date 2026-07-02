import {
  hashInvitationToken,
  isInvitationTokenFormat,
} from "@runsheet/auth/hashing";
import type { FastifyPluginAsync } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { AUTH_PROVIDER_GOOGLE, AUTH_RATE_LIMIT_PER_MINUTE } from "../constants";
import { authenticateRequest } from "../helpers/authenticate-request";
import { setOAuthCookie } from "../oauth/cookie";
import { createGoogleAuthorizationUrl } from "../oauth/google-client";
import {
  buildOAuthFailureRedirect,
  sanitizeRedirectPath,
} from "../oauth/redirects";
import {
  generateOAuthSecrets,
  hashOAuthNonce,
  hashOAuthState,
} from "../oauth/state";
import { isOAuthIntent } from "../oauth/types";

export type GoogleOAuthStartRouteOptions = {
  appContext: AppContext;
};

type GoogleOAuthStartQuery = {
  intent?: unknown;
  invitation_token?: unknown;
  next?: unknown;
};

export const googleOAuthStartRoute: FastifyPluginAsync<
  GoogleOAuthStartRouteOptions
> = async (app, { appContext }) => {
  const rateLimit = app.createRateLimit({
    max: AUTH_RATE_LIMIT_PER_MINUTE,
    timeWindow: 60_000,
  });

  app.get<{ Querystring: GoogleOAuthStartQuery }>(
    "/auth/oauth/google/start",
    async (request, reply) => {
      const rateLimitResult = await rateLimit(request);
      if (!rateLimitResult.isAllowed && rateLimitResult.isExceeded) {
        request.log.warn({
          bucket: "google-oauth-start",
          msg: "rate_limit.exceeded",
        });
        return reply.redirect(buildOAuthFailureRedirect());
      }

      const query = request.query;
      const intent = query.intent;
      if (!isOAuthIntent(intent)) {
        return reply.redirect(buildOAuthFailureRedirect());
      }

      const currentAuth = await authenticateRequest(appContext.repos, request);
      if (intent === "link" && !currentAuth) {
        return reply.redirect(buildOAuthFailureRedirect());
      }

      const invitationToken =
        typeof query.invitation_token === "string"
          ? query.invitation_token.trim()
          : "";
      if (
        intent === "invitation_accept" &&
        !isInvitationTokenFormat(invitationToken)
      ) {
        return reply.redirect(buildOAuthFailureRedirect());
      }

      const redirectPath = sanitizeRedirectPath(
        typeof query.next === "string" ? query.next : null,
      );
      const secrets = generateOAuthSecrets();
      const expiresAt = new Date(
        Date.now() + env.googleOAuth.stateTtlSeconds * 1000,
      );

      await appContext.db.transaction(async ({ repos }) => {
        await repos.oauthStates.create({
          provider: AUTH_PROVIDER_GOOGLE,
          stateHash: hashOAuthState(secrets.state),
          nonceHash: hashOAuthNonce(secrets.nonce),
          intent,
          userId: intent === "link" ? currentAuth?.user.id : null,
          invitationTokenHash:
            intent === "invitation_accept"
              ? hashInvitationToken(invitationToken, env.TOKEN_SECRET)
              : null,
          redirectPath,
          expiresAt,
        });
      });

      await setOAuthCookie(reply, {
        state: secrets.state,
        nonce: secrets.nonce,
        pkceVerifier: secrets.pkceVerifier,
        expiresAt: expiresAt.toISOString(),
      });

      request.log.info({
        event: "auth.oauth_start_created",
        user_id: currentAuth?.user.id,
        provider: AUTH_PROVIDER_GOOGLE,
        intent,
        request_id: String(request.id),
        msg: "auth.oauth_start_created",
      });

      return reply.redirect(
        createGoogleAuthorizationUrl({
          state: secrets.state,
          nonce: secrets.nonce,
          pkceVerifier: secrets.pkceVerifier,
        }).toString(),
      );
    },
  );
};
