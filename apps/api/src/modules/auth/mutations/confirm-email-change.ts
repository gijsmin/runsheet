import type { MutationResolvers } from "@generated/resolvers";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { toAuthUser } from "@/modules/auth/mapper";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { toUser } from "@/modules/users/mapper";
import {
  clearAccessCookie,
  clearCsrfCookie,
  clearRefreshCookie,
} from "../helpers/cookies";
import { logEmailChangeConfirmed } from "../helpers/email-change-logging";
import {
  hashEmailChangeToken,
  isEmailChangeTokenFormat,
} from "../helpers/email-change-token";
import { enqueueEmailChangeConfirmedEmail } from "../helpers/security-email";

const INVALID_LINK_MESSAGE = "This email change link is invalid or has expired";

const throwInvalidLink = (): never => {
  throw new ApiError("INVALID_INPUT", INVALID_LINK_MESSAGE, {
    path: ["token"],
  });
};

/**
 * Completes an email change. Public (token-proven). Atomically updates
 * `users.email`, `users.email_verified_at`, the password identity row, and
 * revokes all sessions; the response clears auth cookies so the caller must
 * sign in again with the new address.
 */
export const confirmEmailChangeResolver: NonNullable<
  MutationResolvers["confirmEmailChange"]
> = async (_parent, { token }, ctx) => {
  if (!isEmailChangeTokenFormat(token)) {
    throwInvalidLink();
  }

  const tokenHash = hashEmailChangeToken(token);
  const row = await ctx.repos.emailChangeRequests.findByTokenHash(tokenHash);
  if (!row) return throwInvalidLink();
  if (row.consumedAt || row.cancelledAt || row.supersededAt) {
    return throwInvalidLink();
  }
  const now = new Date();
  if (row.expiresAt.getTime() <= now.getTime()) {
    return throwInvalidLink();
  }

  const [dashboardOrigin] = env.dashboardOrigins;
  if (!dashboardOrigin) {
    throw new Error("DASHBOARD_ORIGIN must contain at least one origin");
  }

  const emailOutboxIds: string[] = [];
  const result = await ctx.db.transaction(async ({ repos }) => {
    const lockedUser = await repos.users.lockById(row.userId);
    if (!lockedUser) return throwInvalidLink();

    const collision = await repos.users.findByEmail(row.newEmail);
    if (collision && collision.id !== row.userId) {
      throw new ApiError("EMAIL_ALREADY_IN_USE", "Email already in use", {
        path: ["token"],
      });
    }

    const passwordIdentity =
      await repos.authIdentities.findPasswordIdentityByUserId(row.userId);
    if (!passwordIdentity) return throwInvalidLink();

    const consumed = await repos.emailChangeRequests.consumeIfActive({
      id: row.id,
      consumedAt: now,
    });
    if (!consumed) return throwInvalidLink();

    const updatedUser = await repos.users.updateEmailAndMarkVerified({
      id: row.userId,
      email: row.newEmail,
      verifiedAt: now,
    });
    if (!updatedUser) return throwInvalidLink();

    await repos.authIdentities.updatePasswordEmailAndProviderAccountId({
      id: passwordIdentity.id,
      email: row.newEmail,
      updatedAt: now,
    });

    const activeSessions = await repos.authSessions.listActiveByUser({
      userId: row.userId,
      now,
    });
    await repos.authSessions.revokeAllForUser(row.userId);

    const confirmedNewEmail = await enqueueEmailChangeConfirmedEmail(
      repos,
      env.email,
      {
        to: row.newEmail,
        oldEmail: row.oldEmail,
        newEmail: row.newEmail,
        changedAt: now,
        dashboardOrigin,
        context: { ip: ctx.request.ip },
        userId: row.userId,
      },
    );
    if (confirmedNewEmail.status === "queued") {
      emailOutboxIds.push(confirmedNewEmail.id);
    }
    const confirmedOldEmail = await enqueueEmailChangeConfirmedEmail(
      repos,
      env.email,
      {
        to: row.oldEmail,
        oldEmail: row.oldEmail,
        newEmail: row.newEmail,
        changedAt: now,
        dashboardOrigin,
        context: { ip: ctx.request.ip },
        userId: row.userId,
      },
    );
    if (confirmedOldEmail.status === "queued") {
      emailOutboxIds.push(confirmedOldEmail.id);
    }

    return { user: updatedUser, sessionsRevokedCount: activeSessions.length };
  });

  for (const outboxId of emailOutboxIds) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }

  clearAccessCookie(ctx.reply);
  clearRefreshCookie(ctx.reply);
  clearCsrfCookie(ctx.reply);

  logEmailChangeConfirmed({
    userId: result.user.id,
    oldEmail: row.oldEmail,
    newEmail: row.newEmail,
    sessionsRevokedCount: result.sessionsRevokedCount,
  });

  return { user: toUser(toAuthUser(result.user)) };
};
