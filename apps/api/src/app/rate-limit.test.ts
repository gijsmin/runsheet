import type { FastifyInstance } from "fastify";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const RATE_LIMIT_TEST_TIMEOUT_MS = 30_000;

const mockAuthConstants = (overrides: Record<string, unknown>): void => {
  vi.resetModules();
  vi.doMock("@/modules/auth/constants", async (importOriginal) => ({
    ...(await importOriginal<typeof import("@/modules/auth/constants")>()),
    ...overrides,
  }));
};

type GraphQLPayload = {
  operationName?: string;
  query: string;
  variables?: Record<string, unknown>;
};

const postGraphQL = (app: FastifyInstance, payload: GraphQLPayload) =>
  app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json" },
    payload: JSON.stringify(payload),
  });

/**
 * Boots a fresh app with mocked auth constants, sends the request twice, and
 * asserts the second one is rate-limited.
 */
const expectSecondRequestRateLimited = async (
  overrides: Record<string, unknown>,
  payload: GraphQLPayload,
): Promise<void> => {
  mockAuthConstants(overrides);
  const { createAppContext } = await import("@/app/app-context");
  const { buildApp } = await import("@/app/build-app");
  const ctx = createAppContext();
  const app = await buildApp(ctx);
  try {
    const first = await postGraphQL(app, payload);
    expect(first.statusCode).not.toBe(429);

    const second = await postGraphQL(app, payload);
    expect(second.statusCode).toBe(429);
    expect(second.json()).toMatchObject({
      errors: [{ extensions: { code: "RATE_LIMITED" } }],
    });
  } finally {
    await app.close();
    await ctx.db.closeDb();
  }
};

const GRAPHQL_RATE_LIMIT_CASES: Array<{
  name: string;
  overrides: Record<string, unknown>;
  payload: GraphQLPayload;
}> = [
  {
    name: "limits named auth GraphQL mutations by IP",
    overrides: { AUTH_RATE_LIMIT_PER_MINUTE: 1 },
    payload: {
      operationName: "RequestPasswordReset",
      query: /* GraphQL */ `
        mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
          requestPasswordReset(input: $input) { success }
        }
      `,
      variables: { input: { email: "rate-limit@example.com" } },
    },
  },
  {
    name: "limits anonymous auth GraphQL mutation documents by field name",
    overrides: { AUTH_RATE_LIMIT_PER_MINUTE: 1 },
    payload: {
      query: /* GraphQL */ `
        mutation($input: RequestPasswordResetInput!) {
          requestPasswordReset(input: $input) { success }
        }
      `,
      variables: { input: { email: "rate-limit@example.com" } },
    },
  },
  {
    name: "limits named session revocation GraphQL mutations by IP",
    overrides: { AUTH_RATE_LIMIT_PER_MINUTE: 1 },
    payload: {
      operationName: "RevokeSession",
      query: /* GraphQL */ `
        mutation RevokeSession($sessionId: ID!) {
          revokeSession(sessionId: $sessionId) { success }
        }
      `,
      variables: { sessionId: "e15fc3f7-6489-49ac-9f67-33536fbda03f" },
    },
  },
  {
    name: "limits session revocation mutation documents by field name",
    overrides: { AUTH_RATE_LIMIT_PER_MINUTE: 1 },
    payload: {
      query: /* GraphQL */ `
        mutation {
          revokeAllOtherSessions { revokedCount }
        }
      `,
    },
  },
  {
    name: "limits named requestEmailVerification mutations by IP",
    overrides: { AUTH_RATE_LIMIT_PER_MINUTE: 1 },
    payload: {
      operationName: "RequestEmailVerification",
      query: /* GraphQL */ `
        mutation RequestEmailVerification {
          requestEmailVerification { success }
        }
      `,
    },
  },
  {
    name: "limits verifyEmail token submits by a separate hourly IP bucket",
    overrides: { EMAIL_VERIFICATION_VERIFY_ATTEMPTS_PER_IP_PER_HOUR: 1 },
    payload: {
      operationName: "VerifyEmail",
      query: /* GraphQL */ `
        mutation VerifyEmail($token: String!) {
          verifyEmail(token: $token) { success }
        }
      `,
      variables: { token: "A".repeat(24) },
    },
  },
];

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

  for (const { name, overrides, payload } of GRAPHQL_RATE_LIMIT_CASES) {
    it(
      name,
      () => expectSecondRequestRateLimited(overrides, payload),
      RATE_LIMIT_TEST_TIMEOUT_MS,
    );
  }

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
