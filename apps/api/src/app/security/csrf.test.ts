import cookie from "@fastify/cookie";
import Fastify from "fastify";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildCsrfPreHandler,
  CSRF_HEADER_NAME,
  EXEMPT_EXACT_PATHS,
  isCsrfExempt,
  validateCsrfToken,
} from "./csrf";

describe("csrf helpers", () => {
  it("matches only the configured exact exemptions for unsafe methods", () => {
    expect(EXEMPT_EXACT_PATHS).toEqual([
      "/auth/refresh",
      "/auth/logout",
      "/auth/mobile/login",
      "/auth/mobile/refresh",
      "/auth/mobile/logout",
      "/webhooks/stripe",
      "/email/unsubscribe",
      "/external/briefing/resolve",
    ]);

    expect(isCsrfExempt("POST", "/auth/refresh?next=1")).toBe(true);
    expect(isCsrfExempt("POST", "/auth/logout")).toBe(true);
    expect(isCsrfExempt("POST", "/auth/mobile/login")).toBe(true);
    expect(isCsrfExempt("POST", "/auth/mobile/refresh?x=1")).toBe(true);
    expect(isCsrfExempt("POST", "/auth/mobile/logout")).toBe(true);
    expect(isCsrfExempt("POST", "/webhooks/stripe?pretty=1")).toBe(true);
    expect(isCsrfExempt("POST", "/email/unsubscribe?token=abc")).toBe(true);
    expect(isCsrfExempt("POST", "/external/briefing/resolve")).toBe(true);
    expect(isCsrfExempt("POST", "/webhooks/stripe-trap")).toBe(false);
    expect(isCsrfExempt("POST", "/auth/csrf")).toBe(false);
    expect(isCsrfExempt("POST", "/auth/oauth/google/callback")).toBe(false);
    expect(isCsrfExempt("GET", "/auth/oauth/google/callback")).toBe(true);
  });

  it("compares cookie and header tokens safely without throwing on weird inputs", () => {
    expect(validateCsrfToken("token", "token")).toBe(true);
    expect(validateCsrfToken("token", "other")).toBe(false);
    expect(validateCsrfToken("token", ["token"])).toBe(false);
    expect(validateCsrfToken("token", undefined)).toBe(false);
    expect(validateCsrfToken(null, "token")).toBe(false);
    expect(validateCsrfToken("short", "longer")).toBe(false);
  });
});

