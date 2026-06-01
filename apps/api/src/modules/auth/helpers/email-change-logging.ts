import { buildRecipientHash } from "@runsheet/email/redaction";
import { logger } from "@runsheet/observability";
import { env } from "@/app/config";

const hash = (email: string): string =>
  buildRecipientHash(email, env.email.recipientHashSecret);

/** Logs an email-change request event without token, URL, or raw email. */
export const logEmailChangeRequested = (args: {
  userId: string;
  oldEmail: string;
  newEmail: string;
  requestIp: string;
}): void => {
  logger.info({
    event: "auth.email_change_requested",
    userId: args.userId,
    oldEmailHash: hash(args.oldEmail),
    newEmailHash: hash(args.newEmail),
    requestIp: args.requestIp,
    msg: "auth.email_change_requested",
  });
};

/** Logs an email-change cancellation event. */
export const logEmailChangeCancelled = (args: {
  userId: string;
  cancelledBy: "user" | "old_email_link";
}): void => {
  logger.info({
    event: "auth.email_change_cancelled",
    userId: args.userId,
    cancelledBy: args.cancelledBy,
    msg: "auth.email_change_cancelled",
  });
};

/** Logs a confirmed email change without exposing raw emails or tokens. */
export const logEmailChangeConfirmed = (args: {
  userId: string;
  oldEmail: string;
  newEmail: string;
  sessionsRevokedCount: number;
}): void => {
  logger.info({
    event: "auth.email_change_confirmed",
    userId: args.userId,
    oldEmailHash: hash(args.oldEmail),
    newEmailHash: hash(args.newEmail),
    sessionsRevokedCount: args.sessionsRevokedCount,
    msg: "auth.email_change_confirmed",
  });
};
