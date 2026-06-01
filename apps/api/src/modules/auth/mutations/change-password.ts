import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { changePasswordInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { requireAuth } from "@/core/graphql/guards";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { hashPassword, verifyPassword } from "../helpers/password";
import { enqueuePasswordChangedEmail } from "../helpers/security-email";

/** Changes the signed-in user's password and keeps the current session active. */
export const changePasswordResolver: NonNullable<
  MutationResolvers["changePassword"]
> = async (_parent, { input }, ctx) => {
  requireAuth(ctx);
  const parsed = parseInput(changePasswordInputSchema, input);
  const identity = await ctx.repos.authIdentities.findPasswordIdentityByUserId(
    ctx.user.id,
  );
  if (!identity?.passwordHash) {
    throw new ApiError(
      "INVALID_INPUT",
      "This account does not have a password sign-in method",
    );
  }

  const currentOk = await verifyPassword(
    identity.passwordHash,
    parsed.currentPassword,
  );
  if (!currentOk) {
    logger.info({
      event: "auth.password_change_failed",
      reason: "invalid_current_password",
      msg: "auth.password_change_failed",
    });
    throw new ApiError("INVALID_CREDENTIALS", "Current password is incorrect", {
      path: ["currentPassword"],
    });
  }

  if (await verifyPassword(identity.passwordHash, parsed.newPassword)) {
    throw new ApiError("INVALID_INPUT", "New password must be different", {
      path: ["newPassword"],
    });
  }

  const now = new Date();
  const passwordHash = await hashPassword(parsed.newPassword);
  const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";
  const emailOutboxIds: string[] = [];

  await ctx.db.transaction(async ({ repos }) => {
    await repos.authIdentities.updatePasswordHash({
      id: identity.id,
      passwordHash,
      updatedAt: now,
    });
    const changedEmail = await enqueuePasswordChangedEmail(repos, env.email, {
      to: identity.email ?? identity.providerAccountId,
      dashboardOrigin,
      changedAt: now,
      context: { ip: ctx.request.ip },
      userId: ctx.user.id,
    });
    if (changedEmail.status === "queued") emailOutboxIds.push(changedEmail.id);
    await repos.authSessions.revokeAllForUserExceptSession({
      userId: ctx.user.id,
      sessionId: ctx.session.id,
      now,
    });
  });

  for (const outboxId of emailOutboxIds) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId,
      correlationId: ctx.requestId,
      ...(ctx.session ? { actorId: ctx.session.userId } : {}),
    });
  }

  logger.info({
    event: "auth.password_changed",
    msg: "auth.password_changed",
  });
  return { success: true };
};
