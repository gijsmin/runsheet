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
  // Unsubscribe is authenticated by its own signed token and is reachable from
  // an email client that cannot carry the dashboard CSRF cookie/header.
  "/email/unsubscribe",
  // Public briefing resolve: non-credentialed/cookieless, authenticated by a
  // bearer access key in the body — no ambient-auth CSRF surface (spec 0037).
  "/external/briefing/resolve",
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

    const enforced = mode === "enforce";
    const pathname = readPathname(request.url);
    const hasCookie = cookieValue !== null;
    const hasHeader = typeof headerValue === "string" && headerValue.length > 0;
    const hasOrigin = typeof request.headers.origin === "string";

    // In report-only mode the request still proceeds, so the detailed failure is
    // informational — keep it at `debug` to avoid warn-spam on every tokenless
    // request. A blocked request in enforce mode is a real `warn`.
    request.log[enforced ? "warn" : "debug"]({
      event: "auth.csrf_validation_failed",
      msg: "auth.csrf_validation_failed",
      path: pathname,
      method: request.method,
      has_cookie: hasCookie,
      has_header: hasHeader,
      has_origin: hasOrigin,
      request_id: String(request.id),
      enforced,
    });

    if (!enforced) {
      // Dedicated info-level metric so the report-only rollout window is
      // observable in production (would-be-blocked traffic) without warn-spam.
      // Privacy-safe fields only — never the token values.
      request.log.info({
        event: "auth.csrf_report_only_failure",
        msg: "auth.csrf_report_only_failure",
        path: pathname,
        method: request.method,
        has_cookie: hasCookie,
        has_header: hasHeader,
        has_origin: hasOrigin,
      });
      return;
    }

    if (pathname === "/graphql") {
      return sendGraphqlCsrfError(reply);
    }

    return sendRestCsrfError(reply);
  };
};
