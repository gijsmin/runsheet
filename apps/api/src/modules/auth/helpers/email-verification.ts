import type { EmailVerification, Repositories, User } from "@runsheet/database";
import { buildRecipientHash } from "@runsheet/email/redaction";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";
import type { EmailConfig } from "@/modules/email/config";
import { EMAIL_VERIFICATION_TTL_HOURS } from "../constants";
import { normalizeEmail } from "./email";
import {
  generateEmailVerificationToken,
  hashEmailVerificationToken,
} from "./email-verification-token";
import { enqueueEmailVerificationEmail } from "./security-email";

const TOKEN_COLLISION_RETRY_LIMIT = 5;

type EmailVerificationUser = Pick<
  User,
  "id" | "email" | "firstName" | "lastName"
>;

export type CreateEmailVerificationInput = {
  user: EmailVerificationUser;
  emailConfig: EmailConfig;
  dashboardOrigin: string;
  expiresAt: Date;
  requestedIp?: string | null | undefined;
  requestedUserAgent?: string | null | undefined;
  supersededAt: Date;
};

/** Returns an email-verification expiry timestamp from the configured TTL. */
export const getEmailVerificationExpiresAt = (now: Date): Date =>
  new Date(now.getTime() + EMAIL_VERIFICATION_TTL_HOURS * 60 * 60_000);

/** Creates a token row and enqueues its matching email inside one transaction. */
export const createEmailVerificationAndEnqueueEmail = async (
  repos: Repositories,
  args: CreateEmailVerificationInput,
): Promise<{
  verification: EmailVerification;
  emailOutboxId: string | undefined;
}> => {
  const lockedUser = await repos.users.lockById(args.user.id);
  if (!lockedUser) {
    throw new Error("Email verification user not found");
  }
  await repos.emailVerifications.lockUserVerificationRows(args.user.id);
  await repos.emailVerifications.supersedeActiveForUser({
    userId: args.user.id,
    supersededAt: args.supersededAt,
  });

  for (let attempt = 0; attempt < TOKEN_COLLISION_RETRY_LIMIT; attempt += 1) {
    const rawToken = generateEmailVerificationToken();
    const tokenHash = hashEmailVerificationToken(rawToken);
    const row = await repos.emailVerifications.createIgnoringTokenHashConflict({
      userId: args.user.id,
      tokenHash,
      emailAtRequestTime: normalizeEmail(lockedUser.email),
      expiresAt: args.expiresAt,
      requestedIp: args.requestedIp ?? null,
      requestedUserAgent: args.requestedUserAgent ?? null,
    });
    if (!row) continue;

    const verificationEmail = await enqueueEmailVerificationEmail(
      repos,
      args.emailConfig,
      {
        to: lockedUser.email,
        firstName: getEmailVerificationFirstName(lockedUser),
        rawToken,
        expiresAt: args.expiresAt,
        dashboardOrigin: args.dashboardOrigin,
        userId: lockedUser.id,
      },
    );
    return {
      verification: row,
      emailOutboxId:
        verificationEmail.status === "queued"
          ? verificationEmail.id
          : undefined,
    };
  }

  logger.error({
    event: "auth.email_verification_token_collision_exhausted",
    userId: args.user.id,
    msg: "auth.email_verification_token_collision_exhausted",
  });
  throw new Error("Email verification token collision retry budget exhausted");
};

/** Builds the non-empty first-name value required by the email template. */
export const getEmailVerificationFirstName = (
  user: Pick<User, "firstName" | "lastName" | "email">,
): string => {
  const firstName = user.firstName?.trim();
  if (firstName) return firstName;
  const lastNameToken = user.lastName?.trim().split(/\s+/)[0];
  if (lastNameToken) return lastNameToken;
  return "there";
};

/** Logs a safe verification-request event without token, URL, or raw email. */
export const logEmailVerificationRequested = (
  user: Pick<User, "id" | "email">,
  source: "manual" | "registration",
): void => {
  logger.info({
    event: "auth.email_verification_requested",
    userId: user.id,
    recipientHash: buildRecipientHash(
      user.email,
      env.email.recipientHashSecret,
    ),
    source,
    templateKey: "system.email_verification.v1",
    msg: "auth.email_verification_requested",
  });
};
