import { createHmac, randomBytes } from "node:crypto";
import { env } from "@/app/config";

const INVITATION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

/** Generates a one-time raw invitation token (18 bytes, exactly 24 base64url chars) suitable for email delivery. */
export const generateInvitationToken = (): string =>
  randomBytes(18).toString("base64url");

/**
 * HMAC-SHA256 of a raw invitation token, keyed by `TOKEN_SECRET`,
 * truncated to 24 base64url chars (~144 bits). Deterministic for a given
 * (token, secret); used for indexed lookup, not as the credential itself.
 */
export const hashInvitationToken = (raw: string): string =>
  createHmac("sha256", env.TOKEN_SECRET)
    .update(raw)
    .digest("base64url")
    .slice(0, 24);

/** Returns true when a raw invitation token has the public URL shape. */
export const isInvitationTokenFormat = (raw: string): boolean =>
  INVITATION_TOKEN_PATTERN.test(raw);
