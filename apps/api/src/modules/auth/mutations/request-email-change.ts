import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import { ApiError } from "@/core/errors/api-error";
import { requireAuth } from "@/core/graphql/guards";
import {
  EMAIL_CHANGE_REQUESTS_PER_IP_PER_DAY,
  EMAIL_CHANGE_REQUESTS_PER_USER_PER_DAY,
  EMAIL_CHANGE_TTL_HOURS,
} from "../constants";
import { normalizeEmail } from "../helpers/email";
import {
  generateEmailChangeCancelToken,
  hashEmailChangeCancelToken,
} from "../helpers/email-change-cancel-token";
import { logEmailChangeRequested } from "../helpers/email-change-logging";
import {
  generateEmailChangeToken,
  hashEmailChangeToken,
} from "../helpers/email-change-token";
import { publishAuthEmailSendRequests } from "../helpers/email-publish";
import { getEmailVerificationFirstName } from "../helpers/email-verification";
import {
  enqueueEmailChangeRequestedEmail,
  enqueueEmailChangeVerificationEmail,
} from "../helpers/security-email";
import { toEmailChangeRequest } from "../mappers/email-change-request";

const TOKEN_COLLISION_RETRY_LIMIT = 5;
const RATE_LIMIT_MESSAGE = "Too many email change requests";
const EMAIL_FORMAT_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const oneDayBefore = (now: Date): Date =>
  new Date(now.getTime() - 24 * 60 * 60_000);

const isValidEmailFormat = (value: string): boolean =>
  value.length > 0 && value.length <= 254 && EMAIL_FORMAT_RE.test(value);

const readUserAgent = (value: unknown): string | null =>
  typeof value === "string" && value.trim() ? value : null;

/** Starts a verified-handover email-change flow for the signed-in user. */
export const requestEmailChangeResolver: NonNullable<
  MutationResolvers["requestEmailChange"]
> = async (_parent, { newEmail }, ctx) => {
  requireAuth(ctx);

  const normalizedNewEmail = normalizeEmail(newEmail);
  if (!isValidEmailFormat(normalizedNewEmail)) {
    throw new ApiError("INVALID_INPUT", "Invalid email", {
      path: ["newEmail"],
    });
  }
  if (normalizedNewEmail === normalizeEmail(ctx.user.email)) {
    throw new ApiError(
      "INVALID_INPUT",
      "New email must differ from the current email",
      {
        path: ["newEmail"],
        details: { code: "EMAIL_UNCHANGED" },
        exposeDetails: true,
      },
    );
  }

  // Pre-tx collision read. The race window is closed inside the tx below.
  const earlyCollision = await ctx.repos.users.findByEmail(normalizedNewEmail);
  if (earlyCollision && earlyCollision.id !== ctx.user.id) {
    throw new ApiError("EMAIL_ALREADY_IN_USE", "Email already in use", {
      path: ["newEmail"],
    });
  }

  const now = new Date();
  const since = oneDayBefore(now);
  const expiresAt = new Date(
    now.getTime() + EMAIL_CHANGE_TTL_HOURS * 60 * 60_000,
  );
  const [dashboardOrigin] = env.dashboardOrigins;
  if (!dashboardOrigin) {
    throw new Error("DASHBOARD_ORIGIN must contain at least one origin");
  }

  const emailOutboxIds: string[] = [];
  const result = await ctx.db.transaction(async ({ repos }) => {
    await repos.emailChangeRequests.lockRequestRateLimitBuckets({
      userId: ctx.user.id,
      requestedIp: ctx.request.ip,
    });

    const [userCount, ipCount] = await Promise.all([
      repos.emailChangeRequests.countCreatedForUserSince({
        userId: ctx.user.id,
        since,
      }),
      repos.emailChangeRequests.countCreatedForIpSince({
        requestedIp: ctx.request.ip,
        since,
      }),
    ]);

    if (
      userCount >= EMAIL_CHANGE_REQUESTS_PER_USER_PER_DAY ||
      ipCount >= EMAIL_CHANGE_REQUESTS_PER_IP_PER_DAY
    ) {
      throw new ApiError("RATE_LIMITED", RATE_LIMIT_MESSAGE);
    }

    const lockedUser = await repos.users.lockById(ctx.user.id);
    if (!lockedUser) {
      throw new ApiError("UNAUTHENTICATED", "Authentication required");
    }

    const recheck = await repos.users.findByEmail(normalizedNewEmail);
    if (recheck && recheck.id !== ctx.user.id) {
      throw new ApiError("EMAIL_ALREADY_IN_USE", "Email already in use", {
        path: ["newEmail"],
      });
    }

    await repos.emailChangeRequests.lockUserRequestRows(ctx.user.id);
    await repos.emailChangeRequests.supersedeActiveForUser({
      userId: ctx.user.id,
      supersededAt: now,
    });

    const oldEmailNormalized = normalizeEmail(lockedUser.email);

    for (let attempt = 0; attempt < TOKEN_COLLISION_RETRY_LIMIT; attempt += 1) {
      const rawToken = generateEmailChangeToken();
      const rawCancelToken = generateEmailChangeCancelToken();

      const row =
        await repos.emailChangeRequests.createIgnoringTokenHashConflict({
          userId: ctx.user.id,
          oldEmail: oldEmailNormalized,
          newEmail: normalizedNewEmail,
          tokenHash: hashEmailChangeToken(rawToken),
          cancelTokenHash: hashEmailChangeCancelToken(rawCancelToken),
          expiresAt,
          requestedIp: ctx.request.ip,
          requestedUserAgent: readUserAgent(ctx.request.headers["user-agent"]),
        });
      if (!row) continue;

      const verificationEmail = await enqueueEmailChangeVerificationEmail(
        repos,
        env.email,
        {
          to: normalizedNewEmail,
          firstName: getEmailVerificationFirstName(lockedUser),
          rawToken,
          expiresAt,
          dashboardOrigin,
          userId: ctx.user.id,
        },
      );
      if (verificationEmail.status === "queued") {
        emailOutboxIds.push(verificationEmail.id);
      }
      const requestedEmail = await enqueueEmailChangeRequestedEmail(
        repos,
        env.email,
        {
          to: oldEmailNormalized,
          oldEmail: oldEmailNormalized,
          newEmail: normalizedNewEmail,
          requestedAt: now,
          expiresAt,
          rawCancelToken,
          dashboardOrigin,
          context: { ip: ctx.request.ip },
          userId: ctx.user.id,
        },
      );
      if (requestedEmail.status === "queued") {
        emailOutboxIds.push(requestedEmail.id);
      }

      return { row, oldEmail: oldEmailNormalized };
    }

    logger.error({
      event: "auth.email_change_token_collision_exhausted",
      userId: ctx.user.id,
      msg: "auth.email_change_token_collision_exhausted",
    });
    throw new Error("Email-change token collision retry budget exhausted");
  });

  await publishAuthEmailSendRequests({
    pubsub: ctx.pubsub,
    outboxIds: emailOutboxIds,
    correlationId: ctx.requestId,
    actorId: ctx.session.userId,
  });

  logEmailChangeRequested({
    userId: ctx.user.id,
    oldEmail: result.oldEmail,
    newEmail: normalizedNewEmail,
    requestIp: ctx.request.ip,
  });

  return { request: toEmailChangeRequest(result.row) };
};
