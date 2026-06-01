import { timingSafeEqual } from "node:crypto";
import type { preHandlerHookHandler } from "fastify";
import { readCsrfCookie } from "@/modules/auth/helpers/cookies";

export const CSRF_HEADER_NAME = "x-csrf-token";
export const CSRF_MODE: "report-only" | "enforce" = "report-only";
export const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
export const EXEMPT_EXACT_PATHS = [
  "/auth/refresh",
  "/auth/logout",
  "/webhooks/stripe",
] as const;
export const EXEMPT_PREFIX_PATHS: string[] = [];

const CSRF_FAILURE_CODE = "CSRF_VALIDATION_FAILED";
const CSRF_FAILURE_MESSAGE = "CSRF validation failed";

const readPathname = (url: string): string => url.split("?", 1)[0] ?? url;

export const isCsrfExempt = (method: string, url: string): boolean => {
  if (!UNSAFE_METHODS.has(method)) return true;

  const pathname = readPathname(url);
  if (
    EXEMPT_EXACT_PATHS.includes(pathname as (typeof EXEMPT_EXACT_PATHS)[number])
  ) {
    return true;
  }

  return EXEMPT_PREFIX_PATHS.some((prefix) => pathname.startsWith(prefix));
};

export const validateCsrfToken = (
  cookieValue: string | null,
  headerValue: string | string[] | undefined,
): boolean => {
  if (typeof cookieValue !== "string" || cookieValue.length === 0) return false;
  if (typeof headerValue !== "string" || headerValue.length === 0) return false;

  const cookieBuffer = Buffer.from(cookieValue);
  const headerBuffer = Buffer.from(headerValue);
  if (cookieBuffer.byteLength !== headerBuffer.byteLength) return false;

  return timingSafeEqual(cookieBuffer, headerBuffer);
};

const sendGraphqlCsrfError = (reply: Parameters<preHandlerHookHandler>[1]) =>
  reply.code(403).send({
    errors: [
      {
        message: CSRF_FAILURE_MESSAGE,
        extensions: {
          code: CSRF_FAILURE_CODE,
        },
      },
    ],
  });

const sendRestCsrfError = (reply: Parameters<preHandlerHookHandler>[1]) =>
  reply.code(403).send({
    error: {
      code: CSRF_FAILURE_CODE,
      message: CSRF_FAILURE_MESSAGE,
    },
  });

export const buildCsrfPreHandler = (
  mode: "report-only" | "enforce",
): preHandlerHookHandler => {
  return async (request, reply) => {
    if (isCsrfExempt(request.method, request.url)) return;

    const cookieValue = readCsrfCookie(request);
    const headerValue = request.headers[CSRF_HEADER_NAME];
    if (validateCsrfToken(cookieValue, headerValue)) return;

    // In report-only mode the request still proceeds, so a failure is
    // informational — keep it at `debug` to avoid warn-spam on every tokenless
    // request. A blocked request in enforce mode is a real `warn`.
    const level = mode === "enforce" ? "warn" : "debug";
    request.log[level]({
      event: "auth.csrf_validation_failed",
      msg: "auth.csrf_validation_failed",
      path: readPathname(request.url),
      method: request.method,
      has_cookie: cookieValue !== null,
      has_header: typeof headerValue === "string" && headerValue.length > 0,
      has_origin: typeof request.headers.origin === "string",
      request_id: String(request.id),
      enforced: mode === "enforce",
    });

    if (mode === "report-only") return;

    if (readPathname(request.url) === "/graphql") {
      return sendGraphqlCsrfError(reply);
    }

    return sendRestCsrfError(reply);
  };
};
