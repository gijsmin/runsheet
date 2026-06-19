import { normalizeEmail } from "@runsheet/auth/hashing";
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from "jose";
import { env } from "@/app/config";
import type { GoogleIdentityClaims } from "./types";

const GOOGLE_JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/oauth2/v3/certs"),
);
const GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"];
const CLOCK_TOLERANCE_SECONDS = 300;
const MAX_IAT_AGE_SECONDS = 3900;

export const verifyGoogleIdToken = async (
  idToken: string,
  args: {
    expectedNonce: string;
    getKey?: JWTVerifyGetKey;
    now?: Date;
  },
): Promise<GoogleIdentityClaims> => {
  const nowSeconds = Math.floor((args.now?.getTime() ?? Date.now()) / 1000);
  const { payload } = await jwtVerify(idToken, args.getKey ?? GOOGLE_JWKS, {
    issuer: GOOGLE_ISSUERS,
    audience: env.googleOAuth.clientId,
    clockTolerance: CLOCK_TOLERANCE_SECONDS,
  });

  if (
    typeof payload.azp === "string" &&
    payload.azp !== env.googleOAuth.clientId
  ) {
    throw new Error("Google ID token azp mismatch");
  }
  validateAudienceAndAuthorizedParty(payload.aud, payload.azp);
  if (typeof payload.exp !== "number") {
    throw new Error("Google ID token missing exp");
  }
  if (typeof payload.iat !== "number") {
    throw new Error("Google ID token missing iat");
  }
  if (payload.iat > nowSeconds + CLOCK_TOLERANCE_SECONDS) {
    throw new Error("Google ID token iat is in the future");
  }
  if (payload.iat < nowSeconds - MAX_IAT_AGE_SECONDS) {
    throw new Error("Google ID token iat is too old");
  }
  if (payload.nonce !== args.expectedNonce) {
    throw new Error("Google ID token nonce mismatch");
  }
  if (typeof payload.sub !== "string" || payload.sub.trim().length === 0) {
    throw new Error("Google ID token missing sub");
  }
  if (typeof payload.email !== "string" || payload.email.trim().length === 0) {
    throw new Error("Google ID token missing email");
  }

  return {
    sub: payload.sub,
    email: normalizeEmail(payload.email),
    emailVerified: payload.email_verified === true,
    nonce: payload.nonce,
    picture:
      typeof payload.picture === "string" && payload.picture.trim().length > 0
        ? payload.picture
        : null,
  };
};

const validateAudienceAndAuthorizedParty = (
  audience: unknown,
  authorizedParty: unknown,
): void => {
  if (typeof audience === "string") {
    if (audience !== env.googleOAuth.clientId) {
      throw new Error("Google ID token audience mismatch");
    }
    return;
  }

  if (Array.isArray(audience)) {
    const audiences = audience.filter(
      (value): value is string => typeof value === "string",
    );
    if (!audiences.includes(env.googleOAuth.clientId)) {
      throw new Error("Google ID token audience mismatch");
    }
    if (audiences.length > 1 && authorizedParty !== env.googleOAuth.clientId) {
      throw new Error("Google ID token azp required for multi-audience token");
    }
    return;
  }

  throw new Error("Google ID token missing audience");
};
