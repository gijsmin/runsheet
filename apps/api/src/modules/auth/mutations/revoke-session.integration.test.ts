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
  postGraphQL,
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

const REVOKE_SESSION_MUTATION = /* GraphQL */ `
  mutation RevokeSession($sessionId: ID!) {
    revokeSession(sessionId: $sessionId) {
      success
      signedOutCurrent
    }
  }
`;

const ME_QUERY = /* GraphQL */ `
  query Me {
    me { id }
  }
`;

const makeDate = (iso: string): Date => new Date(iso);

const cookieHeader = (setCookie: string[]): string =>
  setCookie
    .map((line) => line.split(";")[0])
    .filter(Boolean)
    .join("; ");

const rawCookieLine = (setCookie: string[], name: string): string | null =>
  setCookie.find((line) => line.startsWith(`${name}=`)) ?? null;

const isCookieCleared = (line: string): boolean =>
  /Max-Age=0/i.test(line) || /Expires=Thu, 01 Jan 1970/i.test(line);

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

const revokeSession = async (
  app: TestApp["app"],
  cookie: string | undefined,
  sessionId: string,
) =>
  injectGraphQL<{
    revokeSession: { success: boolean; signedOutCurrent: boolean };
  }>({
    app,
    query: REVOKE_SESSION_MUTATION,
    variables: { sessionId },
    ...(cookie ? { headers: { cookie } } : {}),
  });

describeWithTestApp("revokeSession", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("revokes a caller-owned non-current session", async () => {
    const { input, cookie } = await registerUser(testApp);
    await loginUser(testApp.app, input, "Other device");
    const otherSession = (
      await testApp
        .getDb()
        .select()
        .from(authSessions)
        .where(eq(authSessions.userAgent, "Other device"))
    )[0]!;

    const res = await revokeSession(testApp.app, cookie, otherSession.id);

    expectNoGraphQLErrors(res.body);
    expect(res.body.data?.revokeSession).toEqual({
      success: true,
      signedOutCurrent: false,
    });
    const [after] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.id, otherSession.id));
    expect(after?.revokedAt).not.toBeNull();
    expect(rawCookieLine(res.setCookie, "rs_access")).toBeNull();
    expect(rawCookieLine(res.setCookie, "rs_refresh")).toBeNull();
  });

  it("returns NOT_FOUND for missing sessions", async () => {
    const { cookie } = await registerUser(testApp);

    const res = await revokeSession(testApp.app, cookie, randomUUID());

    expectGraphQLErrorCode(res.body, "NOT_FOUND");
  });

  it("returns NOT_FOUND for another user's session", async () => {
    const { cookie } = await registerUser(testApp);
    await registerUser(testApp, "Foreign");
    const [foreignSession] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userAgent, "Foreign"));

    const res = await revokeSession(testApp.app, cookie, foreignSession!.id);

    expectGraphQLErrorCode(res.body, "NOT_FOUND");
  });

  it("returns NOT_FOUND for already-revoked sessions", async () => {
    const { input, cookie } = await registerUser(testApp);
    await loginUser(testApp.app, input, "Already revoked");
    const [session] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userAgent, "Already revoked"));
    await testApp.repos.authSessions.revoke(session!.id);

    const res = await revokeSession(testApp.app, cookie, session!.id);

    expectGraphQLErrorCode(res.body, "NOT_FOUND");
  });

  it("returns NOT_FOUND for expired sessions", async () => {
    const { cookie } = await registerUser(testApp);
    const [current] = await testApp.getDb().select().from(authSessions);
    const expired = await testApp.repos.authSessions.create({
      userId: current!.userId,
      refreshTokenHash: `expired-${randomUUID()}`,
      expiresAt: makeDate("2000-01-01T00:00:00.000Z"),
    });

    const res = await revokeSession(testApp.app, cookie, expired.id);

    expectGraphQLErrorCode(res.body, "NOT_FOUND");
  });

  it("returns INVALID_INPUT with path for malformed UUIDs", async () => {
    const { cookie } = await registerUser(testApp);

    const res = await revokeSession(testApp.app, cookie, "not-a-uuid");

    expectGraphQLErrorCode(res.body, "INVALID_INPUT");
    expect(res.body.errors?.[0]?.extensions?.path).toEqual(["sessionId"]);
  });

  it("returns UNAUTHENTICATED for anonymous callers", async () => {
    const res = await revokeSession(testApp.app, undefined, randomUUID());

    expectGraphQLErrorCode(res.body, "UNAUTHENTICATED");
  });

  it("revokes the current session and clears both auth cookies", async () => {
    const { cookie } = await registerUser(testApp);
    const [current] = await testApp.getDb().select().from(authSessions);

    const res = await revokeSession(testApp.app, cookie, current!.id);

    expectNoGraphQLErrors(res.body);
    expect(res.body.data?.revokeSession).toEqual({
      success: true,
      signedOutCurrent: true,
    });
    const accessLine = rawCookieLine(res.setCookie, "rs_access");
    const refreshLine = rawCookieLine(res.setCookie, "rs_refresh");
    expect(accessLine).not.toBeNull();
    expect(refreshLine).not.toBeNull();
    expect(isCookieCleared(accessLine!)).toBe(true);
    expect(isCookieCleared(refreshLine!)).toBe(true);

    const me = await postGraphQL<{ me: { id: string } }>({
      app: testApp.app,
      query: ME_QUERY,
      headers: { cookie },
    });
    expectGraphQLErrorCode(me, "UNAUTHENTICATED");
  });
});
