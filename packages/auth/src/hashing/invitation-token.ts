import { createHmac, randomBytes } from "node:crypto";

const INVITATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

/** Number of days before a newly created workspace invitation expires. */
export const INVITATION_EXPIRY_DAYS = 14;

/** Generates a one-time raw invitation token (18 bytes, exactly 24 base64url chars) suitable for email delivery. */
export const generateInvitationToken = (): string =>
  randomBytes(18).toString("base64url");

/**
 * HMAC-SHA256 of a raw invitation token, keyed by `secret`, truncated to 24
 * base64url chars (~144 bits). Deterministic for a given (token, secret); used
 * for indexed lookup, not as the credential itself. The caller passes the secret
 * (e.g. from its own config) so this package reads no environment.
 */
export const hashInvitationToken = (raw: string, secret: string): string =>
  createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 24);

/** Returns true when a raw invitation token has the public URL shape. */
export const isInvitationTokenFormat = (raw: string): boolean =>
  INVITATION_TOKEN_PATTERN.test(raw);
