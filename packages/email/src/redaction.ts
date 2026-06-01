import { createHmac } from "node:crypto";

/** Stable normalization for hashing. Lowercases and trims; matches the auth helper. */
const normalizeForHash = (email: string): string => email.trim().toLowerCase();

/**
 * Stable identifier for log correlation. HMAC-SHA256 with a server-side secret,
 * base64url-encoded, truncated to 32 chars. Same normalized email + same secret
 * => same hash; different secret => different hash, so logs are scoped per
 * environment.
 */
export const buildRecipientHash = (email: string, secret: string): string =>
  createHmac("sha256", secret)
    .update(normalizeForHash(email))
    .digest("base64url")
    .slice(0, 32);
