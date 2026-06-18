import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  hkdfSync,
} from "node:crypto";
import { env } from "@/app/config";

/**
 * Opaque, tamper-evident invoice cursors / node ids.
 *
 * The raw Stripe `in_…` id is AES-256-GCM encrypted under a key derived from
 * `TOKEN_SECRET`, so it is never recoverable from a client-facing value (the
 * `0020` contract forbids leaking raw Stripe ids). The 12-byte nonce is the
 * HMAC of the payload, so encryption is deterministic — identical inputs yield
 * identical tokens (stable GraphQL node ids and pagination cursors) while
 * distinct inputs never reuse a nonce. A tampered token fails the GCM auth tag
 * and decodes to `null` rather than throwing.
 */

type Kind = "billing_invoice_cursor" | "billing_invoice";

export type DecodedInvoiceCursor = {
  stripeInvoiceId: string;
};

const ENC_KEY_INFO = "runsheet:billing-invoice-cursor-aesgcm";
const NONCE_KEY_INFO = "runsheet:billing-invoice-cursor-nonce";
const NONCE_BYTES = 12;
const TAG_BYTES = 16;

let keys: { enc: Buffer; nonce: Buffer } | null = null;

const deriveKey = (info: string): Buffer =>
  Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(env.TOKEN_SECRET),
      Buffer.from("runsheet-billing"),
      Buffer.from(info),
      32,
    ),
  );

const getKeys = (): { enc: Buffer; nonce: Buffer } => {
  if (!keys) {
    keys = { enc: deriveKey(ENC_KEY_INFO), nonce: deriveKey(NONCE_KEY_INFO) };
  }
  return keys;
};

const encode = (kind: Kind, stripeInvoiceId: string): string => {
  const { enc, nonce: nonceKey } = getKeys();
  const plaintext = Buffer.from(`${kind}:${stripeInvoiceId}`, "utf8");
  const nonce = createHmac("sha256", nonceKey)
    .update(plaintext)
    .digest()
    .subarray(0, NONCE_BYTES);
  const cipher = createCipheriv("aes-256-gcm", enc, nonce);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  return Buffer.concat([nonce, cipher.getAuthTag(), ciphertext]).toString(
    "base64url",
  );
};

const decode = (kind: Kind, value: string): DecodedInvoiceCursor | null => {
  try {
    const raw = Buffer.from(value, "base64url");
    if (raw.length <= NONCE_BYTES + TAG_BYTES) return null;
    const nonce = raw.subarray(0, NONCE_BYTES);
    const tag = raw.subarray(NONCE_BYTES, NONCE_BYTES + TAG_BYTES);
    const ciphertext = raw.subarray(NONCE_BYTES + TAG_BYTES);
    const decipher = createDecipheriv("aes-256-gcm", getKeys().enc, nonce);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
    const separator = plaintext.indexOf(":");
    if (separator < 0 || plaintext.slice(0, separator) !== kind) return null;
    const stripeInvoiceId = plaintext.slice(separator + 1);
    return stripeInvoiceId ? { stripeInvoiceId } : null;
  } catch {
    return null;
  }
};

/** Encodes a Stripe invoice id as an opaque API pagination cursor. */
export const encodeInvoiceCursor = (stripeInvoiceId: string): string =>
  encode("billing_invoice_cursor", stripeInvoiceId);

/** Decodes an API invoice cursor, returning null for malformed or tampered values. */
export const decodeInvoiceCursor = (
  cursor: string,
): DecodedInvoiceCursor | null => decode("billing_invoice_cursor", cursor);

/** Encodes a Stripe invoice id as an opaque API node id. */
export const encodeInvoiceNodeId = (stripeInvoiceId: string): string =>
  encode("billing_invoice", stripeInvoiceId);

/** Decodes an API invoice node id, returning null for malformed or tampered values. */
export const decodeInvoiceNodeId = (id: string): DecodedInvoiceCursor | null =>
  decode("billing_invoice", id);
