import { createHmac, randomBytes } from "node:crypto";
import { env } from "@/app/config";

const EMAIL_CHANGE_CANCEL_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

/**
 * Generates a one-time raw email-change cancel token: 18 random bytes
 * encoded as base64url (exactly 24 URL-safe characters, 144 bits entropy).
 * Matches the email-change confirmation token shape for a consistent
 * URL footprint on both sides of the flow.
 */
export const generateEmailChangeCancelToken = (): string =>
  randomBytes(18).toString("base64url");

/**
 * HMAC-SHA256 of a raw cancel token, keyed by `EMAIL_CHANGE_CANCEL_TOKEN_SECRET`
 * (independent from `TOKEN_SECRET` so the two secrets are not coupled),
 * truncated to 24 base64url chars.
 */
export const hashEmailChangeCancelToken = (
  raw: string,
  secret = env.emailChangeCancelTokenSecret,
): string =>
  createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 24);

/** Returns true when a raw cancel token has the public URL shape. */
export const isEmailChangeCancelTokenFormat = (raw: string): boolean =>
  EMAIL_CHANGE_CANCEL_TOKEN_PATTERN.test(raw);