describe("csrf prehandler", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("logs report-only failures at debug, emits an info metric, and allows the request through", async () => {
    const debug = vi.fn();
    const info = vi.fn();
    const reply = createReplyMock();
    const handler = buildCsrfPreHandler("report-only");
    const app = Fastify();

    const result = await handler.call(
      app,
      createRequestMock({
        method: "POST",
        url: "/graphql?op=Login",
        cookies: { rs_access: "session-token" },
        log: { debug, info },
      }),
      reply as never,
      vi.fn(),
    );

    expect(result).toBeUndefined();
    expect(debug).toHaveBeenCalledWith({
      event: "auth.csrf_validation_failed",
      msg: "auth.csrf_validation_failed",
      path: "/graphql",
      method: "POST",
      has_cookie: false,
      has_header: false,
      has_origin: false,
      request_id: "req-report-only",
      enforced: false,
    });
    expect(info).toHaveBeenCalledWith({
      event: "auth.csrf_report_only_failure",
      msg: "auth.csrf_report_only_failure",
      path: "/graphql",
      method: "POST",
      has_cookie: false,
      has_header: false,
      has_origin: false,
    });
    expect(reply.code).not.toHaveBeenCalled();
    expect(reply.send).not.toHaveBeenCalled();
    await app.close();
  });

  it("returns a graphql-style 403 in enforce mode for /graphql", async () => {
    const warn = vi.fn();
    const reply = createReplyMock();
    const handler = buildCsrfPreHandler("enforce");
    const app = Fastify();

    await handler.call(
      app,
      createRequestMock({
        method: "POST",
        url: "/graphql",
        cookies: { rs_access: "session-token" },
        headers: { origin: "http://localhost:3300" },
        log: { warn },
      }),
      reply as never,
      vi.fn(),
    );

    expect(warn).toHaveBeenCalledWith({
      event: "auth.csrf_validation_failed",
      msg: "auth.csrf_validation_failed",
      path: "/graphql",
      method: "POST",
      has_cookie: false,
      has_header: false,
      has_origin: true,
      request_id: "req-report-only",
      enforced: true,
    });
    expect(reply.code).toHaveBeenCalledWith(403);
    expect(reply.send).toHaveBeenCalledWith({
      errors: [
        {
          message: "CSRF validation failed",
          extensions: {
            code: "CSRF_VALIDATION_FAILED",
          },
        },
      ],
    });
    await app.close();
  });

  it("returns a rest-style 403 in enforce mode outside graphql", async () => {
    const reply = createReplyMock();
    const handler = buildCsrfPreHandler("enforce");
    const app = Fastify();

    await handler.call(
      app,
      createRequestMock({
        method: "DELETE",
        url: "/api/custom",
        cookies: { rs_access: "session-token" },
      }),
      reply as never,
      vi.fn(),
    );

    expect(reply.code).toHaveBeenCalledWith(403);
    expect(reply.send).toHaveBeenCalledWith({
      error: {
        code: "CSRF_VALIDATION_FAILED",
        message: "CSRF validation failed",
      },
    });
    await app.close();
  });

  it("enforces matching cookie and header on unsafe non-exempt requests", async () => {
    const app = await buildHarness("enforce");

    const success = await app.inject({
      method: "POST",
      url: "/graphql",
      headers: {
        "content-type": "application/json",
        cookie: "rs_access=session; rs_csrf=match-token",
        [CSRF_HEADER_NAME]: "match-token",
      },
      payload: JSON.stringify({ query: "{ __typename }" }),
    });
    expect(success.statusCode).toBe(200);
    expect(success.json()).toEqual({ ok: true });

    const failure = await app.inject({
      method: "POST",
      url: "/graphql",
      headers: {
        "content-type": "application/json",
        cookie: "rs_access=session; rs_csrf=match-token",
      },
      payload: JSON.stringify({ query: "{ __typename }" }),
    });
    expect(failure.statusCode).toBe(403);
    expect(failure.json()).toEqual({
      errors: [
        {
          message: "CSRF validation failed",
          extensions: { code: "CSRF_VALIDATION_FAILED" },
        },
      ],
    });

    await app.close();
  });

  it("skips validation for cookieless requests — mobile bearer auth and pre-login mutations carry no ambient credential", async () => {
    const app = await buildHarness("enforce");

    const bearerOnly = await app.inject({
      method: "POST",
      url: "/graphql",
      headers: {
        "content-type": "application/json",
        authorization: "Bearer some-mobile-token",
      },
      payload: JSON.stringify({ query: "{ __typename }" }),
    });
    expect(bearerOnly.statusCode).toBe(200);
    expect(bearerOnly.json()).toEqual({ ok: true });

    await app.close();
  });

  it("keeps the exemption surface narrow", async () => {
    const app = await buildHarness("enforce");

    expect(
      (
        await app.inject({
          method: "POST",
          url: "/auth/refresh?next=1",
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/auth/logout",
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/webhooks/stripe",
          payload: "signed-body",
          headers: { "content-type": "text/plain" },
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/email/unsubscribe?token=abc",
        })
      ).statusCode,
    ).toBe(200);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/webhooks/stripe-trap",
          headers: { cookie: "rs_access=session" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/auth/csrf",
          headers: { cookie: "rs_access=session" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "POST",
          url: "/auth/oauth/google/callback",
          headers: { cookie: "rs_access=session" },
        })
      ).statusCode,
    ).toBe(403);
    expect(
      (
        await app.inject({
          method: "GET",
          url: "/auth/oauth/google/callback",
        })
      ).statusCode,
    ).toBe(200);

    await app.close();
  });
});

const buildHarness = async (mode: "report-only" | "enforce") => {
  const app = Fastify();
  await app.register(cookie);
  app.addHook("preHandler", buildCsrfPreHandler(mode));

  app.post("/graphql", async () => ({ ok: true }));
  app.post("/api/custom", async () => ({ ok: true }));
  app.post("/auth/refresh", async () => ({ ok: true }));
  app.post("/auth/logout", async () => ({ ok: true }));
  app.post("/auth/csrf", async () => ({ ok: true }));
  app.post("/auth/oauth/google/callback", async () => ({ ok: true }));
  app.get("/auth/oauth/google/callback", async () => ({ ok: true }));
  app.post("/webhooks/stripe", async (request) => ({
    ok: true,
    body: request.body,
  }));
  app.post("/email/unsubscribe", async () => ({ ok: true }));
  app.post("/webhooks/stripe-trap", async () => ({ ok: true }));

  return app;
};

const createReplyMock = () => {
  const reply = {
    code: vi.fn(),
    send: vi.fn(),
  } as const;

  reply.code.mockReturnValue(reply);
  reply.send.mockReturnValue(reply);

  return reply;
};

const createRequestMock = (args: {
  method: string;
  url: string;
  headers?: Record<string, string | string[] | undefined>;
  cookies?: Record<string, string>;
  log?: {
    warn?: ReturnType<typeof vi.fn>;
    debug?: ReturnType<typeof vi.fn>;
    info?: ReturnType<typeof vi.fn>;
  };
}) =>
  ({
    method: args.method,
    url: args.url,
    headers: args.headers ?? {},
    cookies: args.cookies ?? {},
    id: "req-report-only",
    log: args.log ?? { warn: vi.fn(), debug: vi.fn(), info: vi.fn() },
  }) as unknown as Parameters<ReturnType<typeof buildCsrfPreHandler>>[0];
