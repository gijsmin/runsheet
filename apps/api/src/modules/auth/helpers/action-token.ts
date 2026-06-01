import { createHmac, randomBytes } from "node:crypto";
import { env } from "@/app/config";

const ACTION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/;

/**
 * Generates a one-time raw action-link token: 18 random bytes encoded as
 * base64url, which yields exactly 24 URL-safe characters (144 bits of entropy).
 * Shared by the email-change, email-verification, and password-reset flows so
 * every action token has identical entropy and shape.
 */
export const generateActionToken = (): string =>
  randomBytes(18).toString("base64url");

/**
 * HMAC-SHA256 of a raw action token, keyed by `TOKEN_SECRET`, truncated to 24
 * base64url chars for indexed lookup.
 */
export const hashActionToken = (
  raw: string,
  secret = env.TOKEN_SECRET,
): string =>
  createHmac("sha256", secret).update(raw).digest("base64url").slice(0, 24);

/** Returns true when a raw action token has the public URL shape. */
export const isActionTokenFormat = (raw: string): boolean =>
  ACTION_TOKEN_PATTERN.test(raw);
