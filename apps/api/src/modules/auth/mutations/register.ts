import type { MutationResolvers } from "@generated/resolvers";
import { logger } from "@runsheet/observability";
import { registerInputSchema } from "@runsheet/validation";
import { env } from "@/app/config";
import { isUniqueViolation, mapPostgresError } from "@/core/db/errors";
import { throwApiError } from "@/core/errors/api-error";
import { parseInput } from "@/core/errors/validation";
import { publishEmailSendRequested } from "@/modules/email/outbox/publish-email-send-requested";
import { ACCESS_TOKEN_TTL_SECONDS, AUTH_PROVIDER_PASSWORD } from "../constants";
import {
  setAccessCookie,
  setCsrfCookie,
  setRefreshCookie,
} from "../helpers/cookies";
import { normalizeEmail } from "../helpers/email";
import {
  createEmailVerificationAndEnqueueEmail,
  getEmailVerificationExpiresAt,
  logEmailVerificationRequested,
} from "../helpers/email-verification";
import { hashPassword } from "../helpers/password";
import { issueSession } from "../helpers/sessions";
import { generateCsrfToken, signAccessToken } from "../helpers/tokens";

/** Creates a new user with a password identity and starts a session by setting access and refresh cookies. */
export const registerResolver: NonNullable<
  MutationResolvers["register"]
> = async (_parent, { input }, ctx) => {
  const parsed = parseInput(registerInputSchema, input);
  const email = normalizeEmail(parsed.email);
  const passwordHash = await hashPassword(parsed.password);

  let sessionResult: {
    user: {
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
    };
    refreshRaw: string;
    refreshExpiresAt: Date;
    sessionId: string;
  };
  try {
    sessionResult = await ctx.db.transaction(async ({ repos }) => {
      const existing = await repos.authIdentities.findByProviderAccount(
        AUTH_PROVIDER_PASSWORD,
        email,
      );
      if (existing) {
        throwApiError("EMAIL_ALREADY_IN_USE", "Email already in use", {
          path: ["email"],
        });
      }
      const created = await repos.users.create({
        email,
        firstName: parsed.firstName,
        lastName: parsed.lastName,
      });
      await repos.authIdentities.create({
        userId: created.id,
        provider: AUTH_PROVIDER_PASSWORD,
        providerAccountId: email,
        email,
        passwordHash,
      });
      const session = await issueSession(repos, created.id, ctx.request);
      return {
        user: created,
        refreshRaw: session.raw,
        refreshExpiresAt: session.expiresAt,
        sessionId: session.sessionId,
      };
    });
  } catch (err) {
    if (isUniqueViolation(err)) {
      throwApiError("EMAIL_ALREADY_IN_USE", "Email already in use", {
        path: ["email"],
      });
    }
    throw mapPostgresError(err) ?? err;
  }
  const { user, refreshRaw, refreshExpiresAt, sessionId } = sessionResult;

  const verificationNow = new Date();
  let verificationEmailOutboxId: string | undefined;
  try {
    const [dashboardOrigin] = env.dashboardOrigins;
    if (!dashboardOrigin) {
      throw new Error("DASHBOARD_ORIGIN must contain at least one origin");
    }
    await ctx.db.transaction(async ({ repos }) => {
      const verification = await createEmailVerificationAndEnqueueEmail(repos, {
        user,
        emailConfig: env.email,
        dashboardOrigin,
        expiresAt: getEmailVerificationExpiresAt(verificationNow),
        requestedIp: null,
        requestedUserAgent: null,
        supersededAt: verificationNow,
      });
      verificationEmailOutboxId = verification.emailOutboxId;
    });
    if (verificationEmailOutboxId) {
      await publishEmailSendRequested(ctx.pubsub, {
        outboxId: verificationEmailOutboxId,
        correlationId: ctx.requestId,
        actorId: user.id,
      });
    }
    logEmailVerificationRequested(user, "registration");
  } catch {
    logger.error({
      event: "auth.email_verification_registration_enqueue_failed",
      userId: user.id,
      reason: "enqueue_or_persist_failed",
      templateKey: "system.email_verification.v1",
      msg: "auth.email_verification_registration_enqueue_failed",
    });
  }

  const { token: accessToken, expiresAt: accessExpiresAt } =
    await signAccessToken({
      userId: user.id,
      sessionId,
      secret: env.TOKEN_SECRET,
      ttlSeconds: ACCESS_TOKEN_TTL_SECONDS,
    });
  setAccessCookie(ctx.reply, accessToken, accessExpiresAt);
  setCsrfCookie(ctx.reply, generateCsrfToken());
  setRefreshCookie(ctx.reply, refreshRaw, refreshExpiresAt);

  return { success: true };
};
