import {
  authIdentities,
  authSessions,
  passwordResets,
  users,
} from "@runsheet/database";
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
import { beforeEach, expect, it, vi } from "vitest";
import { env } from "@/app/config";
import * as passwordHelpers from "@/modules/auth/helpers/password";
import { hashPasswordResetToken } from "@/modules/auth/helpers/password-reset-token";
import { signAccessToken } from "@/modules/auth/helpers/tokens";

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

const REQUEST_PASSWORD_RESET_MUTATION = /* GraphQL */ `
  mutation RequestPasswordReset($input: RequestPasswordResetInput!) {
    requestPasswordReset(input: $input) { success }
  }
`;

const RESET_PASSWORD_MUTATION = /* GraphQL */ `
  mutation ResetPassword($input: ResetPasswordInput!) {
    resetPassword(input: $input) { success }
  }
`;

const CHANGE_PASSWORD_MUTATION = /* GraphQL */ `
  mutation ChangePassword($input: ChangePasswordInput!) {
    changePassword(input: $input) { success }
  }
`;

const extractCookieHeader = (setCookie: string[]): string =>
  setCookie
    .map((line) => line.split(";")[0])
    .filter(Boolean)
    .join("; ");

const registerUser = async (
  testApp: TestApp,
  overrides: Partial<ReturnType<typeof buildRegisterInput>> = {},
) => {
  const input = buildRegisterInput(overrides);
  const res = await injectGraphQL<{ register: { success: boolean } }>({
    app: testApp.app,
    query: REGISTER_MUTATION,
    variables: { input },
  });
  expectNoGraphQLErrors(res.body);
  await markEmailVerified(testApp, input.email);
  return { input, cookie: extractCookieHeader(res.setCookie) };
};

const loginUser = async (
  app: TestApp["app"],
  input: { email: string; password: string },
) => {
  const res = await injectGraphQL<{ login: { success: boolean } }>({
    app,
    query: LOGIN_MUTATION,
    variables: { input: { email: input.email, password: input.password } },
  });
  expectNoGraphQLErrors(res.body);
  return extractCookieHeader(res.setCookie);
};

