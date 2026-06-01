import { createHmac, randomBytes } from "node:crypto";
import { jwtVerify, SignJWT } from "jose";

const enc = new TextEncoder();
const ACCESS_AUDIENCE = "access";

export interface SignAccessTokenOptions {
  userId: string;
  sessionId: string;
  secret: string;
  ttlSeconds: number;
}

export interface SignedAccessToken {
  token: string;
  expiresAt: Date;
}

export const signAccessToken = async (
  opts: SignAccessTokenOptions,
): Promise<SignedAccessToken> => {
  const expiresAt = new Date(Date.now() + opts.ttlSeconds * 1000);
  const token = await new SignJWT({ sid: opts.sessionId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(opts.userId)
    .setAudience(ACCESS_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expiresAt)
    .sign(enc.encode(opts.secret));
  return { token, expiresAt };
};

export interface AccessTokenPayload {
  userId: string;
  sessionId: string;
}

export const verifyAccessToken = async (
  token: string,
  secret: string,
): Promise<AccessTokenPayload | null> => {
  try {
    const { payload } = await jwtVerify(token, enc.encode(secret), {
      audience: ACCESS_AUDIENCE,
    });
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") {
      return null;
    }
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
};

/** Verify the access-token signature but accept tokens past their `exp`. Used only by logout, where the user may legitimately log out after the access token has expired but we still want to revoke the server-side session row. */
export const verifyAccessTokenIgnoringExpiry = async (
  token: string,
  secret: string,
): Promise<AccessTokenPayload | null> => {
  try {
    const { payload } = await jwtVerify(token, enc.encode(secret), {
      audience: ACCESS_AUDIENCE,
      clockTolerance: "365d",
    });
    if (typeof payload.sub !== "string" || typeof payload.sid !== "string") {
      return null;
    }
    return { userId: payload.sub, sessionId: payload.sid };
  } catch {
    return null;
  }
};

export const generateRefreshToken = (): string =>
  randomBytes(32).toString("base64url");

export const generateCsrfToken = (): string =>
  randomBytes(32).toString("base64url");

export const hashRefreshToken = (raw: string, secret: string): string =>
  createHmac("sha256", secret).update(raw).digest("base64url");
