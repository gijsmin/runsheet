import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import { AUTH_PROVIDER_GOOGLE } from "../constants";
import { normalizeEmail } from "../helpers/email";
import { enqueueGoogleIdentityLinkedEmail } from "../helpers/security-email";
import type { AuthSessionContext, AuthUser } from "../types";
import { assertGoogleEmailVerified } from "./oauth-claims";
import { publishOAuthLinkedIdentityEmail } from "./oauth-email-effects";
import type { GoogleOAuthFlowResult } from "./oauth-flow-result";
import { logOAuthSuccess } from "./oauth-logging";
import { dashboardOrigin, defaultSuccessPathForIntent } from "./redirects";
import type { GoogleIdentityClaims } from "./types";

export type CurrentAuth = {
  user: AuthUser;
  session: AuthSessionContext;
} | null;

export const runGoogleOAuthLinkFlow = async (args: {
  appContext: AppContext;
  request: FastifyRequest;
  logger: FastifyBaseLogger;
  stateRow: OAuthState;
  claims: GoogleIdentityClaims;
  currentAuth: CurrentAuth;
}): Promise<GoogleOAuthFlowResult> => {
  const { appContext, request, logger, stateRow, claims, currentAuth } = args;
  if (!currentAuth || currentAuth.user.id !== stateRow.userId) {
    throw new ApiError("UNAUTHENTICATED", "Authentication required");
  }
  assertGoogleEmailVerified(claims);
  if (normalizeEmail(currentAuth.user.email) !== claims.email) {
    throw new ApiError(
      "GOOGLE_EMAIL_MISMATCH",
      "Google email must match your Runsheet account email",
    );
  }

  const byProviderAccount =
    await appContext.repos.authIdentities.findProviderAccountWithUser({
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: claims.sub,
    });
  if (byProviderAccount && byProviderAccount.user.id !== currentAuth.user.id) {
    throw new ApiError(
      "GOOGLE_IDENTITY_ALREADY_LINKED",
      "Google account is already connected",
    );
  }

  const currentGoogle =
    await appContext.repos.authIdentities.findByUserAndProvider({
      userId: currentAuth.user.id,
      provider: AUTH_PROVIDER_GOOGLE,
    });
  if (currentGoogle?.providerAccountId === claims.sub) {
    return {
      userId: currentAuth.user.id,
      providerAccountId: claims.sub,
      redirectPath:
        stateRow.redirectPath ?? defaultSuccessPathForIntent("link"),
      session: null,
      avatar: null,
    };
  }
  if (currentGoogle) {
    throw new ApiError(
      "GOOGLE_IDENTITY_ALREADY_LINKED",
      "A different Google account is already connected",
    );
  }

  const linkedAt = new Date();
  let linkedEmailId: string | undefined;
  try {
    await appContext.db.transaction(async ({ repos }) => {
      const user = await repos.users.lockById(currentAuth.user.id);
      if (!user)
        throw new ApiError("UNAUTHENTICATED", "Authentication required");
      await repos.authIdentities.create({
        userId: user.id,
        provider: AUTH_PROVIDER_GOOGLE,
        providerAccountId: claims.sub,
        email: claims.email,
        passwordHash: null,
      });
      await repos.users.markEmailVerifiedIfNull({
        userId: user.id,
        verifiedAt: linkedAt,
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
      if (linkedEmail.status === "queued") linkedEmailId = linkedEmail.id;
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throw new ApiError(
        "GOOGLE_IDENTITY_ALREADY_LINKED",
        "Google account is already connected",
      );
    }
    throw mapPostgresError(err) ?? err;
  }

  await publishOAuthLinkedIdentityEmail({
    pubsub: appContext.pubsub,
    linkedEmailId,
    request,
    actorId: currentAuth.user.id,
  });

  logOAuthSuccess(logger, {
    event: "auth.identity_linked",
    userId: currentAuth.user.id,
    intent: "link",
    request,
    providerAccountId: claims.sub,
  });

  return {
    userId: currentAuth.user.id,
    providerAccountId: claims.sub,
    redirectPath: stateRow.redirectPath ?? defaultSuccessPathForIntent("link"),
    session: null,
    avatar: {
      userId: currentAuth.user.id,
      providerAccountId: claims.sub,
      pictureUrl: claims.picture,
    },
  };
};
