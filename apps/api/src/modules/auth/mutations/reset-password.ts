import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { resetPasswordInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { clearAccessCookie, clearRefreshCookie } from "../helpers/cookies";
import { hashPassword, verifyPassword } from "../helpers/password";
import { hashPasswordResetToken } from "../helpers/password-reset-token";
import { enqueuePasswordChangedEmail } from "../helpers/security-email";

const INVALID_RESET_LINK_MESSAGE = "This reset link is invalid or has expired";

/** Consumes a reset token, updates the password, and revokes all sessions. */
export const resetPasswordResolver: NonNullable<
  MutationResolvers["resetPassword"]
> = async (_parent, { input }, ctx) => {
  const parsed = parseInput(resetPasswordInputSchema, input);
  const tokenHash = hashPasswordResetToken(parsed.token);
  const now = new Date();
  const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";
  const emailOutboxIds: string[] = [];

  await ctx.db.transaction(async ({ repos }) => {
    const reset = await repos.passwordResets.markUsedIfValidByTokenHash({
      tokenHash,
      usedAt: now,
    });
    if (!reset) {
      throw new ApiError("INVALID_INPUT", INVALID_RESET_LINK_MESSAGE, {
        path: ["token"],
      });
    }

    const identity = await repos.authIdentities.findPasswordIdentityByUserId(
      reset.userId,
    );
    if (!identity?.passwordHash || !identity.email) {
      throw new ApiError("INVALID_INPUT", INVALID_RESET_LINK_MESSAGE, {
        path: ["token"],
      });
    }

    if (await verifyPassword(identity.passwordHash, parsed.newPassword)) {
      throw new ApiError("INVALID_INPUT", "New password must be different", {
        path: ["newPassword"],
      });
    }

    const passwordHash = await hashPassword(parsed.newPassword);
    await repos.authIdentities.updatePasswordHash({
      id: identity.id,
      passwordHash,
      updatedAt: now,
    });
    await repos.authSessions.revokeAllForUser(reset.userId);
    const changedEmail = await enqueuePasswordChangedEmail(repos, env.email, {
      to: identity.email,
      dashboardOrigin,
      changedAt: now,
      context: { ip: ctx.request.ip },
      userId: reset.userId,
    });
    if (changedEmail.status === "queued") emailOutboxIds.push(changedEmail.id);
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
  logger.info({
    event: "auth.password_reset_completed",
    msg: "auth.password_reset_completed",
  });
  return { success: true };
};
