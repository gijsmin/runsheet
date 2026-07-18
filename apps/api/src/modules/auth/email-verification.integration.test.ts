import { activityLog, emailVerifications, users } from "@runsheet/database";
import { buildRegisterInput } from "@test/factories";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  injectGraphQL,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { hashEmailVerificationToken } from "@/modules/auth/helpers/email-verification-token";

const REGISTER_MUTATION = /* GraphQL */ `
  mutation Register($input: RegisterInput!) {
    register(input: $input) { success }
  }
`;

const REQUEST_EMAIL_VERIFICATION_MUTATION = /* GraphQL */ `
  mutation RequestEmailVerification {
    requestEmailVerification { success }
  }
`;

const VERIFY_EMAIL_MUTATION = /* GraphQL */ `
  mutation VerifyEmail($token: String!) {
    verifyEmail(token: $token) {
      success
      user {
        id
        email
        emailVerifiedAt
      }
    }
  }
`;

const VALID_TOKEN = "A".repeat(24);
const SECOND_VALID_TOKEN = "B".repeat(24);

const extractCookieHeader = (setCookie: string[]): string =>
  setCookie
    .map((line) => line.split(";")[0])
    .filter(Boolean)
    .join("; ");

const registerUser = async (
  app: TestApp["app"],
  overrides: Partial<ReturnType<typeof buildRegisterInput>> = {},
) => {
  const input = buildRegisterInput(overrides);
  const res = await injectGraphQL<{ register: { success: boolean } }>({
    app,
    query: REGISTER_MUTATION,
    variables: { input },
  });
  expectNoGraphQLErrors(res.body);
  return { input, cookie: extractCookieHeader(res.setCookie) };
};

