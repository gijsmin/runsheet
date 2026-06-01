import {
  createHmac,
  hkdfSync,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { generateCodeVerifier, generateState } from "arctic";
import { env } from "@/app/config";

const STATE_HMAC_INFO = "runsheet:google-oauth-state-hmac";
const NONCE_HMAC_INFO = "runsheet:google-oauth-nonce-hmac";
const PROVIDER_ACCOUNT_HMAC_INFO =
  "runsheet:google-oauth-provider-account-log-hmac";

export type OAuthSecrets = {
  state: string;
  nonce: string;
  pkceVerifier: string;
};

export const generateOAuthSecrets = (): OAuthSecrets => ({
  state: generateState(),
  nonce: randomBytes(24).toString("base64url"),
  pkceVerifier: generateCodeVerifier(),
});

export const hashOAuthState = (rawState: string): string =>
  hmacHex(rawState, STATE_HMAC_INFO);

export const hashOAuthNonce = (rawNonce: string): string =>
  hmacHex(rawNonce, NONCE_HMAC_INFO);

export const hashProviderAccountIdForLog = (
  providerAccountId: string,
): string => hmacHex(providerAccountId, PROVIDER_ACCOUNT_HMAC_INFO);

export const timingSafeStringEqual = (left: string, right: string): boolean => {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
};

const hmacHex = (value: string, info: string): string =>
  createHmac("sha256", deriveHmacKey(info)).update(value).digest("hex");

const deriveHmacKey = (info: string): Buffer =>
  Buffer.from(
    hkdfSync(
      "sha256",
      Buffer.from(env.googleOAuth.stateSecret),
      Buffer.from("runsheet-oauth"),
      Buffer.from(info),
      32,
    ),
  );
