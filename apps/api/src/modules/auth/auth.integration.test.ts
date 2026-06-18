import { authIdentities, authSessions, users } from "@runsheet/database";
import { buildRegisterInput } from "@test/factories";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  expectNoGraphQLErrors,
  type GraphQLBody,
  nextSyntheticIp,
} from "@test/helpers/graphql";
import { eq } from "drizzle-orm";
import { afterEach, beforeEach, expect, it } from "vitest";
import { env } from "@/app/config";
import { AUTH_PROVIDER_PASSWORD } from "@/modules/auth/constants";
import { CSRF_COOKIE_NAME } from "@/modules/auth/helpers/cookies";
import { signAccessToken } from "@/modules/auth/helpers/tokens";

const REGISTER_MUTATION = /* GraphQL */ `
  mutation R($input: RegisterInput!) {
    register(input: $input) { success }
  }
`;

const LOGIN_MUTATION = /* GraphQL */ `
  mutation L($input: LoginInput!) {
    login(input: $input) { success }
  }
`;

const LOGOUT_MUTATION = /* GraphQL */ `
  mutation Lo {
    logout { success }
  }
`;

const ME_QUERY = /* GraphQL */ `
  query Me {
    me {
      id
      email
      firstName
      lastName
      avatar {
        id
        url
      }
    }
  }
`;

const postGraphQL = async <T>(
  app: TestApp["app"],
  query: string,
  variables: unknown,
  headers: Record<string, string> = {},
): Promise<{
  status: number;
  body: GraphQLBody<T>;
  setCookie: string[];
  rawSetCookie: string[];
}> => {
  const res = await app.inject({
    method: "POST",
    url: "/graphql",
    headers: { "content-type": "application/json", ...headers },
    payload: JSON.stringify({ query, variables }),
    remoteAddress: nextSyntheticIp(),
  });
  const setCookieRaw = res.headers["set-cookie"];
  const setCookie = Array.isArray(setCookieRaw)
    ? setCookieRaw
    : typeof setCookieRaw === "string"
      ? [setCookieRaw]
      : [];
  return {
    status: res.statusCode,
    body: res.json() as GraphQLBody<T>,
    setCookie,
    rawSetCookie: setCookie,
  };
};

const extractCookie = (setCookie: string[], name: string): string | null => {
  for (const line of setCookie) {
    if (line.startsWith(`${name}=`)) {
      const valuePair = line.split(";")[0];
      return valuePair ?? null;
    }
  }
  return null;
};

const rawCookieLine = (setCookie: string[], name: string): string | null => {
  for (const line of setCookie) {
    if (line.startsWith(`${name}=`)) return line;
  }
  return null;
};

const isCookieCleared = (line: string): boolean =>
  /Max-Age=0/i.test(line) || /Expires=Thu, 01 Jan 1970/i.test(line);

const cookieHeader = (setCookie: string[]): string => {
  const access = extractCookie(setCookie, "rs_access");
  const refresh = extractCookie(setCookie, "rs_refresh");
  const csrf = extractCookie(setCookie, CSRF_COOKIE_NAME);
  return [access, refresh, csrf].filter(Boolean).join("; ");
};

