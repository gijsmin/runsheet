import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ENVELOPE_PREFIX = "enc:v1";
const KEY_ID = "primary";

const keyBytes = (secret: string): Buffer => Buffer.from(secret, "base64url");

/** Encrypts sensitive outbox bodies before persistence. */
export const encryptOutboxBody = (plain: string, secret: string): string => {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyBytes(secret), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plain, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    ENVELOPE_PREFIX,
    KEY_ID,
    iv.toString("base64url"),
    tag.toString("base64url"),
    ciphertext.toString("base64url"),
  ].join(":");
};

/** Returns true when a persisted body is an encrypted envelope. */
export const isEncryptedOutboxBody = (value: string): boolean =>
  value.startsWith(`${ENVELOPE_PREFIX}:`);

/** Decrypts sensitive outbox bodies immediately before provider send. */
export const decryptOutboxBody = (value: string, secret: string): string => {
  if (!isEncryptedOutboxBody(value)) return value;
  const parts = value.split(":");
  const [prefix, version, keyId, ivRaw, tagRaw, ciphertextRaw] = parts;
  // The ciphertext part may be the empty string (an empty body encrypts to zero
  // bytes), so it is checked for presence with `=== undefined`, not falsiness.
  if (
    prefix !== "enc" ||
    version !== "v1" ||
    keyId !== KEY_ID ||
    !ivRaw ||
    !tagRaw ||
    ciphertextRaw === undefined
  ) {
    throw new Error("Invalid encrypted outbox body envelope");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    keyBytes(secret),
    Buffer.from(ivRaw, "base64url"),
  );
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextRaw, "base64url")),
    decipher.final(),
  ]).toString("utf8");
};
