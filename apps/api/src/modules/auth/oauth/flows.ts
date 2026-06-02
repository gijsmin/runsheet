import type { OAuthState } from "@runsheet/database";
import type { FastifyBaseLogger, FastifyRequest } from "fastify";
import type { AppContext } from "@/app/app-context";
import { env } from "@/app/config";
import { assertNever } from "@/core/assert-never";
import { ApiError } from "@/core/errors/api-error";
import {
  acceptWorkspaceInvitationForUser,
  assertWorkspaceInvitationCanBeAccepted,
} from "@/modules/invitations/helpers/accept-workspace-invitation";
import { AUTH_PROVIDER_GOOGLE } from "../constants";
import { normalizeEmail } from "../helpers/email";
import { enqueueGoogleIdentityLinkedEmail } from "../helpers/security-email";
import { issueSession } from "../helpers/sessions";
import { type CurrentAuth, runGoogleOAuthLinkFlow } from "./link-flow";
import { assertGoogleEmailVerified } from "./oauth-claims";
import { publishOAuthLinkedIdentityEmail } from "./oauth-email-effects";
import type { GoogleOAuthFlowResult } from "./oauth-flow-result";
import { logOAuthSuccess } from "./oauth-logging";
import { dashboardOrigin, defaultSuccessPathForIntent } from "./redirects";
import { runGoogleOAuthSignInFlow } from "./sign-in-flow";
import { type GoogleIdentityClaims, isOAuthIntent } from "./types";

export type { GoogleOAuthFlowResult } from "./oauth-flow-result";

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
      return runGoogleOAuthSignInFlow(args);
    case "link":
      return runGoogleOAuthLinkFlow(args);
    case "invitation_accept":
      return handleInvitationAccept(args);
    default:
      return assertNever(args.stateRow.intent, "Google OAuth intent");
  }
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
  assertGoogleEmailVerified(claims);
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
