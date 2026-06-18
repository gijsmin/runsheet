import type { MutationResolvers } from "@generated/resolvers";
import { buildRecipientHash } from "@runsheet/email/redaction";
import { logger } from "@runsheet/observability";
import { requestPasswordResetInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { parseInput } from "@/core/errors/validation";
import { PASSWORD_RESET_TTL_MINUTES } from "../constants";
import { normalizeEmail } from "../helpers/email";
import { publishAuthEmailSendRequests } from "../helpers/email-publish";
import { equalizePasswordTiming } from "../helpers/password";
import {
  generatePasswordResetToken,
  hashPasswordResetToken,
} from "../helpers/password-reset-token";
import { enqueuePasswordResetEmail } from "../helpers/security-email";

const minutesFrom = (now: Date, minutes: number): Date =>
  new Date(now.getTime() + minutes * 60_000);

/** Starts an enumeration-safe password reset for matching password identities. */
export const requestPasswordResetResolver: NonNullable<
  MutationResolvers["requestPasswordReset"]
> = async (_parent, { input }, ctx) => {
  const parsed = parseInput(requestPasswordResetInputSchema, input);
  const email = normalizeEmail(parsed.email);
  const recipientHash = buildRecipientHash(
    email,
    env.email.recipientHashSecret,
  );
  const match =
    await ctx.repos.authIdentities.findPasswordIdentityByEmail(email);

  if (!match?.identity.passwordHash) {
    // Match the known-account path's argon2 latency (enumeration defense).
    await equalizePasswordTiming();
    logger.info({
      event: "auth.password_reset_no_account",
      recipientHash,
      msg: "auth.password_reset_no_account",
    });
    return { success: true };
  }

  const now = new Date();
  const rawToken = generatePasswordResetToken();
  const tokenHash = hashPasswordResetToken(rawToken);
  const expiresAt = minutesFrom(now, PASSWORD_RESET_TTL_MINUTES);
  const dashboardOrigin = env.dashboardOrigins[0] ?? "http://localhost:3300";
  const emailOutboxIds: string[] = [];

  try {
    await ctx.db.transaction(async ({ repos }) => {
      const lockedIdentity =
        await repos.authIdentities.lockPasswordIdentityById(match.identity.id);
      if (!lockedIdentity?.passwordHash) {
        return;
      }
      await repos.passwordResets.lockUserResetRows(match.user.id);
      await repos.passwordResets.supersedeActiveForUser({
        userId: match.user.id,
        supersededAt: now,
      });
      await repos.passwordResets.create({
        userId: match.user.id,
        tokenHash,
        requestedIp: ctx.request.ip,
        expiresAt,
      });
      const resetEmail = await enqueuePasswordResetEmail(repos, env.email, {
        to: email,
        rawToken,
        expiresAt,
        dashboardOrigin,
        userId: match.user.id,
      });
      if (resetEmail.status === "queued") emailOutboxIds.push(resetEmail.id);
    });
    await publishAuthEmailSendRequests({
      pubsub: ctx.pubsub,
      outboxIds: emailOutboxIds,
      correlationId: ctx.requestId,
      actorId: ctx.session?.userId,
    });
    logger.info({
      event: "auth.password_reset_requested",
      recipientHash,
      msg: "auth.password_reset_requested",
    });
  } catch (err) {
    logger.error({
      err,
      event: "auth.password_reset_failed",
      recipientHash,
      reason: "enqueue_or_persist_failed",
      msg: "auth.password_reset_failed",
    });
  }

  return { success: true };
};
