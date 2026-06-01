import type { MutationResolvers } from "@generated/resolvers";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import {
  EMAIL_VERIFICATION_REQUESTS_PER_IP_PER_HOUR,
  EMAIL_VERIFICATION_REQUESTS_PER_USER_PER_HOUR,
} from "../constants";
import {
  createEmailVerificationAndEnqueueEmail,
  getEmailVerificationExpiresAt,
  logEmailVerificationRequested,
} from "../helpers/email-verification";

const RATE_LIMIT_MESSAGE = "Too many verification email requests";

const oneHourBefore = (now: Date): Date =>
  new Date(now.getTime() - 60 * 60_000);

/** Sends a new verification email for the authenticated caller. */
export const requestEmailVerificationResolver: NonNullable<
  MutationResolvers["requestEmailVerification"]
> = async (_parent, _args, ctx) => {
  requireAuth(ctx);
  if (ctx.user.emailVerifiedAt !== null) {
    return { success: true };
  }

  const now = new Date();
  const since = oneHourBefore(now);
  const [dashboardOrigin] = env.dashboardOrigins;
  if (!dashboardOrigin) {
    throw new Error("DASHBOARD_ORIGIN must contain at least one origin");
  }
  let verificationEmailOutboxId: string | undefined;
  await ctx.db.transaction(async ({ repos }) => {
    await repos.emailVerifications.lockRequestRateLimitBuckets({
      userId: ctx.user.id,
      requestedIp: ctx.request.ip,
    });
    const [userCount, ipCount] = await Promise.all([
      repos.emailVerifications.countCreatedForUserSince({
        userId: ctx.user.id,
        since,
      }),
      repos.emailVerifications.countCreatedForIpSince({
        requestedIp: ctx.request.ip,
        since,
      }),
    ]);

    if (
      userCount >= EMAIL_VERIFICATION_REQUESTS_PER_USER_PER_HOUR ||
      ipCount >= EMAIL_VERIFICATION_REQUESTS_PER_IP_PER_HOUR
    ) {
      throw new ApiError("RATE_LIMITED", RATE_LIMIT_MESSAGE);
    }

    const verification = await createEmailVerificationAndEnqueueEmail(repos, {
      user: ctx.user,
      emailConfig: env.email,
      dashboardOrigin,
      expiresAt: getEmailVerificationExpiresAt(now),
      requestedIp: ctx.request.ip,
      requestedUserAgent: readUserAgent(ctx.request.headers["user-agent"]),
      supersededAt: now,
    });
    verificationEmailOutboxId = verification.emailOutboxId;
  });
  if (verificationEmailOutboxId) {
    await publishEmailSendRequested(ctx.pubsub, {
      outboxId: verificationEmailOutboxId,
      correlationId: ctx.requestId,
      actorId: ctx.user.id,
    });
  }
  logEmailVerificationRequested(ctx.user, "manual");

  return { success: true };
};

const readUserAgent = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;
