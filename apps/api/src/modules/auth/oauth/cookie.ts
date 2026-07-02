import { hkdfSync } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { CompactEncrypt, compactDecrypt } from "jose";
import { env } from "@/app/config";
import type { OAuthCookiePayload } from "./types";

export const OAUTH_COOKIE_NAME = "rs_oauth_state";
const OAUTH_COOKIE_PATH = "/auth/oauth/google";
const enc = new TextEncoder();
const dec = new TextDecoder();

export const setOAuthCookie = async (
  reply: FastifyReply,
  payload: OAuthCookiePayload,
): Promise<void> => {
  const encrypted = await new CompactEncrypt(
    enc.encode(JSON.stringify(payload)),
  )
    .setProtectedHeader({ alg: "dir", enc: "A256GCM" })
    .encrypt(deriveCookieKey());
  reply.setCookie(OAUTH_COOKIE_NAME, encrypted, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: OAUTH_COOKIE_PATH,
    maxAge: env.googleOAuth.stateTtlSeconds,
  });
};

export const clearOAuthCookie = (reply: FastifyReply): void => {
  reply.clearCookie(OAUTH_COOKIE_NAME, { path: OAUTH_COOKIE_PATH });
};

export const readOAuthCookie = async (
  request: FastifyRequest,
): Promise<OAuthCookiePayload | null> => {
  const encrypted = request.cookies?.[OAUTH_COOKIE_NAME];
  if (!encrypted) return null;
  try {
    const { plaintext } = await compactDecrypt(encrypted, deriveCookieKey());
    const parsed: unknown = JSON.parse(dec.decode(plaintext));
    if (
      !isRecord(parsed) ||
      typeof parsed.state !== "string" ||
      typeof parsed.nonce !== "string" ||
      typeof parsed.pkceVerifier !== "string" ||
      typeof parsed.expiresAt !== "string"
    ) {
      return null;
    }
    const expiresAtMs = Date.parse(parsed.expiresAt);
    if (!Number.isFinite(expiresAtMs) || expiresAtMs <= Date.now()) return null;
    return {
      state: parsed.state,
      nonce: parsed.nonce,
      pkceVerifier: parsed.pkceVerifier,
      expiresAt: parsed.expiresAt,
    };
  } catch {
    return null;
  }
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const deriveCookieKey = (): Uint8Array =>
  new Uint8Array(
    hkdfSync(
      "sha256",
      Buffer.from(env.googleOAuth.stateSecret),
      Buffer.from("runsheet-oauth"),
      Buffer.from("runsheet:google-oauth-cookie-a256gcm"),
      32,
    ),
  );
