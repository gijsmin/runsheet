import { randomUUID } from "node:crypto";
import * as passwordHelpers from "@runsheet/auth/hashing";
import { TEST_FIXTURE_PASSWORD } from "@runsheet/auth/hashing";
import { authSessions } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  type GraphQLBody,
  markEmailVerified,
  nextSyntheticIp,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it, vi } from "vitest";
import { env } from "@/app/config";
import { signAccessToken } from "@/modules/auth/helpers/tokens";

const ME_QUERY = /* GraphQL */ `
  query Me {
    me { id email }
  }
`;

const REGISTER_MUTATION = /* GraphQL */ `
  mutation R($input: RegisterInput!) {
    register(input: $input) { success }
  }
`;

type MobileSession = {
  userId: string;
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  sessionId: string;
};

type RestError = { error: { code: string; message: string } };

const postJson = async (
  app: TestApp["app"],
  url: string,
  payload: unknown,
  options: { headers?: Record<string, string>; remoteAddress?: string } = {},
) => {
  const res = await app.inject({
    method: "POST",
    url,
    headers: { "content-type": "application/json", ...options.headers },
    payload: JSON.stringify(payload),
    remoteAddress: options.remoteAddress ?? nextSyntheticIp(),
  });
  return {
    status: res.statusCode,
    body: res.json() as unknown,
    headers: res.headers,
  };
};

const registerVerifiedUser = async (
  testApp: TestApp,
): Promise<{ email: string }> => {
  const email = `mobile-${randomUUID()}@example.com`;
  const { status, body } = await postJsonGraphQL(testApp.app, {
    query: REGISTER_MUTATION,
    variables: {
      input: { email, password: TEST_FIXTURE_PASSWORD, firstName: "Mobile" },
    },
  });
  expect(status).toBe(200);
  expect((body as GraphQLBody<unknown>).errors).toBeUndefined();
  await markEmailVerified(testApp, email);
  return { email };
};

const postJsonGraphQL = async (
  app: TestApp["app"],
  payload: { query: string; variables?: Record<string, unknown> },
  headers: Record<string, string> = {},
) => {
  const res = await app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json", ...headers },
    payload: JSON.stringify(payload),
    remoteAddress: nextSyntheticIp(),
  });
  return { status: res.statusCode, body: res.json() as unknown };
};

const mobileLogin = (
  app: TestApp["app"],
  input: { email: string; password: string; deviceName?: string },
  options: { remoteAddress?: string } = {},
) => postJson(app, "/auth/mobile/login", input, options);

const meViaBearer = async (app: TestApp["app"], accessToken: string) => {
  const { body } = await postJsonGraphQL(
    app,
    { query: ME_QUERY },
    { authorization: `Bearer ${accessToken}` },
  );
  return body as GraphQLBody<{ me: { id: string; email: string } }>;
};