const expectCsrfCookie = (line: string | null): void => {
  expect(line).not.toBeNull();
  expect(line).toMatch(new RegExp(`^${CSRF_COOKIE_NAME}=`));
  expect(line).toMatch(/Path=\//);
  expect(line).toMatch(/SameSite=Lax/i);
  expect(line).not.toMatch(/HttpOnly/i);
  if (!env.isProduction) {
    expect(line).not.toMatch(/Secure/i);
  }
  expect(line).not.toMatch(/Domain=/i);
};

describeWithTestApp("auth integration", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  afterEach(async () => {
    await truncateAll(testApp.getDb());
  });

  const markEmailVerified = async (email: string): Promise<void> => {
    await testApp
      .getDb()
      .update(users)
      .set({ emailVerifiedAt: new Date() })
      .where(eq(users.email, email.toLowerCase()));
  };

  it("GET /auth/csrf bootstraps the csrf cookie for anonymous clients", async () => {
    const res = await testApp.app.inject({
      method: "GET",
      url: "/auth/csrf",
    });

    expect(res.statusCode).toBe(204);
    const setCookie = res.headers["set-cookie"];
    const setCookieList = Array.isArray(setCookie)
      ? setCookie
      : typeof setCookie === "string"
        ? [setCookie]
        : [];
    expectCsrfCookie(rawCookieLine(setCookieList, CSRF_COOKIE_NAME));
  });

  it("GET /auth/csrf does not rotate an existing csrf cookie", async () => {
    const first = await testApp.app.inject({
      method: "GET",
      url: "/auth/csrf",
    });
    const csrfCookie = extractCookie(
      normalizeSetCookie(first.headers["set-cookie"]),
      CSRF_COOKIE_NAME,
    );
    expect(csrfCookie).not.toBeNull();

    const second = await testApp.app.inject({
      method: "GET",
      url: "/auth/csrf",
      headers: { cookie: csrfCookie! },
    });

    expect(second.statusCode).toBe(204);
    expect(normalizeSetCookie(second.headers["set-cookie"])).toEqual([]);
  });

  it("register creates a user and sets auth plus csrf cookies", async () => {
    const input = buildRegisterInput({ firstName: "Alice", lastName: "Doe" });
    const { status, body, setCookie } = await postGraphQL<{
      register: { success: boolean };
    }>(testApp.app, REGISTER_MUTATION, { input });
    expect(status).toBe(200);
    expectNoGraphQLErrors(body);
    expect(body.data?.register.success).toBe(true);

    const accessLine = rawCookieLine(setCookie, "rs_access");
    const csrfLine = rawCookieLine(setCookie, CSRF_COOKIE_NAME);
    const refreshLine = rawCookieLine(setCookie, "rs_refresh");
    expect(accessLine).not.toBeNull();
    expectCsrfCookie(csrfLine);
    expect(refreshLine).not.toBeNull();
    expect(accessLine).toMatch(/HttpOnly/);
    expect(accessLine).toMatch(/Path=\//);
    expect(refreshLine).toMatch(/HttpOnly/);
    expect(refreshLine).toMatch(/Path=\/auth\/refresh/);

    const cookie = cookieHeader(setCookie);
    const userBody = await postGraphQL<{
      me: { email: string; firstName: string | null };
    }>(testApp.app, ME_QUERY, {}, { cookie });
    expect(userBody.body.data?.me.email).toBe(input.email.toLowerCase());
    expect(userBody.body.data?.me.firstName).toBe("Alice");
  });

  it("register creates a `password` identity row with the password hash, not on users", async () => {
    const input = buildRegisterInput();
    await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const email = input.email.toLowerCase();

    const userRows = await testApp
      .getDb()
      .select()
      .from(users)
      .where(eq(users.email, email));
    expect(userRows.length).toBe(1);
    expect(Object.keys(userRows[0]!)).not.toContain("passwordHash");

    const identityRows = await testApp
      .getDb()
      .select()
      .from(authIdentities)
      .where(eq(authIdentities.userId, userRows[0]!.id));
    expect(identityRows.length).toBe(1);
    expect(identityRows[0]!.provider).toBe(AUTH_PROVIDER_PASSWORD);
    expect(identityRows[0]!.providerAccountId).toBe(email);
    expect(identityRows[0]!.email).toBe(email);
    expect(identityRows[0]!.passwordHash).toMatch(/^\$argon2/);
  });

  it("register maps invalid input to INVALID_INPUT", async () => {
    const { body } = await postGraphQL(testApp.app, REGISTER_MUTATION, {
      input: {
        email: "not-an-email",
        password: "short",
      },
    });
    expect(body.errors?.[0]?.extensions?.code).toBe("INVALID_INPUT");
  });

  it("register rejects normalized duplicate emails without creating extra rows", async () => {
    const input = buildRegisterInput({ email: "User@Example.COM" });
    await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const { body } = await postGraphQL(testApp.app, REGISTER_MUTATION, {
      input: { ...input, email: "user@example.com" },
    });
    expect(body.errors?.[0]?.extensions?.code).toBe("EMAIL_ALREADY_IN_USE");
    expect(body.errors?.[0]?.extensions?.path).toEqual(["email"]);

    const userRows = await testApp.getDb().select().from(users);
    expect(userRows.length).toBe(1);
    const identityRows = await testApp.getDb().select().from(authIdentities);
    expect(identityRows.length).toBe(1);
  });

  it("login succeeds and sets auth plus csrf cookies", async () => {
    const input = buildRegisterInput();
    await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    await markEmailVerified(input.email);
    const { status, body, setCookie } = await postGraphQL<{
      login: { success: boolean };
    }>(testApp.app, LOGIN_MUTATION, {
      input: { email: input.email, password: input.password },
    });
    expect(status).toBe(200);
    expectNoGraphQLErrors(body);
    expect(body.data?.login.success).toBe(true);
    expect(extractCookie(setCookie, "rs_access")).not.toBeNull();
    expect(extractCookie(setCookie, CSRF_COOKIE_NAME)).not.toBeNull();
    expect(extractCookie(setCookie, "rs_refresh")).not.toBeNull();
  });

  it("login is blocked with EMAIL_NOT_VERIFIED for an unverified user and sets no cookies", async () => {
    const input = buildRegisterInput();
    await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const { body, setCookie } = await postGraphQL<{
      login: { success: boolean };
    }>(testApp.app, LOGIN_MUTATION, {
      input: { email: input.email, password: input.password },
    });
    expect(body.errors?.[0]?.extensions?.code).toBe("EMAIL_NOT_VERIFIED");
    expect(extractCookie(setCookie, "rs_access")).toBeNull();
    expect(extractCookie(setCookie, "rs_refresh")).toBeNull();
  });

  it.each([
    {
      name: "invalid password",
      email: (input: ReturnType<typeof buildRegisterInput>) => input.email,
      password: "wrong-password-here",
    },
    {
      name: "legacy-strength invalid password",
      email: (input: ReturnType<typeof buildRegisterInput>) => input.email,
      password: "legacy",
    },
    {
      name: "unknown email",
      email: () => "nobody@example.com",
      password: "any-old-password-here",
    },
  ])("login returns INVALID_CREDENTIALS for $name", async (scenario) => {
    const input = buildRegisterInput();
    await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const { body } = await postGraphQL(testApp.app, LOGIN_MUTATION, {
      input: {
        email: scenario.email(input),
        password: scenario.password,
      },
    });
    expect(body.errors?.[0]?.extensions?.code).toBe("INVALID_CREDENTIALS");
  });

  it("login maps invalid input to INVALID_INPUT", async () => {
    const { body } = await postGraphQL(testApp.app, LOGIN_MUTATION, {
      input: {
        email: "not-an-email",
        password: "",
      },
    });
    expect(body.errors?.[0]?.extensions?.code).toBe("INVALID_INPUT");
  });

  it("me query throws UNAUTHENTICATED without an access cookie", async () => {
    const { body } = await postGraphQL<{ me: unknown }>(
      testApp.app,
      ME_QUERY,
      {},
    );
    expect(body.errors?.[0]?.extensions?.code).toBe("UNAUTHENTICATED");
  });

  it("me query returns the user with a valid access cookie", async () => {
    const input = buildRegisterInput({ firstName: "Bob", lastName: "Sled" });
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const cookie = cookieHeader(reg.setCookie);

    const { body } = await postGraphQL<{
      me: {
        email: string;
        firstName: string | null;
        lastName: string | null;
        avatar: string | null;
      } | null;
    }>(testApp.app, ME_QUERY, {}, { cookie });
    expect(body.data?.me?.email).toBe(input.email.toLowerCase());
    expect(body.data?.me?.firstName).toBe("Bob");
    expect(body.data?.me?.lastName).toBe("Sled");
    expect(body.data?.me?.avatar).toBeNull();
  });

  it("/auth/refresh rotates the refresh hash and reissues auth plus csrf cookies", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const csrfCookie = extractCookie(reg.setCookie, CSRF_COOKIE_NAME);
    const refreshCookie = extractCookie(reg.setCookie, "rs_refresh");
    expect(csrfCookie).not.toBeNull();
    expect(refreshCookie).not.toBeNull();

    const beforeRows = await testApp.getDb().select().from(authSessions);
    expect(beforeRows.length).toBe(1);
    const beforeHash = beforeRows[0]!.refreshTokenHash;
    const beforeExpires = beforeRows[0]!.expiresAt;

    const res = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: { cookie: refreshCookie! },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { success: boolean };
    expect(body.success).toBe(true);

    const setCookie = res.headers["set-cookie"];
    const setCookieList = Array.isArray(setCookie)
      ? setCookie
      : typeof setCookie === "string"
        ? [setCookie]
        : [];
    expect(extractCookie(setCookieList, "rs_access")).not.toBeNull();
    expect(extractCookie(setCookieList, CSRF_COOKIE_NAME)).not.toBeNull();
    expect(extractCookie(setCookieList, "rs_refresh")).not.toBeNull();
    expect(extractCookie(setCookieList, CSRF_COOKIE_NAME)).not.toBe(csrfCookie);

    const afterRows = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.id, beforeRows[0]!.id));
    expect(afterRows[0]!.refreshTokenHash).not.toBe(beforeHash);
    expect(afterRows[0]!.expiresAt.getTime()).toBeGreaterThanOrEqual(
      beforeExpires.getTime(),
    );
  });

  it("old refresh cookie no longer works after rotation", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const oldCookie = extractCookie(reg.setCookie, "rs_refresh")!;

    const first = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: { cookie: oldCookie },
    });
    expect(first.statusCode).toBe(200);

    const second = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: { cookie: oldCookie },
    });
    expect(second.statusCode).toBe(401);
    expect((second.json() as { error: { code: string } }).error.code).toBe(
      "UNAUTHENTICATED",
    );
  });

  it("concurrent refresh with one cookie rotates at most once", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const oldCookie = extractCookie(reg.setCookie, "rs_refresh")!;

    const [first, second] = await Promise.all([
      testApp.app.inject({
        method: "POST",
        url: "/auth/refresh",
        headers: { cookie: oldCookie },
      }),
      testApp.app.inject({
        method: "POST",
        url: "/auth/refresh",
        headers: { cookie: oldCookie },
      }),
    ]);

    const statusCodes = [first.statusCode, second.statusCode].sort();
    expect(statusCodes).toEqual([200, 401]);
  });

  it("POST /auth/refresh with no refresh cookie clears auth plus csrf cookies and returns 401", async () => {
    const res = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
    });
    expect(res.statusCode).toBe(401);
    const setCookie = res.headers["set-cookie"];
    const setCookieList = Array.isArray(setCookie)
      ? setCookie
      : typeof setCookie === "string"
        ? [setCookie]
        : [];
    const accessLine = rawCookieLine(setCookieList, "rs_access");
    const csrfLine = rawCookieLine(setCookieList, CSRF_COOKIE_NAME);
    const refreshLine = rawCookieLine(setCookieList, "rs_refresh");
    expect(accessLine).not.toBeNull();
    expect(csrfLine).not.toBeNull();
    expect(refreshLine).not.toBeNull();
    expect(isCookieCleared(accessLine!)).toBe(true);
    expect(isCookieCleared(csrfLine!)).toBe(true);
    expect(isCookieCleared(refreshLine!)).toBe(true);
  });

  it("POST /auth/refresh stays origin-checked even though it is csrf-exempt", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });

    const res = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: {
        cookie: extractCookie(reg.setCookie, "rs_refresh")!,
        origin: "http://evil.example",
      },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: { code: "FORBIDDEN", message: "Origin not allowed" },
    });
  });

  it("logout mutation clears auth plus csrf cookies and revokes the session", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const cookie = cookieHeader(reg.setCookie);

    const { body, setCookie: logoutSetCookie } = await postGraphQL<{
      logout: { success: boolean };
    }>(testApp.app, LOGOUT_MUTATION, {}, { cookie });
    expectNoGraphQLErrors(body);
    expect(body.data?.logout.success).toBe(true);

    const accessLine = rawCookieLine(logoutSetCookie, "rs_access");
    const csrfLine = rawCookieLine(logoutSetCookie, CSRF_COOKIE_NAME);
    const refreshLine = rawCookieLine(logoutSetCookie, "rs_refresh");
    expect(accessLine).not.toBeNull();
    expect(csrfLine).not.toBeNull();
    expect(refreshLine).not.toBeNull();
    expect(isCookieCleared(accessLine!)).toBe(true);
    expect(isCookieCleared(csrfLine!)).toBe(true);
    expect(isCookieCleared(refreshLine!)).toBe(true);

    const sessions = await testApp.getDb().select().from(authSessions);
    expect(sessions.length).toBe(1);
    expect(sessions[0]!.revokedAt).not.toBeNull();

    const refresh = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: { cookie: extractCookie(reg.setCookie, "rs_refresh")! },
    });
    expect(refresh.statusCode).toBe(401);
  });

  it("logout mutation is idempotent without any cookies", async () => {
    const { body } = await postGraphQL<{ logout: { success: boolean } }>(
      testApp.app,
      LOGOUT_MUTATION,
      {},
    );
    expectNoGraphQLErrors(body);
    expect(body.data?.logout.success).toBe(true);
  });

  it("POST /auth/logout stays origin-checked even though it is csrf-exempt", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const cookie = cookieHeader(reg.setCookie);

    const res = await testApp.app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: {
        cookie,
        origin: "http://evil.example",
      },
    });

    expect(res.statusCode).toBe(403);
    expect(res.json()).toEqual({
      error: { code: "FORBIDDEN", message: "Origin not allowed" },
    });
  });

  it("POST /auth/logout clears auth plus csrf cookies and revokes the session", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });
    const cookie = cookieHeader(reg.setCookie);

    const res = await testApp.app.inject({
      method: "POST",
      url: "/auth/logout",
      headers: { cookie },
    });
    expect(res.statusCode).toBe(200);
    expect((res.json() as { success: boolean }).success).toBe(true);

    const setCookie = res.headers["set-cookie"];
    const setCookieList = Array.isArray(setCookie)
      ? setCookie
      : typeof setCookie === "string"
        ? [setCookie]
        : [];
    const accessLine = rawCookieLine(setCookieList, "rs_access");
    const csrfLine = rawCookieLine(setCookieList, CSRF_COOKIE_NAME);
    const refreshLine = rawCookieLine(setCookieList, "rs_refresh");
    expect(accessLine).not.toBeNull();
    expect(csrfLine).not.toBeNull();
    expect(refreshLine).not.toBeNull();
    expect(isCookieCleared(accessLine!)).toBe(true);
    expect(isCookieCleared(csrfLine!)).toBe(true);
    expect(isCookieCleared(refreshLine!)).toBe(true);

    const sessions = await testApp.getDb().select().from(authSessions);
    expect(sessions[0]?.revokedAt).not.toBeNull();
  });

  it("logout mutation with an expired access cookie still revokes the session", async () => {
    const input = buildRegisterInput();
    const reg = await postGraphQL(testApp.app, REGISTER_MUTATION, { input });

    const sessionRow = (await testApp.getDb().select().from(authSessions))[0]!;
    expect(sessionRow.revokedAt).toBeNull();

    // Sign an access token that's already expired.
    const { token: expiredAccess } = await signAccessToken({
      userId: sessionRow.userId,
      sessionId: sessionRow.id,
      secret: env.TOKEN_SECRET,
      ttlSeconds: -1,
    });

    const { body } = await postGraphQL<{ logout: { success: boolean } }>(
      testApp.app,
      LOGOUT_MUTATION,
      {},
      { cookie: `rs_access=${expiredAccess}` },
    );
    expectNoGraphQLErrors(body);
    expect(body.data?.logout.success).toBe(true);

    const after = (
      await testApp
        .getDb()
        .select()
        .from(authSessions)
        .where(eq(authSessions.id, sessionRow.id))
    )[0]!;
    expect(after.revokedAt).not.toBeNull();

    // The original refresh cookie should now fail.
    const refreshCookie = extractCookie(reg.setCookie, "rs_refresh")!;
    const refresh = await testApp.app.inject({
      method: "POST",
      url: "/auth/refresh",
      headers: { cookie: refreshCookie },
    });
    expect(refresh.statusCode).toBe(401);
  });
});

const normalizeSetCookie = (value: string | string[] | undefined): string[] => {
  if (Array.isArray(value)) return value;
  if (typeof value === "string") return [value];
  return [];
};
