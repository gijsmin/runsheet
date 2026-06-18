import { randomUUID } from "node:crypto";
import { authSessions } from "@runsheet/database";
import { buildRegisterInput } from "@test/factories";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  injectGraphQL,
  markEmailVerified,
} from "@test/helpers/graphql";
import { desc, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const REGISTER_MUTATION = /* GraphQL */ `
  mutation Register($input: RegisterInput!) {
    register(input: $input) { success }
  }
`;

const LOGIN_MUTATION = /* GraphQL */ `
  mutation Login($input: LoginInput!) {
    login(input: $input) { success }
  }
`;

const MY_ACTIVE_SESSIONS_QUERY = /* GraphQL */ `
  query MyActiveSessions {
    myActiveSessions {
      id
      userAgent
      ipAddress
      isCurrent
      createdAt
      expiresAt
    }
  }
`;

type SessionInfo = {
  id: string;
  userAgent: string | null;
  ipAddress: string | null;
  isCurrent: boolean;
  createdAt: string;
  expiresAt: string;
};

const makeDate = (iso: string): Date => new Date(iso);

// The resolver filters on its real clock (`new Date()`), so "active" fixtures
// must expire ahead of wall-clock now rather than at a fixed calendar date.
const futureExpiry = (): Date => new Date(Date.now() + 60 * 60 * 1000);

const cookieHeader = (setCookie: string[]): string =>
  setCookie
    .map((line) => line.split(";")[0])
    .filter(Boolean)
    .join("; ");

const registerUser = async (testApp: TestApp, userAgent = "TestBrowser") => {
  const input = buildRegisterInput();
  const res = await injectGraphQL<{ register: { success: boolean } }>({
    app: testApp.app,
    query: REGISTER_MUTATION,
    variables: { input },
    headers: { "user-agent": userAgent },
  });
  expectNoGraphQLErrors(res.body);
  await markEmailVerified(testApp, input.email);
  return { input, cookie: cookieHeader(res.setCookie) };
};

const loginUser = async (
  app: TestApp["app"],
  input: { email: string; password: string },
  userAgent = "LoginBrowser",
) => {
  const res = await injectGraphQL<{ login: { success: boolean } }>({
    app,
    query: LOGIN_MUTATION,
    variables: { input: { email: input.email, password: input.password } },
    headers: { "user-agent": userAgent },
  });
  expectNoGraphQLErrors(res.body);
  return cookieHeader(res.setCookie);
};

const querySessions = async (app: TestApp["app"], cookie?: string) =>
  injectGraphQL<{ myActiveSessions: SessionInfo[] }>({
    app,
    query: MY_ACTIVE_SESSIONS_QUERY,
    ...(cookie ? { headers: { cookie } } : {}),
  });

describeWithTestApp("myActiveSessions", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("returns only the caller's active sessions and marks the current one", async () => {
    const { input, cookie } = await registerUser(
      testApp,
      "RegisterBrowser/1.0",
    );
    await loginUser(testApp.app, input, "OtherBrowser/2.0");
    await registerUser(testApp, "ForeignBrowser/3.0");

    const currentSession = (
      await testApp
        .getDb()
        .select()
        .from(authSessions)
        .where(eq(authSessions.userAgent, "RegisterBrowser/1.0"))
    )[0]!;
    await testApp.repos.authSessions.create({
      userId: currentSession.userId,
      refreshTokenHash: `revoked-${randomUUID()}`,
      expiresAt: futureExpiry(),
      revokedAt: makeDate("2026-05-01T12:00:00.000Z"),
      userAgent: "RevokedBrowser/1.0",
    });
    await testApp.repos.authSessions.create({
      userId: currentSession.userId,
      refreshTokenHash: `expired-${randomUUID()}`,
      expiresAt: makeDate("2000-01-01T00:00:00.000Z"),
      userAgent: "ExpiredBrowser/1.0",
    });

    const res = await querySessions(testApp.app, cookie);

    expectNoGraphQLErrors(res.body);
    const rows = res.body.data?.myActiveSessions ?? [];
    expect(rows).toHaveLength(2);
    expect(rows.map((row) => row.userAgent).sort()).toEqual([
      "OtherBrowser/2.0",
      "RegisterBrowser/1.0",
    ]);
    expect(rows.filter((row) => row.isCurrent)).toHaveLength(1);
    expect(rows.find((row) => row.isCurrent)?.id).toBe(currentSession.id);
    expect(JSON.stringify(res.body)).not.toContain("refreshTokenHash");
    expect(JSON.stringify(res.body)).not.toContain("revokedAt");
    expect(JSON.stringify(res.body)).not.toContain(currentSession.userId);
  });

  it("orders newest first and caps the result at 25 rows", async () => {
    const { cookie } = await registerUser(testApp);
    const [currentSession] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .orderBy(desc(authSessions.createdAt));
    await testApp
      .getDb()
      .update(authSessions)
      .set({ createdAt: makeDate("2026-06-01T11:00:00.000Z") })
      .where(eq(authSessions.id, currentSession!.id));
    for (let index = 0; index < 29; index += 1) {
      await testApp.repos.authSessions.create({
        userId: currentSession!.userId,
        refreshTokenHash: `hash-${randomUUID()}`,
        expiresAt: futureExpiry(),
        userAgent: `Browser ${index}`,
        createdAt: makeDate(
          `2026-06-01T10:${String(index).padStart(2, "0")}:00.000Z`,
        ),
      });
    }

    const res = await querySessions(testApp.app, cookie);

    expectNoGraphQLErrors(res.body);
    const rows = res.body.data?.myActiveSessions ?? [];
    expect(rows).toHaveLength(25);
    const createdTimes = rows.map((row) => new Date(row.createdAt).getTime());
    expect(createdTimes).toEqual([...createdTimes].sort((a, b) => b - a));
  });

  it("returns UNAUTHENTICATED for anonymous callers", async () => {
    const res = await querySessions(testApp.app);

    expectGraphQLErrorCode(res.body, "UNAUTHENTICATED");
  });
});
