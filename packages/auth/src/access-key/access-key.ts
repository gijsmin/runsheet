import { randomBytes } from "node:crypto";

// External attendee access key (spec 0037). A bearer credential stored DIRECTLY
// on the attendee row (never hashed) — distinct from the base64url invitation
// token in `../hashing/invitation-token.ts`. This module lives outside
// `hashing/` on purpose: there is no hash here, only CSPRNG generation + a
// format check.

const ACCESS_KEY_ALPHABET =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
const ACCESS_KEY_LENGTH = 24;
const ACCESS_KEY_PATTERN = /^[A-Za-z0-9]{24}$/;

// Largest multiple of the 62-char alphabet that fits in a byte (0..247). Bytes at
// or above this are rejected so each character is uniformly distributed (no modulo
// bias). For a 62-char alphabet this rejects only 8/256 bytes.
const MAX_UNBIASED_BYTE = 256 - (256 % ACCESS_KEY_ALPHABET.length);

/**
 * Generates a 24-char `[A-Za-z0-9]` external access key using a CSPRNG
 * (`crypto.randomBytes`), rejection-sampled to avoid modulo bias. The result is
 * stored directly as a bearer secret and is never hashed. `randomBytesImpl` is
 * an injection seam for deterministic tests of the rejection sampling; callers
 * use the default CSPRNG.
 */
export const generateAccessKey = (
  randomBytesImpl: (size: number) => Uint8Array = randomBytes,
): string => {
  let key = "";
  while (key.length < ACCESS_KEY_LENGTH) {
    for (const byte of randomBytesImpl(ACCESS_KEY_LENGTH)) {
      if (byte >= MAX_UNBIASED_BYTE) continue;
      key += ACCESS_KEY_ALPHABET.charAt(byte % ACCESS_KEY_ALPHABET.length);
      if (key.length === ACCESS_KEY_LENGTH) break;
    }
  }
  return key;
};

/** Returns true when a raw value has the external access-key shape (24 `[A-Za-z0-9]` chars). */
export const isAccessKeyFormat = (raw: string): boolean =>
  ACCESS_KEY_PATTERN.test(raw);
