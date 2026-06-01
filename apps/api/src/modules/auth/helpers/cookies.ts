import type { FastifyReply, FastifyRequest } from "fastify";
import { env } from "@/app/config";

const REFRESH_COOKIE_NAME = "rs_refresh";
const REFRESH_COOKIE_PATH = "/auth/refresh";

const ACCESS_COOKIE_NAME = "rs_access";
export const CSRF_COOKIE_NAME = "rs_csrf";
const ACCESS_COOKIE_PATH = "/";
const ACCESS_COOKIE_SKEW_MS = 10_000;

/** Set the access-token cookie. Expiry is shrunk by ~10s so the browser stops sending the JWT just before the API would reject it as expired. */
export const setAccessCookie = (
  reply: FastifyReply,
  token: string,
  expiresAt: Date,
): void => {
  reply.setCookie(ACCESS_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: ACCESS_COOKIE_PATH,
    expires: new Date(expiresAt.getTime() - ACCESS_COOKIE_SKEW_MS),
  });
};

/** Clear the access-token cookie. Must use the same name/path so the browser discards the existing value. */
export const clearAccessCookie = (reply: FastifyReply): void => {
  reply.clearCookie(ACCESS_COOKIE_NAME, { path: ACCESS_COOKIE_PATH });
};

/** Read the raw access-token cookie from the request, or null when not present. */
export const readAccessCookie = (request: FastifyRequest): string | null =>
  request.cookies?.[ACCESS_COOKIE_NAME] ?? null;

/** Set the CSRF cookie. Non-HttpOnly is intentional so the dashboard can echo it in the X-CSRF-Token header. */
export const setCsrfCookie = (reply: FastifyReply, token: string): void => {
  reply.setCookie(CSRF_COOKIE_NAME, token, {
    httpOnly: false,
    secure: env.isProduction,
    sameSite: "lax",
    path: ACCESS_COOKIE_PATH,
  });
};

/** Clear the CSRF cookie. Must use the same path so the browser discards the existing value. */
export const clearCsrfCookie = (reply: FastifyReply): void => {
  reply.clearCookie(CSRF_COOKIE_NAME, { path: ACCESS_COOKIE_PATH });
};

/** Read the raw CSRF cookie from the request, or null when not present. */
export const readCsrfCookie = (request: FastifyRequest): string | null =>
  request.cookies?.[CSRF_COOKIE_NAME] ?? null;

/** Set the refresh-token cookie, signed and scoped to the refresh endpoint. */
export const setRefreshCookie = (
  reply: FastifyReply,
  raw: string,
  expiresAt: Date,
): void => {
  reply.setCookie(REFRESH_COOKIE_NAME, raw, {
    signed: true,
    httpOnly: true,
    secure: env.isProduction,
    sameSite: "lax",
    path: REFRESH_COOKIE_PATH,
    expires: expiresAt,
  });
};

/** Clear the refresh-token cookie. Must use the same path so the browser discards the existing value. */
export const clearRefreshCookie = (reply: FastifyReply): void => {
  reply.clearCookie(REFRESH_COOKIE_NAME, { path: REFRESH_COOKIE_PATH });
};

/** Read the raw refresh-token from the signed cookie, or null when missing or tampered. */
export const readRefreshCookie = (request: FastifyRequest): string | null => {
  const signed = request.cookies?.[REFRESH_COOKIE_NAME];
  if (!signed) return null;
  const result = request.unsignCookie(signed);
  return result.valid && result.value ? result.value : null;
};