describeWithTestApp("email verification", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("register auto-sends a verification email without marking the user verified", async () => {
    const { input } = await registerUser(testApp.app, {
      email: "VerifyMe@example.com",
    });

    const [user] = await testApp
      .getDb()
      .select()
      .from(users)
      .where(eq(users.email, input.email.toLowerCase()));
    expect(user?.emailVerifiedAt).toBeNull();

    const rows = await testApp.getDb().select().from(emailVerifications);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.email).toBe(input.email.toLowerCase());
    expect(rows[0]?.consumedAt).toBeNull();
    expect(rows[0]?.supersededAt).toBeNull();

    const outboxRows = await testApp.repos.emailOutbox.listAll();
    expect(outboxRows).toHaveLength(1);
    expect(outboxRows[0]?.templateKey).toBe("system.email_verification.v1");
  });

  it("requestEmailVerification supersedes the prior active token and enqueues another email", async () => {
    const { cookie } = await registerUser(testApp.app);

    const body = await postGraphQL<{
      requestEmailVerification: { success: boolean };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_VERIFICATION_MUTATION,
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.requestEmailVerification.success).toBe(true);

    const rows = await testApp.getDb().select().from(emailVerifications);
    expect(rows).toHaveLength(2);
    expect(
      rows.filter(
        (row) => row.consumedAt === null && row.supersededAt === null,
      ),
    ).toHaveLength(1);
    expect(rows.some((row) => row.supersededAt !== null)).toBe(true);

    const outboxRows = await testApp.repos.emailOutbox.listAll();
    expect(outboxRows.map((row) => row.templateKey)).toEqual([
      "system.email_verification.v1",
      "system.email_verification.v1",
    ]);
  });

  it("requestEmailVerification rate-limits the per-user hourly quota", async () => {
    // Only manual resends carry an ipAddress and count toward the per-user
    // 5/hour cap (registration's row has a null IP), so the sixth resend is
    // rejected. Each call lands on a fresh synthetic IP, isolating the per-user
    // limit from the per-IP limit.
    const { cookie } = await registerUser(testApp.app);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const ok = await postGraphQL<{
        requestEmailVerification: { success: boolean };
      }>({
        app: testApp.app,
        query: REQUEST_EMAIL_VERIFICATION_MUTATION,
        headers: { cookie },
      });
      expectNoGraphQLErrors(ok);
    }

    const limited = await postGraphQL<{
      requestEmailVerification: { success: boolean };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_VERIFICATION_MUTATION,
      headers: { cookie },
    });
    expectGraphQLErrorCode(limited, "RATE_LIMITED");
  });

  it("requestEmailVerification is a no-op for already verified users", async () => {
    const { input, cookie } = await registerUser(testApp.app);
    await testApp
      .getDb()
      .update(users)
      .set({ emailVerifiedAt: new Date() })
      .where(eq(users.email, input.email.toLowerCase()));
    const beforeRows = await testApp.getDb().select().from(emailVerifications);
    const beforeOutbox = await testApp.repos.emailOutbox.listAll();

    const body = await postGraphQL<{
      requestEmailVerification: { success: boolean };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_VERIFICATION_MUTATION,
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.requestEmailVerification.success).toBe(true);
    expect(
      await testApp.getDb().select().from(emailVerifications),
    ).toHaveLength(beforeRows.length);
    expect(await testApp.repos.emailOutbox.listAll()).toHaveLength(
      beforeOutbox.length,
    );
  });

  it("valid anonymous verification consumes the token, marks the email verified, and returns no user", async () => {
    const { input } = await registerUser(testApp.app);
    const user = await resetActiveTokenForUser(input.email, VALID_TOKEN);

    const body = await postGraphQL<{
      verifyEmail: {
        success: boolean;
        user: null;
      };
    }>({
      app: testApp.app,
      query: VERIFY_EMAIL_MUTATION,
      variables: { token: VALID_TOKEN },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.verifyEmail).toEqual({
      success: true,
      user: null,
    });
    const [updated] = await testApp
      .getDb()
      .select()
      .from(users)
      .where(eq(users.id, user.id));
    expect(updated?.emailVerifiedAt).not.toBeNull();
    const [row] = await testApp
      .getDb()
      .select()
      .from(emailVerifications)
      .where(
        eq(
          emailVerifications.tokenHash,
          hashEmailVerificationToken(VALID_TOKEN),
        ),
      );
    expect(row?.consumedAt).not.toBeNull();
    expect(await testApp.getDb().select().from(activityLog)).toHaveLength(0);
  });

  it("valid signed-in matching verification returns the refreshed user", async () => {
    const { input, cookie } = await registerUser(testApp.app);
    const user = await resetActiveTokenForUser(input.email, VALID_TOKEN);

    const body = await postGraphQL<{
      verifyEmail: {
        success: boolean;
        user: { id: string; emailVerifiedAt: string | null } | null;
      };
    }>({
      app: testApp.app,
      query: VERIFY_EMAIL_MUTATION,
      variables: { token: VALID_TOKEN },
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.verifyEmail.success).toBe(true);
    expect(body.data?.verifyEmail.user?.id).toBe(user.id);
    expect(body.data?.verifyEmail.user?.emailVerifiedAt).not.toBeNull();
  });

  it("valid signed-in different-user verification returns no user", async () => {
    const { input } = await registerUser(testApp.app, {
      email: "target@example.com",
    });
    await resetActiveTokenForUser(input.email, VALID_TOKEN);
    const { cookie } = await registerUser(testApp.app, {
      email: "other@example.com",
    });

    const body = await postGraphQL<{
      verifyEmail: {
        success: boolean;
        user: null;
      };
    }>({
      app: testApp.app,
      query: VERIFY_EMAIL_MUTATION,
      variables: { token: VALID_TOKEN },
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.verifyEmail).toEqual({
      success: true,
      user: null,
    });
  });

  it("valid token for an already verified email consumes without changing the timestamp", async () => {
    const { input, cookie } = await registerUser(testApp.app);
    const user = await resetActiveTokenForUser(input.email, VALID_TOKEN);
    const verifiedAt = new Date("2026-05-19T12:00:00.000Z");
    await testApp
      .getDb()
      .update(users)
      .set({ emailVerifiedAt: verifiedAt })
      .where(eq(users.id, user.id));

    const body = await postGraphQL<{
      verifyEmail: {
        success: boolean;
        user: { id: string; emailVerifiedAt: string | null } | null;
      };
    }>({
      app: testApp.app,
      query: VERIFY_EMAIL_MUTATION,
      variables: { token: VALID_TOKEN },
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.verifyEmail.success).toBe(true);
    expect(body.data?.verifyEmail.user?.emailVerifiedAt).toBe(
      verifiedAt.toISOString(),
    );

    const [row] = await testApp
      .getDb()
      .select()
      .from(emailVerifications)
      .where(
        eq(
          emailVerifications.tokenHash,
          hashEmailVerificationToken(VALID_TOKEN),
        ),
      );
    expect(row?.consumedAt).not.toBeNull();
  });

  it.each([
    ["malformed", "not-a-token"],
    ["too-long", "C".repeat(25)],
    ["nonexistent", SECOND_VALID_TOKEN],
  ])(
    "verifyEmail rejects %s links with generic invalid input",
    async (_case, token) => {
      const body = await postGraphQL<{ verifyEmail: { success: boolean } }>({
        app: testApp.app,
        query: VERIFY_EMAIL_MUTATION,
        variables: { token },
      });

      expectGraphQLErrorCode(body, "INVALID_INPUT");
    },
  );

  it.each([
    ["expired", { expiresAt: new Date(Date.now() - 1_000) }],
    ["consumed", { consumedAt: new Date() }],
    ["superseded", { supersededAt: new Date() }],
    ["email mismatch", { email: "old@example.com" }],
  ])(
    "verifyEmail rejects %s tokens with generic invalid input",
    async (_case, patch) => {
      const { input } = await registerUser(testApp.app);
      const user = await resetActiveTokenForUser(input.email, VALID_TOKEN);
      // Patch only the active row. Registration leaves a superseded verification
      // row, and a superseded row cannot also be marked consumed (DB check
      // constraint), so a userId-only update would violate it for the "consumed"
      // case.
      await testApp
        .getDb()
        .update(emailVerifications)
        .set(patch)
        .where(
          and(
            eq(emailVerifications.userId, user.id),
            isNull(emailVerifications.supersededAt),
          ),
        );

      const body = await postGraphQL<{ verifyEmail: { success: boolean } }>({
        app: testApp.app,
        query: VERIFY_EMAIL_MUTATION,
        variables: { token: VALID_TOKEN },
      });

      expectGraphQLErrorCode(body, "INVALID_INPUT");
    },
  );

  it("re-clicking a consumed link returns the generic invalid-link behavior", async () => {
    const { input } = await registerUser(testApp.app);
    await resetActiveTokenForUser(input.email, VALID_TOKEN);

    const first = await postGraphQL<{ verifyEmail: { success: boolean } }>({
      app: testApp.app,
      query: VERIFY_EMAIL_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectNoGraphQLErrors(first);

    const second = await postGraphQL<{ verifyEmail: { success: boolean } }>({
      app: testApp.app,
      query: VERIFY_EMAIL_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectGraphQLErrorCode(second, "INVALID_INPUT");
  });

  const resetActiveTokenForUser = async (email: string, rawToken: string) => {
    const normalizedEmail = email.toLowerCase();
    const [user] = await testApp
      .getDb()
      .select()
      .from(users)
      .where(eq(users.email, normalizedEmail));
    if (!user) throw new Error("Expected registered user");

    await testApp.repos.emailVerifications.supersedeActiveForUser({
      userId: user.id,
      supersededAt: new Date(),
    });
    await testApp.repos.emailVerifications.create({
      userId: user.id,
      tokenHash: hashEmailVerificationToken(rawToken),
      email: normalizedEmail,
      expiresAt: new Date(Date.now() + 60_000),
      ipAddress: "127.0.0.1",
      userAgent: "test-agent",
    });
    return user;
  };
});
