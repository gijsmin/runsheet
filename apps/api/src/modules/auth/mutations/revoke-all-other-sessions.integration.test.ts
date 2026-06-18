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
import { eq } from "drizzle-orm";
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

const REVOKE_ALL_OTHER_SESSIONS_MUTATION = /* GraphQL */ `
  mutation RevokeAllOtherSessions {
    revokeAllOtherSessions {
      revokedCount
    }
  }
`;

const makeDate = (iso: string): Date => new Date(iso);

const cookieHeader = (setCookie: string[]): string =>
  setCookie
    .map((line) => line.split(";")[0])
    .filter(Boolean)
    .join("; ");

const registerUser = async (testApp: TestApp, userAgent = "Register") => {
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
  userAgent = "Login",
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

const revokeAllOtherSessions = (app: TestApp["app"], cookie?: string) =>
  injectGraphQL<{ revokeAllOtherSessions: { revokedCount: number } }>({
    app,
    query: REVOKE_ALL_OTHER_SESSIONS_MUTATION,
    ...(cookie ? { headers: { cookie } } : {}),
  });

describeWithTestApp("revokeAllOtherSessions", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("revokes all active non-current sessions and preserves current", async () => {
    const { input, cookie } = await registerUser(testApp, "Current");
    await loginUser(testApp.app, input, "Other 1");
    await loginUser(testApp.app, input, "Other 2");
    const [current] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userAgent, "Current"));

    const res = await revokeAllOtherSessions(testApp.app, cookie);

    expectNoGraphQLErrors(res.body);
    expect(res.body.data?.revokeAllOtherSessions.revokedCount).toBe(2);
    const rows = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userId, current!.userId));
    expect(rows.find((row) => row.id === current!.id)?.revokedAt).toBeNull();
    expect(
      rows.filter((row) => row.id !== current!.id && row.revokedAt !== null),
    ).toHaveLength(2);
  });

  it("returns zero when only the current session exists", async () => {
    const { cookie } = await registerUser(testApp);

    const res = await revokeAllOtherSessions(testApp.app, cookie);

    expectNoGraphQLErrors(res.body);
    expect(res.body.data?.revokeAllOtherSessions.revokedCount).toBe(0);
  });

  it("excludes revoked and expired sessions from the count", async () => {
    const { input, cookie } = await registerUser(testApp, "Current");
    await loginUser(testApp.app, input, "Active");
    const [current] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userAgent, "Current"));
    await testApp.repos.authSessions.create({
      userId: current!.userId,
      refreshTokenHash: `revoked-${randomUUID()}`,
      expiresAt: makeDate("2026-06-01T12:00:00.000Z"),
      revokedAt: makeDate("2026-05-01T10:00:00.000Z"),
    });
    await testApp.repos.authSessions.create({
      userId: current!.userId,
      refreshTokenHash: `expired-${randomUUID()}`,
      expiresAt: makeDate("2000-01-01T00:00:00.000Z"),
    });

    const res = await revokeAllOtherSessions(testApp.app, cookie);

    expectNoGraphQLErrors(res.body);
    expect(res.body.data?.revokeAllOtherSessions.revokedCount).toBe(1);
  });

  it("does not touch another user's sessions", async () => {
    const { input, cookie } = await registerUser(testApp, "Current");
    await loginUser(testApp.app, input, "Other");
    await registerUser(testApp, "Foreign");
    const [foreign] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userAgent, "Foreign"));

    await revokeAllOtherSessions(testApp.app, cookie);

    const [after] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.id, foreign!.id));
    expect(after?.revokedAt).toBeNull();
  });

  it("returns UNAUTHENTICATED for anonymous callers", async () => {
    const res = await revokeAllOtherSessions(testApp.app);

    expectGraphQLErrorCode(res.body, "UNAUTHENTICATED");
  });
});
