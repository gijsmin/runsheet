import { createHmac, timingSafeEqual } from "node:crypto";

export type UnsubscribeTokenPayload = {
  v: 1;
  uid: string;
  type: string;
};

const TOKEN_PART_RE = /^[A-Za-z0-9_-]+$/;

/** Creates a signed unsubscribe token for one user and email type. */
export const createUnsubscribeToken = (
  payload: UnsubscribeTokenPayload,
  secret: string,
): string => {
  const payloadPart = Buffer.from(JSON.stringify(payload)).toString(
    "base64url",
  );
  const signaturePart = signPayloadPart(payloadPart, secret);
  return `${payloadPart}.${signaturePart}`;
};

/** Verifies a signed unsubscribe token and returns its payload when valid. */
export const verifyUnsubscribeToken = (
  token: string,
  secret: string,
): UnsubscribeTokenPayload | null => {
  const [payloadPart, signaturePart, extra] = token.split(".");
  if (!payloadPart || !signaturePart || extra !== undefined) return null;
  if (!TOKEN_PART_RE.test(payloadPart) || !TOKEN_PART_RE.test(signaturePart)) {
    return null;
  }

  const expectedSignaturePart = signPayloadPart(payloadPart, secret);
  if (!safeEqualBase64Url(signaturePart, expectedSignaturePart)) {
    return null;
  }

  try {
    const decoded: unknown = JSON.parse(
      Buffer.from(payloadPart, "base64url").toString("utf8"),
    );
    if (!isUnsubscribeTokenPayload(decoded)) return null;
    return { v: 1, uid: decoded.uid, type: decoded.type };
  } catch {
    return null;
  }
};

const isUnsubscribeTokenPayload = (
  value: unknown,
): value is UnsubscribeTokenPayload =>
  typeof value === "object" &&
  value !== null &&
  !Array.isArray(value) &&
  "v" in value &&
  value.v === 1 &&
  "uid" in value &&
  typeof value.uid === "string" &&
  value.uid.length > 0 &&
  "type" in value &&
  typeof value.type === "string" &&
  value.type.length > 0;

const signPayloadPart = (payloadPart: string, secret: string): string =>
  createHmac("sha256", secret).update(payloadPart).digest("base64url");

const safeEqualBase64Url = (
  actualPart: string,
  expectedPart: string,
): boolean => {
  const actual = Buffer.from(actualPart, "base64url");
  const expected = Buffer.from(expectedPart, "base64url");
  // The signature is a fixed-length HMAC-SHA256 (43 base64url chars). A
  // length mismatch means the token is structurally invalid, not just wrong,
  // so timing-safe compare can't apply. The signature length is public, so
  // returning early here does not leak any secret.
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
};
