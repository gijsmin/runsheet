import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const RATE_LIMIT_TEST_TIMEOUT_MS = 30_000;

describe("auth rate limiting", () => {
  // Each test cold-imports `@/app/build-app` (which registers Yoga, plugins,
  // loaders) and boots a fresh Fastify instance. Under full-suite contention
  // that occasionally exceeds Vitest's 5s default; bumping the budget for
  // this suite avoids a flake without changing what is exercised.
  beforeAll(() => {
    vi.setConfig({ testTimeout: RATE_LIMIT_TEST_TIMEOUT_MS });
  });

  afterEach(() => {
    vi.doUnmock("@/modules/auth/constants");
    vi.resetModules();
  });

  it(
    "limits named auth GraphQL mutations by IP",
    async () => {
      mockAuthConstants({ AUTH_RATE_LIMIT_PER_MINUTE: 1 });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await postNamedRequestPasswordReset(app);
        expect(first.statusCode).not.toBe(429);

        const second = await postNamedRequestPasswordReset(app);
        expect(second.statusCode).toBe(429);
        expect(second.json()).toMatchObject({
          errors: [{ extensions: { code: "RATE_LIMITED" } }],
        });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits anonymous auth GraphQL mutation documents by field name",
    async () => {
      mockAuthConstants({ AUTH_RATE_LIMIT_PER_MINUTE: 1 });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await postAnonymousRequestPasswordReset(app);
        expect(first.statusCode).not.toBe(429);

        const second = await postAnonymousRequestPasswordReset(app);
        expect(second.statusCode).toBe(429);
        expect(second.json()).toMatchObject({
          errors: [{ extensions: { code: "RATE_LIMITED" } }],
        });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits named session revocation GraphQL mutations by IP",
    async () => {
      mockAuthConstants({ AUTH_RATE_LIMIT_PER_MINUTE: 1 });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await postNamedRevokeSession(app);
        expect(first.statusCode).not.toBe(429);

        const second = await postNamedRevokeSession(app);
        expect(second.statusCode).toBe(429);
        expect(second.json()).toMatchObject({
          errors: [{ extensions: { code: "RATE_LIMITED" } }],
        });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits session revocation mutation documents by field name",
    async () => {
      mockAuthConstants({ AUTH_RATE_LIMIT_PER_MINUTE: 1 });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await postAnonymousRevokeAllOtherSessions(app);
        expect(first.statusCode).not.toBe(429);

        const second = await postAnonymousRevokeAllOtherSessions(app);
        expect(second.statusCode).toBe(429);
        expect(second.json()).toMatchObject({
          errors: [{ extensions: { code: "RATE_LIMITED" } }],
        });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits named requestEmailVerification mutations by IP",
    async () => {
      mockAuthConstants({ AUTH_RATE_LIMIT_PER_MINUTE: 1 });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await postNamedRequestEmailVerification(app);
        expect(first.statusCode).not.toBe(429);

        const second = await postNamedRequestEmailVerification(app);
        expect(second.statusCode).toBe(429);
        expect(second.json()).toMatchObject({
          errors: [{ extensions: { code: "RATE_LIMITED" } }],
        });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits verifyEmail token submits by a separate hourly IP bucket",
    async () => {
      mockAuthConstants({
        EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR: 1,
      });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await postNamedVerifyEmail(app);
        expect(first.statusCode).not.toBe(429);

        const second = await postNamedVerifyEmail(app);
        expect(second.statusCode).toBe(429);
        expect(second.json()).toMatchObject({
          errors: [{ extensions: { code: "RATE_LIMITED" } }],
        });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );

  it(
    "limits auth refresh attempts by IP",
    async () => {
      mockAuthConstants({ AUTH_REFRESH_RATE_LIMIT_PER_MINUTE: 1 });
      const { createAppContext } = await import("@/app/app-context");
      const { buildApp } = await import("@/app/build-app");
      const ctx = createAppContext();
      const app = await buildApp(ctx);
      try {
        const first = await app.inject({
          method: "POST",
          url: "/auth/refresh",
        });
        expect(first.statusCode).toBe(401);

        const second = await app.inject({
          method: "POST",
          url: "/auth/refresh",
        });
        expect(second.statusCode).toBe(429);
        expect(second.json()).toEqual({ error: "rate_limited" });
      } finally {
        await app.close();
        await ctx.db.closeDb();
      }
    },
    RATE_LIMIT_TEST_TIMEOUT_MS,
  );
});

const mockAuthConstants = (overrides: Record<string, unknown>): void => {
  vi.resetModules();
  vi.doMock("@/modules/auth/constants", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/modules/auth/constants")>()),
    ...overrides,
  }));
};

const postNamedRequestPasswordReset = (
  app: Awaited<ReturnType<typeof import("./build-app").buildApp>>,
) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({
      operationName: "RequestPasswordReset",
      query: /* GraphQL */ `
        mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
          requestPasswordReset(input: $input) { success }
        }
      `,
      variables: {
        input: {
          email: "rate-limit@example.com",
        },
      },
    }),
  });

const postAnonymousRequestPasswordReset = (
  app: Awaited<ReturnType<typeof import("./build-app").buildApp>>,
) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({
      query: /* GraphQL */ `
        mutation($input: RequestPasswordResetInput!) {
          requestPasswordReset(input: $input) { success }
        }
      `,
      variables: {
        input: {
          email: "rate-limit@example.com",
        },
      },
    }),
  });

const postNamedRevokeSession = (
  app: Awaited<ReturnType<typeof import("./build-app").buildApp>>,
) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({
      operationName: "RevokeSession",
      query: /* GraphQL */ `
        mutation RevokeSession($sessionId: ID!) {
          revokeSession(sessionId: $sessionId) {
            success
          }
        }
      `,
      variables: {
        sessionId: "e15fc3f7-6489-49ac-9f67-33536fbda03f",
      },
    }),
  });

const postNamedRequestEmailVerification = (
  app: Awaited<ReturnType<typeof import("./build-app").buildApp>>,
) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({
      operationName: "RequestEmailVerification",
      query: /* GraphQL */ `
        mutation RequestEmailVerification {
          requestEmailVerification {
            success
          }
        }
      `,
    }),
  });

const postNamedVerifyEmail = (
  app: Awaited<ReturnType<typeof import("./build-app").buildApp>>,
) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({
      operationName: "VerifyEmail",
      query: /* GraphQL */ `
        mutation VerifyEmail($token: String!) {
          verifyEmail(token: $token) {
            success
          }
        }
      `,
      variables: { token: "A".repeat(24) },
    }),
  });

const postAnonymousRevokeAllOtherSessions = (
  app: Awaited<ReturnType<typeof import("./build-app").buildApp>>,
) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify({
      query: /* GraphQL */ `
        mutation {
          revokeAllOtherSessions {
            revokedCount
          }
        }
      `,
    }),
  });
