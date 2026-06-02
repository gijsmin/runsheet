import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { assertNever } from "@/core/assert-never";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { ApiError } from "@/core/errors/api-error";
import {
  acceptWorkspaceInvitationForUser,
  assertWorkspaceInvitationCanBeAccepted,
} from "@/modules/invitations/helpers/accept-workspace-invitation";
import { AUTH_PROVIDER_GOOGLE } from "../constants";
import { normalizeEmail } from "../helpers/email";
import { enqueueGoogleIdentityLinkedEmail } from "../helpers/security-email";
import { issueSession } from "../helpers/sessions";
import type { AuthSessionContext, AuthUser } from "../types";
import { publishOAuthLinkedIdentityEmail } from "./oauth-email-effects";
import type { GoogleOAuthFlowResult } from "./oauth-flow-result";
import { logOAuthSuccess } from "./oauth-logging";
import { dashboardOrigin, defaultSuccessPathForIntent } from "./redirects";
import { type GoogleIdentityClaims, isOAuthIntent } from "./types";

export type { GoogleOAuthFlowResult } from "./oauth-flow-result";

type CurrentAuth = {
  user: AuthUser;
  session: AuthSessionContext;
} | null;

export const runGoogleOAuthFlow = async (args: {
  appContext: AppContext;
  request: FastifyRequest;
  logger: FastifyBaseLogger;
  stateRow: OAuthState;
  claims: GoogleIdentityClaims;
  currentAuth: CurrentAuth;
}): Promise<GoogleOAuthFlowResult> => {
  if (!isOAuthIntent(args.stateRow.intent)) {
    throw new ApiError("INTERNAL_SERVER_ERROR", "OAuth intent is invalid");
  }
  switch (args.stateRow.intent) {
    case "sign_in":
      return handleSignIn(args);
    case "link":
      return handleLink(args);
    case "invitation_accept":
      return handleInvitationAccept(args);
    default:
      return assertNever(args.stateRow.intent, "Google OAuth intent");
  }
};

// ===== Sign-In Flow =====

const handleSignIn = async (args: {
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
    const session = await appContext.db.transaction(async ({ repos }) =>
      issueSession(repos, existingIdentity.user.id, request),
    );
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

  assertEmailVerified(claims);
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

// ===== Link Flow =====

const handleLink = async (args: {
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
  assertEmailVerified(claims);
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

// ===== Invitation-Accept Flow =====

const handleInvitationAccept = async (args: {
  appContext: AppContext;
  request: FastifyRequest;
  logger: FastifyBaseLogger;
  stateRow: OAuthState;
  claims: GoogleIdentityClaims;
}): Promise<GoogleOAuthFlowResult> => {
  const { appContext, request, logger, stateRow, claims } = args;
  assertEmailVerified(claims);
  if (!stateRow.invitationTokenHash) {
    throw new ApiError("INVITATION_NOT_FOUND", "Invitation not found");
  }
  const invitation =
    await appContext.repos.workspaceInvitations.findByTokenHash(
      stateRow.invitationTokenHash,
    );
  if (!invitation) {
    throw new ApiError("INVITATION_NOT_FOUND", "Invitation not found");
  }
  const now = new Date();
  assertWorkspaceInvitationCanBeAccepted(invitation, now);
  if (claims.email !== invitation.email) {
    throw new ApiError(
      "INVITATION_EMAIL_MISMATCH",
      "Invitation email does not match Google account",
    );
  }

  const existingIdentity =
    await appContext.repos.authIdentities.findProviderAccountWithUser({
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: claims.sub,
    });
  if (existingIdentity) {
    if (normalizeEmail(existingIdentity.user.email) !== invitation.email) {
      throw new ApiError(
        "INVITATION_EMAIL_MISMATCH",
        "Invitation email does not match Google account",
      );
    }
    const result = await appContext.db.transaction(async ({ repos }) => {
      const accepted = await acceptWorkspaceInvitationForUser(repos, {
        invitation,
        userId: existingIdentity.user.id,
        actorUserId: existingIdentity.user.id,
        now,
      });
      if (accepted.status === "workspace_deactivated") {
        throw new ApiError("WORKSPACE_DEACTIVATED", "Workspace is deactivated");
      }
      const session = await issueSession(
        repos,
        existingIdentity.user.id,
        request,
      );
      return { session };
    });
    logOAuthSuccess(logger, {
      event: "auth.oauth_sign_in_succeeded",
      userId: existingIdentity.user.id,
      intent: "invitation_accept",
      request,
      providerAccountId: claims.sub,
    });
    return {
      userId: existingIdentity.user.id,
      providerAccountId: claims.sub,
      redirectPath:
        stateRow.redirectPath ??
        defaultSuccessPathForIntent("invitation_accept"),
      session: result.session,
      avatar: null,
    };
  }

  const existingUser = await appContext.repos.users.findByEmail(
    invitation.email,
  );
  if (existingUser) {
    throw new ApiError(
      "GOOGLE_IDENTITY_ALREADY_LINKED",
      "Sign in first, then accept the invitation",
    );
  }

  const result = await appContext.db.transaction(async ({ repos }) => {
    const user = await repos.users.create({
      email: invitation.email,
      emailVerifiedAt: now,
    });
    await repos.authIdentities.create({
      userId: user.id,
      provider: AUTH_PROVIDER_GOOGLE,
      providerAccountId: claims.sub,
      email: invitation.email,
      passwordHash: null,
    });
    const accepted = await acceptWorkspaceInvitationForUser(repos, {
      invitation,
      userId: user.id,
      actorUserId: user.id,
      now,
    });
    if (accepted.status === "workspace_deactivated") {
      throw new ApiError("WORKSPACE_DEACTIVATED", "Workspace is deactivated");
    }
    const linkedEmail = await enqueueGoogleIdentityLinkedEmail(
      repos,
      env.email,
      {
        to: user.email,
        dashboardOrigin: dashboardOrigin(),
        linkedAt: now,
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
    intent: "invitation_accept",
    request,
    providerAccountId: claims.sub,
  });
  logOAuthSuccess(logger, {
    event: "auth.identity_linked",
    userId: result.userId,
    intent: "invitation_accept",
    request,
    providerAccountId: claims.sub,
  });

  return {
    userId: result.userId,
    providerAccountId: claims.sub,
    redirectPath:
      stateRow.redirectPath ?? defaultSuccessPathForIntent("invitation_accept"),
    session: result.session,
    avatar: {
      userId: result.userId,
      providerAccountId: claims.sub,
      pictureUrl: claims.picture,
    },
  };
};

// ===== Shared Helpers =====

const assertEmailVerified = (claims: GoogleIdentityClaims): void => {
  if (!claims.emailVerified) {
    throw new ApiError(
      "GOOGLE_EMAIL_UNVERIFIED",
      "Google email must be verified",
    );
  }
};
