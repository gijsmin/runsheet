import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { AUTH_PROVIDER_GOOGLE } from "../constants";
import { enqueueGoogleIdentityLinkedEmail } from "../helpers/security-email";
import { issueSession } from "../helpers/sessions";
import { assertGoogleEmailVerified } from "./oauth-claims";
import { publishOAuthLinkedIdentityEmail } from "./oauth-email-effects";
import type { GoogleOAuthFlowResult } from "./oauth-flow-result";
import { logOAuthSuccess } from "./oauth-logging";
import { dashboardOrigin, defaultSuccessPathForIntent } from "./redirects";
import type { GoogleIdentityClaims } from "./types";

export const runGoogleOAuthSignInFlow = async (args: {
  appContext: AppContext;
  request: FastifyRequest;
  logger: FastifyBaseLogger;
  stateRow: OAuthState;
  claims: GoogleIdentityClaims;
}): Promise<GoogleOAuthFlowResult> => {
  const { appContext, request, logger, stateRow, claims } = args;
  const existingIdentity =
    await appContext.repos.authIdentities.findProviderAccountWithUser({
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: claims.sub,
    });
  if (existingIdentity) {
    const session = await appContext.db.transaction(async ({ repos }) => {
      // A verified Google email satisfies the sign-in verification policy, so
      // initialize email_verified_at for legacy identities that never set it.
      if (
        claims.emailVerified &&
        existingIdentity.user.emailVerifiedAt === null
      ) {
        await repos.users.markEmailVerifiedIfNull({
          userId: existingIdentity.user.id,
          verifiedAt: new Date(),
        });
      }
      return issueSession(repos, existingIdentity.user.id, request);
    });
    logOAuthSuccess(logger, {
      event: "auth.oauth_sign_in_succeeded",
      userId: existingIdentity.user.id,
      intent: "sign_in",
      request,
      providerAccountId: claims.sub,
    });
    return {
      userId: existingIdentity.user.id,
      providerAccountId: claims.sub,
      redirectPath:
        stateRow.redirectPath ?? defaultSuccessPathForIntent("sign_in"),
      session,
      avatar: null,
    };
  }

  assertGoogleEmailVerified(claims);
  const existingUser = await appContext.repos.users.findByEmail(claims.email);
  if (existingUser) {
    throw new ApiError(
      "GOOGLE_IDENTITY_ALREADY_LINKED",
      "Sign in first, then connect Google from account settings",
    );
  }

  const linkedAt = new Date();
  const result = await appContext.db.transaction(async ({ repos }) => {
    const user = await repos.users.create({
      email: claims.email,
      emailVerifiedAt: linkedAt,
    });
    await repos.authIdentities.create({
      userId: user.id,
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: claims.sub,
      email: claims.email,
      passwordHash: null,
    });
    const linkedEmail = await enqueueGoogleIdentityLinkedEmail(
      repos,
      env.email,
      {
        to: user.email,
        dashboardOrigin: dashboardOrigin(),
        linkedAt,
        context: { ip: request.ip },
        userId: user.id,
      },
    );
    const session = await issueSession(repos, user.id, request);
    return {
      userId: user.id,
      session,
      linkedEmailId:
        linkedEmail.status === "queued" ? linkedEmail.id : undefined,
    };
  });

  await publishOAuthLinkedIdentityEmail({
    pubsub: appContext.pubsub,
    linkedEmailId: result.linkedEmailId,
    request,
    actorId: result.userId,
  });

  logOAuthSuccess(logger, {
    event: "auth.oauth_sign_up_succeeded",
    userId: result.userId,
    intent: "sign_in",
    request,
    providerAccountId: claims.sub,
  });
  logOAuthSuccess(logger, {
    event: "auth.identity_linked",
    userId: result.userId,
    intent: "sign_in",
    request,
    providerAccountId: claims.sub,
  });

  return {
    userId: result.userId,
    providerAccountId: claims.sub,
    redirectPath:
      stateRow.redirectPath ?? defaultSuccessPathForIntent("sign_in"),
    session: result.session,
    avatar: {
      userId: result.userId,
      providerAccountId: claims.sub,
      pictureUrl: claims.picture,
    },
  };
};