describeWithTestApp("mobile native auth", (getTestApp) => {
  beforeEach(async () => {
    await truncateAll(getTestApp().getDb());
  });

  it("logs in, returns a bearer session, and authenticates GraphQL", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);

    const { status, body, headers } = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
      deviceName: "Door 3 iPhone",
    });
    expect(status).toBe(200);
    expect(headers["cache-control"]).toBe("no-store");
    expect(headers.pragma).toBe("no-cache");
    const session = body as MobileSession;
    expect(session.accessToken.length).toBeGreaterThan(20);
    expect(session.refreshToken.length).toBeGreaterThan(20);
    expect(new Date(session.accessTokenExpiresAt).getTime()).toBeGreaterThan(
      Date.now(),
    );
    expect(new Date(session.refreshTokenExpiresAt).getTime()).toBeGreaterThan(
      Date.now(),
    );

    const me = await meViaBearer(testApp.app, session.accessToken);
    expect(me.errors).toBeUndefined();
    expect(session.userId).toBe(me.data?.me.id);
    expect(me.data?.me.email).toBe(email);

    const [row] = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.id, session.sessionId));
    expect(row).toBeDefined();
    // The raw refresh token must never be persisted — only its HMAC.
    expect(row?.refreshTokenHash).not.toBe(session.refreshToken);
    expect(row?.userAgent).toBe("Door 3 iPhone");
  });

  it("rejects wrong credentials and unknown accounts identically", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);

    const wrongPassword = await mobileLogin(testApp.app, {
      email,
      password: "Wrong-password-1",
    });
    const equalizeSpy = vi.spyOn(passwordHelpers, "equalizePasswordTiming");
    const unknownAccount = await mobileLogin(testApp.app, {
      email: `nobody-${randomUUID()}@example.com`,
      password: "Wrong-password-1",
    });
    expect(wrongPassword.status).toBe(401);
    expect(unknownAccount.status).toBe(401);
    expect((wrongPassword.body as RestError).error).toEqual(
      (unknownAccount.body as RestError).error,
    );
    expect(equalizeSpy).toHaveBeenCalledOnce();
    equalizeSpy.mockRestore();
  });

  it("rejects unverified accounts with EMAIL_NOT_VERIFIED", async () => {
    const testApp = getTestApp();
    const email = `unverified-${randomUUID()}@example.com`;
    await postJsonGraphQL(testApp.app, {
      query: REGISTER_MUTATION,
      variables: {
        input: { email, password: TEST_FIXTURE_PASSWORD },
      },
    });

    const { status, body } = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    expect(status).toBe(403);
    expect((body as RestError).error.code).toBe("EMAIL_NOT_VERIFIED");
  });

  it("rotates the refresh token: new pair works, replayed token fails", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);
    const login = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    const first = login.body as MobileSession;

    const refreshed = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: first.refreshToken,
      sessionId: first.sessionId,
    });
    expect(refreshed.status).toBe(200);
    expect(refreshed.headers["cache-control"]).toBe("no-store");
    expect(refreshed.headers.pragma).toBe("no-cache");
    const second = refreshed.body as MobileSession;
    expect(second.userId).toBe(first.userId);
    expect(second.sessionId).toBe(first.sessionId);
    expect(second.refreshToken).not.toBe(first.refreshToken);

    const replay = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: first.refreshToken,
      sessionId: first.sessionId,
    });
    expect(replay.status).toBe(401);

    const again = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: second.refreshToken,
      sessionId: second.sessionId,
    });
    expect(again.status).toBe(200);
    const me = await meViaBearer(
      testApp.app,
      (again.body as MobileSession).accessToken,
    );
    expect(me.errors).toBeUndefined();
  });

  it("does not consume the refresh token when the session id does not match", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);
    const login = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    const session = login.body as MobileSession;

    const mismatch = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: session.refreshToken,
      sessionId: randomUUID(),
    });
    expect(mismatch.status).toBe(401);

    // The rotation was rolled back, so the legitimate client can still refresh.
    const legit = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
    });
    expect(legit.status).toBe(200);
  });

  it("logout revokes the session: bearer auth and refresh both stop working", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);
    const login = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    const session = login.body as MobileSession;

    const logout = await postJson(
      testApp.app,
      "/auth/mobile/logout",
      {},
      { headers: { authorization: `Bearer ${session.accessToken}` } },
    );
    expect(logout.status).toBe(200);

    const me = await meViaBearer(testApp.app, session.accessToken);
    expect(me.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");

    const refresh = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
    });
    expect(refresh.status).toBe(401);

    // Idempotent: a second logout with the same token still succeeds.
    const secondLogout = await postJson(
      testApp.app,
      "/auth/mobile/logout",
      {},
      { headers: { authorization: `Bearer ${session.accessToken}` } },
    );
    expect(secondLogout.status).toBe(200);
  });

  it("rejects an expired bearer token on GraphQL", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);
    const login = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    const session = login.body as MobileSession;

    const me = await meViaBearer(testApp.app, session.accessToken);
    expect(me.errors).toBeUndefined();
    const userId = me.data?.me.id;
    if (!userId) throw new Error("expected user id");

    const expired = await signAccessToken({
      userId,
      sessionId: session.sessionId,
      secret: env.TOKEN_SECRET,
      ttlSeconds: -60,
    });
    const expiredMe = await meViaBearer(testApp.app, expired.token);
    expect(expiredMe.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");

    const logout = await postJson(
      testApp.app,
      "/auth/mobile/logout",
      {},
      { headers: { authorization: `Bearer ${expired.token}` } },
    );
    expect(logout.status).toBe(200);
    const refresh = await postJson(testApp.app, "/auth/mobile/refresh", {
      refreshToken: session.refreshToken,
      sessionId: session.sessionId,
    });
    expect(refresh.status).toBe(401);
  });

  it("rejects conflicting cookie and bearer identities", async () => {
    const testApp = getTestApp();
    // User A: browser cookie session (register auto-starts one).
    const userA = await registerGraphQLUser(testApp.app);
    // User B: native bearer session.
    const { email } = await registerVerifiedUser(testApp);
    const login = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    const bearer = (login.body as MobileSession).accessToken;

    const { body } = await postJsonGraphQL(
      testApp.app,
      { query: ME_QUERY },
      {
        cookie: userA.auth.cookie,
        "x-csrf-token": userA.auth["x-csrf-token"],
        authorization: `Bearer ${bearer}`,
      },
    );
    const parsed = body as GraphQLBody<{ me: { id: string } }>;
    expect(parsed.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");
  });

  it("returns the same identity through cookie and bearer transports", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);

    // Browser transport: GraphQL login sets cookies.
    const loginRes = await testApp.app.inject({
      method: "POST",
      url: "/graphql",
      headers: { "content-type": "application/json" },
      payload: JSON.stringify({
        query:
          "mutation L($input: LoginInput!) { login(input: $input) { success } }",
        variables: { input: { email, password: TEST_FIXTURE_PASSWORD } },
      }),
      remoteAddress: nextSyntheticIp(),
    });
    const setCookie = loginRes.headers["set-cookie"];
    const cookieHeader = (Array.isArray(setCookie) ? setCookie : [setCookie])
      .filter((line): line is string => typeof line === "string")
      .map((line) => line.split(";")[0])
      .join("; ");

    const cookieMe = await postJsonGraphQL(
      testApp.app,
      { query: ME_QUERY },
      { cookie: cookieHeader },
    );
    const cookieBody = cookieMe.body as GraphQLBody<{ me: { id: string } }>;
    expect(cookieBody.errors).toBeUndefined();

    // Native transport: same account via bearer.
    const mobile = await mobileLogin(testApp.app, {
      email,
      password: TEST_FIXTURE_PASSWORD,
    });
    const bearerMe = await meViaBearer(
      testApp.app,
      (mobile.body as MobileSession).accessToken,
    );
    expect(bearerMe.errors).toBeUndefined();
    expect(bearerMe.data?.me.id).toBe(cookieBody.data?.me.id);
  });

  it("rate limits repeated mobile login attempts per IP", async () => {
    const testApp = getTestApp();
    const { email } = await registerVerifiedUser(testApp);
    const remoteAddress = nextSyntheticIp();

    let lastStatus = 0;
    for (let attempt = 0; attempt < 11; attempt += 1) {
      const res = await mobileLogin(
        testApp.app,
        { email, password: "Wrong-password-1" },
        { remoteAddress },
      );
      lastStatus = res.status;
    }
    expect(lastStatus).toBe(429);
  });
});
