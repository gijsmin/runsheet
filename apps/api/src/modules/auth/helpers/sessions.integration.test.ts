import { authSessions } from "@runsheet/database";
import { buildRegisterInput } from "@test/factories";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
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

const extractCookie = (setCookie: string[], name: string): string => {
  const line = setCookie.find((item) => item.startsWith(`${name}=`));
  const pair = line?.split(";")[0];
  if (!pair) throw new Error(`Missing ${name} cookie`);
  return pair;
};

const register = async (testApp: TestApp, args: { userAgent: string }) => {
  const input = buildRegisterInput();
  const res = await injectGraphQL<{ register: { success: boolean } }>({
    app: testApp.app,
    query: REGISTER_MUTATION,
    variables: { input },
    headers: { "user-agent": args.userAgent },
  });
  expectNoGraphQLErrors(res.body);
  await markEmailVerified(testApp, input.email);
  return { input, setCookie: res.setCookie };
};

describeWithTestApp("auth session metadata", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("records user-agent and IP metadata for sessions created by register", async () => {
    await register(testApp, { userAgent: "RegisterBrowser/1.0" });

    const [session] = await testApp.getDb().select().from(authSessions);

    expect(session?.userAgent).toBe("RegisterBrowser/1.0");
    expect(session?.ipAddress).toEqual(expect.any(String));
  });

  it("records user-agent and IP metadata for sessions created by login", async () => {
    const { input } = await register(testApp, {
      userAgent: "InitialBrowser/1.0",
    });

    const res = await injectGraphQL<{ login: { success: boolean } }>({
      app: testApp.app,
      query: LOGIN_MUTATION,
      variables: {
        input: { email: input.email, password: input.password },
      },
      headers: { "user-agent": "LoginBrowser/2.0" },
    });

    expectNoGraphQLErrors(res.body);
    const rows = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userAgent, "LoginBrowser/2.0"));
    expect(rows).toHaveLength(1);
    expect(rows[0]?.ipAddress).toEqual(expect.any(String));
  });

  it("preserves user-agent and IP metadata during refresh rotation", async () => {
    const { setCookie } = await register(testApp, {
      userAgent: "OriginalBrowser/1.0",
    });
    const refreshCookie = extractCookie(setCookie, "rs_refresh");
    const [before] = await testApp.getDb().select().from(authSessions);
    expect(before).toBeTruthy();

    const res = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: {
        cookie: refreshCookie,
        "user-agent": "DifferentBrowser/9.0",
      },
    });

    expect(res.statusCode).toBe(200);
    const [after] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.id, before!.id));
    expect(after?.refreshTokenHash).not.toBe(before!.refreshTokenHash);
    expect(after?.userAgent).toBe(before!.userAgent);
    expect(after?.ipAddress).toBe(before!.ipAddress);
  });
});