describeWithTestApp("password reset and change", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("requestPasswordReset creates one active reset, supersedes prior rows, and enqueues email for known password identities", async () => {
    const { input } = await registerUser(testApp, {
      email: "ResetMe@example.com",
    });
    const [user] = await testApp
      .getDb()
      .select()
      .from(users)
      .where(eq(users.email, input.email.toLowerCase()));
    expect(user).toBeTruthy();

    await testApp
      .getDb()
      .insert(passwordResets)
      .values({
        userId: user!.id,
        tokenHash: hashPasswordResetToken("old-token"),
        ipAddress: "203.0.113.20",
        expiresAt: new Date(Date.now() + 60_000),
      });

    const body = await postGraphQL<{
      requestPasswordReset: { success: boolean };
    }>({
      app: testApp.app,
      query: REQUEST_PASSWORD_RESET_MUTATION,
      variables: { input: { email: " resetme@EXAMPLE.com " } },
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.requestPasswordReset.success).toBe(true);

    const rows = await testApp.getDb().select().from(passwordResets);
    expect(rows).toHaveLength(2);
    expect(rows.filter((row) => row.supersededAt === null)).toHaveLength(1);
    expect(rows.some((row) => row.supersededAt !== null)).toBe(true);
    expect(rows.every((row) => row.ipAddress !== null)).toBe(true);

    // Registration also enqueues a verification email, so isolate the
    // password-reset email rather than asserting on the whole outbox.
    const outboxRows = await testApp.repos.emailOutbox.listAll();
    const resetEmails = outboxRows.filter(
      (row) => row.templateKey === "system.forgot_password.v1",
    );
    expect(resetEmails).toHaveLength(1);
  });

  it("requestPasswordReset returns success and sends no email for unknown emails", async () => {
    const body = await postGraphQL<{
      requestPasswordReset: { success: boolean };
    }>({
      app: testApp.app,
      query: REQUEST_PASSWORD_RESET_MUTATION,
      variables: { input: { email: "unknown@example.com" } },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.requestPasswordReset.success).toBe(true);
    expect(await testApp.getDb().select().from(passwordResets)).toHaveLength(0);
    expect(await testApp.repos.emailOutbox.listAll()).toHaveLength(0);
  });

  it("requestPasswordReset performs argon2 timing-equalization on the unknown-account path", async () => {
    const equalizeSpy = vi.spyOn(passwordHelpers, "equalizePasswordTiming");

    const body = await postGraphQL<{
      requestPasswordReset: { success: boolean };
    }>({
      app: testApp.app,
      query: REQUEST_PASSWORD_RESET_MUTATION,
      variables: { input: { email: "no-such-account@example.com" } },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.requestPasswordReset.success).toBe(true);
    // The dummy argon2 work runs so unknown-account latency matches the
    // known-account path, defeating the enumeration timing side-channel.
    expect(equalizeSpy).toHaveBeenCalledTimes(1);

    equalizeSpy.mockRestore();
  });

  it("resetPassword updates the password, marks the token used, and revokes every session", async () => {
    const { input } = await registerUser(testApp);
    await loginUser(testApp.app, input);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    expect(identity).toBeTruthy();
    const rawToken = "valid-reset-token-123456";
    const tokenHash = hashPasswordResetToken(rawToken);
    await testApp
      .getDb()
      .insert(passwordResets)
      .values({
        userId: identity!.user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60_000),
      });

    const body = await postGraphQL<{ resetPassword: { success: boolean } }>({
      app: testApp.app,
      query: RESET_PASSWORD_MUTATION,
      variables: {
        input: { token: rawToken, newPassword: "NewPassword123" },
      },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.resetPassword.success).toBe(true);
    const [resetRow] = await testApp
      .getDb()
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.tokenHash, tokenHash));
    expect(resetRow?.consumedAt).not.toBeNull();

    const [updatedIdentity] = await testApp
      .getDb()
      .select()
      .from(authIdentities)
      .where(eq(authIdentities.userId, identity!.user.id));
    expect(
      await passwordHelpers.verifyPassword(
        updatedIdentity!.passwordHash!,
        "NewPassword123",
      ),
    ).toBe(true);

    const sessions = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userId, identity!.user.id));
    expect(sessions.length).toBeGreaterThanOrEqual(2);
    expect(sessions.every((session) => session.revokedAt !== null)).toBe(true);
  });

  it.each([
    ["missing", "M".repeat(24)],
    ["too-long", "L".repeat(25)],
    ["expired", "E".repeat(24)],
    ["used", "U".repeat(24)],
    ["superseded", "S".repeat(24)],
  ])("resetPassword rejects %s tokens with a generic invalid-link error", async (_case, rawToken) => {
    const { input } = await registerUser(testApp);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    if (_case !== "missing") {
      await testApp
        .getDb()
        .insert(passwordResets)
        .values({
          userId: identity!.user.id,
          tokenHash: hashPasswordResetToken(rawToken),
          expiresAt:
            _case === "expired"
              ? new Date(Date.now() - 1_000)
              : new Date(Date.now() + 60_000),
          consumedAt: _case === "used" ? new Date() : null,
          supersededAt: _case === "superseded" ? new Date() : null,
        });
    }

    const body = await postGraphQL<{ resetPassword: { success: boolean } }>({
      app: testApp.app,
      query: RESET_PASSWORD_MUTATION,
      variables: {
        input: { token: rawToken, newPassword: "NewPassword123" },
      },
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("resetPassword rejects weak passwords without consuming the token", async () => {
    const { input } = await registerUser(testApp);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    const rawToken = "W".repeat(24);
    const tokenHash = hashPasswordResetToken(rawToken);
    await testApp
      .getDb()
      .insert(passwordResets)
      .values({
        userId: identity!.user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60_000),
      });

    const body = await postGraphQL<{ resetPassword: { success: boolean } }>({
      app: testApp.app,
      query: RESET_PASSWORD_MUTATION,
      variables: { input: { token: rawToken, newPassword: "abcdefgh" } },
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
    const [resetRow] = await testApp
      .getDb()
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.tokenHash, tokenHash));
    expect(resetRow?.consumedAt).toBeNull();
  });

  it("resetPassword rejects an identical new password and leaves the token unconsumed", async () => {
    const { input } = await registerUser(testApp);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    const rawToken = "I".repeat(24);
    const tokenHash = hashPasswordResetToken(rawToken);
    await testApp
      .getDb()
      .insert(passwordResets)
      .values({
        userId: identity!.user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60_000),
      });

    const body = await postGraphQL<{ resetPassword: { success: boolean } }>({
      app: testApp.app,
      query: RESET_PASSWORD_MUTATION,
      // Reusing the current password must be rejected before the token is spent.
      variables: { input: { token: rawToken, newPassword: input.password } },
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
    const [resetRow] = await testApp
      .getDb()
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.tokenHash, tokenHash));
    expect(resetRow?.consumedAt).toBeNull();
  });

  it("resetPassword rejects when the password identity is missing and rolls back the token", async () => {
    const { input } = await registerUser(testApp);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    const userId = identity!.user.id;
    const rawToken = "N".repeat(24);
    const tokenHash = hashPasswordResetToken(rawToken);
    await testApp
      .getDb()
      .insert(passwordResets)
      .values({ userId, tokenHash, expiresAt: new Date(Date.now() + 60_000) });
    // Remove the password identity: a valid token now points at a user with
    // nothing to update, exercising the defensive identity guard.
    await testApp
      .getDb()
      .delete(authIdentities)
      .where(eq(authIdentities.userId, userId));

    const body = await postGraphQL<{ resetPassword: { success: boolean } }>({
      app: testApp.app,
      query: RESET_PASSWORD_MUTATION,
      variables: {
        input: { token: rawToken, newPassword: "NewPassword123" },
      },
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
    const [resetRow] = await testApp
      .getDb()
      .select()
      .from(passwordResets)
      .where(eq(passwordResets.tokenHash, tokenHash));
    expect(resetRow?.consumedAt).toBeNull();
  });

  it("changePassword updates the password and revokes other sessions while keeping the current session", async () => {
    const { input, cookie } = await registerUser(testApp);
    await loginUser(testApp.app, input);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    const currentSession = (
      await testApp
        .getDb()
        .select()
        .from(authSessions)
        .where(eq(authSessions.userId, identity!.user.id))
    )[0]!;

    const body = await postGraphQL<{ changePassword: { success: boolean } }>({
      app: testApp.app,
      query: CHANGE_PASSWORD_MUTATION,
      variables: {
        input: {
          currentPassword: input.password,
          newPassword: "ChangedPassword123",
        },
      },
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.changePassword.success).toBe(true);

    const [updatedIdentity] = await testApp
      .getDb()
      .select()
      .from(authIdentities)
      .where(eq(authIdentities.userId, identity!.user.id));
    expect(
      await passwordHelpers.verifyPassword(
        updatedIdentity!.passwordHash!,
        "ChangedPassword123",
      ),
    ).toBe(true);

    const sessions = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userId, identity!.user.id));
    expect(
      sessions.find((session) => session.id === currentSession.id)?.revokedAt,
    ).toBeNull();
    expect(
      sessions
        .filter((session) => session.id !== currentSession.id)
        .every((session) => session.revokedAt !== null),
    ).toBe(true);
  });

  it("changePassword rejects the removed signOutOtherSessions field", async () => {
    const { input, cookie } = await registerUser(testApp);
    await loginUser(testApp.app, input);
    const body = await postGraphQL<{ changePassword: { success: boolean } }>({
      app: testApp.app,
      query: CHANGE_PASSWORD_MUTATION,
      variables: {
        input: {
          currentPassword: input.password,
          newPassword: "ChangedPassword123",
          signOutOtherSessions: false,
        },
      },
      headers: { cookie },
    });

    // The toggle was removed from the schema; sending it is a GraphQL validation
    // error, proving the field no longer exists on ChangePasswordInput.
    expect(body.errors?.length ?? 0).toBeGreaterThan(0);
  });

  it("changePassword always revokes other sessions while keeping the current one", async () => {
    const { input, cookie } = await registerUser(testApp);
    await loginUser(testApp.app, input);
    const body = await postGraphQL<{ changePassword: { success: boolean } }>({
      app: testApp.app,
      query: CHANGE_PASSWORD_MUTATION,
      variables: {
        input: {
          currentPassword: input.password,
          newPassword: "ChangedPassword123",
        },
      },
      headers: { cookie },
    });

    expectNoGraphQLErrors(body);
    const identity =
      await testApp.repos.authIdentities.findPasswordIdentityByEmail(
        input.email.toLowerCase(),
      );
    const sessions = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(eq(authSessions.userId, identity!.user.id));
    expect(
      sessions.filter((session) => session.revokedAt === null),
    ).toHaveLength(1);
  });

  it("changePassword rejects an incorrect current password", async () => {
    const { cookie } = await registerUser(testApp);

    const body = await postGraphQL<{ changePassword: { success: boolean } }>({
      app: testApp.app,
      query: CHANGE_PASSWORD_MUTATION,
      variables: {
        input: {
          currentPassword: "wrong-password",
          newPassword: "ChangedPassword123",
        },
      },
      headers: { cookie },
    });

    expectGraphQLErrorCode(body, "INVALID_CREDENTIALS");
  });

  it("changePassword rejects users without a password identity", async () => {
    const [user] = await testApp
      .getDb()
      .insert(users)
      .values({ email: "oauth@example.com" })
      .returning();
    await testApp.getDb().insert(authIdentities).values({
      userId: user!.id,
      provider: "google",
      providerAccountId: "google-subject",
      email: user!.email,
    });
    const [session] = await testApp
      .getDb()
      .insert(authSessions)
      .values({
        userId: user!.id,
        refreshTokenHash: "test-refresh-hash",
        expiresAt: new Date(Date.now() + 60_000),
      })
      .returning();
    const { token } = await signAccessToken({
      userId: user!.id,
      sessionId: session!.id,
      secret: env.TOKEN_SECRET,
      ttlSeconds: 60,
    });

    const body = await postGraphQL<{ changePassword: { success: boolean } }>({
      app: testApp.app,
      query: CHANGE_PASSWORD_MUTATION,
      variables: {
        input: {
          currentPassword: "anything",
          newPassword: "ChangedPassword123",
        },
      },
      headers: { cookie: `rs_access=${token}` },
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });
});
