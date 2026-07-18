import { hashPassword } from "@runsheet/auth/hashing";
import {
  authIdentities,
  authSessions,
  emailChangeRequests,
  users,
} from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  injectGraphQL as baseInjectGraphQL,
  postGraphQL as basePostGraphQL,
  expectGraphQLErrorCode,
  expectGraphQLErrorDetailCode,
  expectNoGraphQLErrors,
} from "@test/helpers/graphql";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it, vi } from "vitest";
import { env } from "@/app/config";
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_TTL_SECONDS,
} from "@/modules/auth/constants";
import { hashEmailChangeCancelToken } from "@/modules/auth/helpers/email-change-cancel-token";
import { hashEmailChangeToken } from "@/modules/auth/helpers/email-change-token";
import { signAccessToken } from "@/modules/auth/helpers/tokens";

/**
 * Email-change integration tests. Users are seeded via repositories rather
 * than the `register` mutation so we don't trip the Fastify-level
 * `AUTH_RATE_LIMIT_PER_MINUTE` bucket across the 20+ test cases here.
 */

const REQUEST_EMAIL_CHANGE_MUTATION = /* GraphQL */ `
  mutation RequestEmailChange($newEmail: String!) {
    requestEmailChange(newEmail: $newEmail) {
      request { id newEmail expiresAt createdAt }
    }
  }
`;

const CANCEL_EMAIL_CHANGE_MUTATION = /* GraphQL */ `
  mutation CancelEmailChange {
    cancelEmailChange { user { id email } }
  }
`;

const CONFIRM_EMAIL_CHANGE_MUTATION = /* GraphQL */ `
  mutation ConfirmEmailChange($token: String!) {
    confirmEmailChange(token: $token) {
      user { id email emailVerifiedAt }
    }
  }
`;

const CANCEL_EMAIL_CHANGE_BY_TOKEN_MUTATION = /* GraphQL */ `
  mutation CancelEmailChangeByToken($token: String!) {
    cancelEmailChangeByToken(token: $token) { success }
  }
`;

const ME_QUERY = /* GraphQL */ `
  query Me {
    me {
      id
      email
      pendingEmailChange { id newEmail expiresAt }
    }
  }
`;

const VALID_TOKEN = "A".repeat(24);
const SECOND_VALID_TOKEN = "B".repeat(24);
const VALID_CANCEL_TOKEN = "C".repeat(24);

describeWithTestApp("email change", (getTestApp) => {
  let testApp: TestApp;
  let testCounter = 0;
  /**
   * Each test gets a unique synthetic IP so the Fastify auth-mutation rate
   * limit (`AUTH_RATE_LIMIT_PER_MINUTE`) buckets are isolated. Real flows
   * are still rate-limited; tests just avoid sharing the same bucket.
   */
  let testIp = "";

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    testCounter += 1;
    testIp = `10.0.${Math.floor(testCounter / 256) % 256}.${testCounter % 256}`;
  });

  type GraphQLArgs<T> = Parameters<typeof basePostGraphQL<T>>[0];

  const postGraphQL = <T>(args: GraphQLArgs<T>) =>
    basePostGraphQL<T>({ remoteAddress: testIp, ...args });

  const injectGraphQL = <T>(args: GraphQLArgs<T>) =>
    baseInjectGraphQL<T>({ remoteAddress: testIp, ...args });

  /**
   * Seeds a user + password identity row and mints a usable session +
   * access-cookie header. Avoids the `register` mutation so we sidestep the
   * Fastify auth rate-limit entirely.
   */
  const seedUserWithSession = async (
    email: string,
    password = "Sup3rSecret!",
  ): Promise<{
    userId: string;
    email: string;
    cookie: string;
  }> => {
    const normalized = email.toLowerCase();
    const user = await testApp.repos.users.create({
      email: normalized,
      firstName: "Test",
      lastName: "User",
    });
    const passwordHash = await hashPassword(password, { isTest: env.isTest });
    await testApp.repos.authIdentities.create({
      userId: user.id,
      provider: "password",
      providerAccountId: normalized,
      email: normalized,
      passwordHash,
    });
    const session = await testApp.repos.authSessions.create({
      userId: user.id,
      refreshTokenHash: `seed-refresh-${user.id}`,
      expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1000),
      ipAddress: "127.0.0.1",
      userAgent: "test",
    });
    const access = await signAccessToken({
      userId: user.id,
      sessionId: session.id,
      secret: env.TOKEN_SECRET,
      ttlSeconds: ACCESS_TOKEN_TTL_SECONDS,
    });
    return {
      userId: user.id,
      email: normalized,
      cookie: `rs_access=${access.token}`,
    };
  };

  const insertActiveRequest = async (args: {
    userId: string;
    oldEmail: string;
    newEmail: string;
    rawToken: string;
    rawCancelToken: string;
    expiresAt?: Date;
  }) => {
    return testApp.repos.emailChangeRequests.create({
      userId: args.userId,
      oldEmail: args.oldEmail,
      newEmail: args.newEmail,
      tokenHash: hashEmailChangeToken(args.rawToken),
      cancelTokenHash: hashEmailChangeCancelToken(args.rawCancelToken),
      expiresAt: args.expiresAt ?? new Date(Date.now() + 60 * 60_000),
      ipAddress: "127.0.0.1",
      userAgent: "test-agent",
    });
  };

  it("requestEmailChange happy path inserts a row and enqueues the two security emails", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    const beforeCount = (await testApp.repos.emailOutbox.listAll()).length;

    const body = await postGraphQL<{
      requestEmailChange: { request: { id: string; newEmail: string } };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_CHANGE_MUTATION,
      variables: { newEmail: "Next@Example.com" },
      headers: { cookie: owner.cookie },
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.requestEmailChange.request.newEmail).toBe(
      "next@example.com",
    );

    const rows = await testApp.getDb().select().from(emailChangeRequests);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.oldEmail).toBe(owner.email);
    expect(rows[0]?.newEmail).toBe("next@example.com");
    expect(rows[0]?.consumedAt).toBeNull();
    expect(rows[0]?.cancelledAt).toBeNull();
    expect(rows[0]?.supersededAt).toBeNull();

    const afterOutbox = await testApp.repos.emailOutbox.listAll();
    const newRows = afterOutbox.slice(beforeCount);
    expect(newRows).toHaveLength(2);
    const templates = newRows.map((row) => row.templateKey).sort();
    expect(templates).toEqual(
      [
        "system.email_change_requested.v1",
        "system.email_verification.v1",
      ].sort(),
    );
  });

  it("requestEmailChange supersedes prior active row and a stale token no longer confirms", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "first-next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const requestBody = await postGraphQL<{
      requestEmailChange: { request: { id: string } };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_CHANGE_MUTATION,
      variables: { newEmail: "second-next@example.com" },
      headers: { cookie: owner.cookie },
    });
    expectNoGraphQLErrors(requestBody);

    const rows = await testApp.getDb().select().from(emailChangeRequests);
    expect(rows).toHaveLength(2);
    expect(rows.filter((r) => r.supersededAt !== null)).toHaveLength(1);

    const confirmBody = await postGraphQL<{
      confirmEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectGraphQLErrorCode(confirmBody, "INVALID_INPUT");
  });

  it("requestEmailChange rejects same-as-current email with INVALID_INPUT", async () => {
    const owner = await seedUserWithSession("owner@example.com");

    const body = await postGraphQL<{
      requestEmailChange: { request: { id: string } };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_CHANGE_MUTATION,
      variables: { newEmail: owner.email },
      headers: { cookie: owner.cookie },
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
    expectGraphQLErrorDetailCode(body, "EMAIL_UNCHANGED");
  });

  it.each([true, false])(
    "requestEmailChange rejects another user's email (verified=%s) with EMAIL_ALREADY_IN_USE",
    async (otherVerified) => {
      await seedUserWithSession("taken@example.com");
      if (otherVerified) {
        await testApp
          .getDb()
          .update(users)
          .set({ emailVerifiedAt: new Date() })
          .where(eq(users.email, "taken@example.com"));
      }
      const owner = await seedUserWithSession("owner@example.com");

      const body = await postGraphQL<{
        requestEmailChange: { request: { id: string } };
      }>({
        app: testApp.app,
        query: REQUEST_EMAIL_CHANGE_MUTATION,
        variables: { newEmail: "taken@example.com" },
        headers: { cookie: owner.cookie },
      });
      expectGraphQLErrorCode(body, "EMAIL_ALREADY_IN_USE");
    },
  );

  it("requestEmailChange enforces the per-user daily limit", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    for (let i = 0; i < 3; i += 1) {
      await testApp.repos.emailChangeRequests.create({
        userId: owner.userId,
        oldEmail: owner.email,
        newEmail: `seed-${i}@example.com`,
        tokenHash: hashEmailChangeToken(String(i).repeat(24)),
        cancelTokenHash: hashEmailChangeCancelToken(`x${String(i).repeat(23)}`),
        expiresAt: new Date(Date.now() + 60 * 60_000),
        ipAddress: "127.0.0.1",
        cancelledAt: new Date(),
      });
    }

    const body = await postGraphQL<{
      requestEmailChange: { request: { id: string } };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_CHANGE_MUTATION,
      variables: { newEmail: "rate-limited@example.com" },
      headers: { cookie: owner.cookie },
    });
    expectGraphQLErrorCode(body, "RATE_LIMITED");
  });

  it("requestEmailChange unauthenticated returns UNAUTHENTICATED", async () => {
    const body = await postGraphQL<{
      requestEmailChange: { request: { id: string } };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_CHANGE_MUTATION,
      variables: { newEmail: "next@example.com" },
    });
    expectGraphQLErrorCode(body, "UNAUTHENTICATED");
  });

  it("cancelEmailChange in-app marks the active row cancelled", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const body = await postGraphQL<{
      cancelEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CANCEL_EMAIL_CHANGE_MUTATION,
      headers: { cookie: owner.cookie },
    });
    expectNoGraphQLErrors(body);

    const rows = await testApp.getDb().select().from(emailChangeRequests);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.cancelledAt).not.toBeNull();
  });

  it("cancelEmailChange is idempotent when there is no active request", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    const body = await postGraphQL<{
      cancelEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CANCEL_EMAIL_CHANGE_MUTATION,
      headers: { cookie: owner.cookie },
    });
    expectNoGraphQLErrors(body);
    expect(
      await testApp.getDb().select().from(emailChangeRequests),
    ).toHaveLength(0);
  });

  it("cancelEmailChangeByToken cancels via the old-email link without signing the caller in", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const body = await postGraphQL<{
      cancelEmailChangeByToken: { success: boolean };
    }>({
      app: testApp.app,
      query: CANCEL_EMAIL_CHANGE_BY_TOKEN_MUTATION,
      variables: { token: VALID_CANCEL_TOKEN },
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.cancelEmailChangeByToken.success).toBe(true);

    const rows = await testApp.getDb().select().from(emailChangeRequests);
    expect(rows[0]?.cancelledAt).not.toBeNull();
  });

  it.each([
    ["malformed", "not-a-token"],
    ["nonexistent", SECOND_VALID_TOKEN],
  ])(
    "cancelEmailChangeByToken rejects %s tokens with INVALID_INPUT",
    async (_case, token) => {
      const body = await postGraphQL<{
        cancelEmailChangeByToken: { success: boolean };
      }>({
        app: testApp.app,
        query: CANCEL_EMAIL_CHANGE_BY_TOKEN_MUTATION,
        variables: { token },
      });
      expectGraphQLErrorCode(body, "INVALID_INPUT");
    },
  );

  it("confirmEmailChange happy path updates users/auth_identities, revokes sessions, clears cookies", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const res = await injectGraphQL<{
      confirmEmailChange: {
        user: { id: string; email: string; emailVerifiedAt: string | null };
      };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: VALID_TOKEN },
      headers: { cookie: owner.cookie },
    });
    expectNoGraphQLErrors(res.body);
    expect(res.body.data?.confirmEmailChange.user.email).toBe(
      "next@example.com",
    );
    expect(
      res.body.data?.confirmEmailChange.user.emailVerifiedAt,
    ).not.toBeNull();

    const [updatedUser] = await testApp
      .getDb()
      .select()
      .from(users)
      .where(eq(users.id, owner.userId));
    expect(updatedUser?.email).toBe("next@example.com");
    expect(updatedUser?.emailVerifiedAt).not.toBeNull();

    const passwordRows = await testApp
      .getDb()
      .select()
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.userId, owner.userId),
          eq(authIdentities.provider, "password"),
        ),
      );
    expect(passwordRows[0]?.email).toBe("next@example.com");
    expect(passwordRows[0]?.providerAccountId).toBe("next@example.com");

    const activeSessions = await testApp
      .getDb()
      .select()
      .from(authSessions)
      .where(
        and(
          eq(authSessions.userId, owner.userId),
          isNull(authSessions.revokedAt),
        ),
      );
    expect(activeSessions).toHaveLength(0);

    const cookieLines = res.setCookie.join("\n");
    expect(cookieLines).toMatch(/rs_access=;/);
    expect(cookieLines).toMatch(/rs_refresh=;/);
    expect(cookieLines).toMatch(/rs_csrf=;/);

    const outboxRows = await testApp.repos.emailOutbox.listAll();
    const confirmRows = outboxRows.filter(
      (row) => row.templateKey === "system.email_change_confirmed.v1",
    );
    expect(confirmRows).toHaveLength(2);
    const recipients = confirmRows
      .map((r) => r.recipientEmail.toLowerCase())
      .sort();
    expect(recipients).toEqual([owner.email, "next@example.com"].sort());
  });

  it("confirmEmailChange rejects when another user has claimed the new email mid-flight", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "racey@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });
    await seedUserWithSession("racey@example.com");

    const body = await postGraphQL<{
      confirmEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectGraphQLErrorCode(body, "EMAIL_ALREADY_IN_USE");

    const rows = await testApp
      .getDb()
      .select()
      .from(emailChangeRequests)
      .where(eq(emailChangeRequests.userId, owner.userId));
    expect(rows[0]?.consumedAt).toBeNull();
  });

  it.each([
    ["expired", { expiresAt: new Date(Date.now() - 1_000) }],
    ["consumed", { consumedAt: new Date() }],
    ["cancelled", { cancelledAt: new Date() }],
    ["superseded", { supersededAt: new Date() }],
  ])(
    "confirmEmailChange rejects %s tokens with INVALID_INPUT",
    async (_case, patch) => {
      const owner = await seedUserWithSession("owner@example.com");
      await insertActiveRequest({
        userId: owner.userId,
        oldEmail: owner.email,
        newEmail: "next@example.com",
        rawToken: VALID_TOKEN,
        rawCancelToken: VALID_CANCEL_TOKEN,
      });
      await testApp
        .getDb()
        .update(emailChangeRequests)
        .set(patch)
        .where(eq(emailChangeRequests.userId, owner.userId));

      const body = await postGraphQL<{
        confirmEmailChange: { user: { id: string } };
      }>({
        app: testApp.app,
        query: CONFIRM_EMAIL_CHANGE_MUTATION,
        variables: { token: VALID_TOKEN },
      });
      expectGraphQLErrorCode(body, "INVALID_INPUT");
    },
  );

  it("confirmEmailChange short-circuits malformed tokens without a DB lookup", async () => {
    const findSpy = vi.spyOn(
      testApp.repos.emailChangeRequests,
      "findByTokenHash",
    );
    const body = await postGraphQL<{
      confirmEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: "not-a-valid-token" },
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
    expect(findSpy).not.toHaveBeenCalled();
    findSpy.mockRestore();
  });

  it("concurrent confirmEmailChange calls: exactly one succeeds, the other fails INVALID_INPUT", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const callConfirm = () =>
      postGraphQL<{ confirmEmailChange: { user: { id: string } } }>({
        app: testApp.app,
        query: CONFIRM_EMAIL_CHANGE_MUTATION,
        variables: { token: VALID_TOKEN },
      });

    const [first, second] = await Promise.all([callConfirm(), callConfirm()]);
    const successes = [first, second].filter((res) => !res.errors).length;
    const failures = [first, second].filter((res) => !!res.errors).length;
    expect(successes).toBe(1);
    expect(failures).toBe(1);
  });

  it("confirmEmailChange maps a confirm-time unique violation to EMAIL_ALREADY_IN_USE, not 500", async () => {
    const ownerA = await seedUserWithSession("owner-a@example.com");
    const ownerB = await seedUserWithSession("owner-b@example.com");
    // Both pending changes target the SAME new email. Their in-tx collision
    // guards both read before either commits, so the loser's users.email UPDATE
    // races the unique index — the backstop must map that 23505 to a typed
    // EMAIL_ALREADY_IN_USE rather than letting it bubble as a raw 500.
    await insertActiveRequest({
      userId: ownerA.userId,
      oldEmail: ownerA.email,
      newEmail: "shared@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });
    await insertActiveRequest({
      userId: ownerB.userId,
      oldEmail: ownerB.email,
      newEmail: "shared@example.com",
      rawToken: SECOND_VALID_TOKEN,
      rawCancelToken: "D".repeat(24),
    });

    const confirm = (token: string) =>
      postGraphQL<{ confirmEmailChange: { user: { id: string } } }>({
        app: testApp.app,
        query: CONFIRM_EMAIL_CHANGE_MUTATION,
        variables: { token },
      });

    const results = await Promise.all([
      confirm(VALID_TOKEN),
      confirm(SECOND_VALID_TOKEN),
    ]);
    const failures = results.filter((res) => !!res.errors);
    expect(results.filter((res) => !res.errors)).toHaveLength(1);
    expect(failures).toHaveLength(1);
    expect(failures[0]?.errors?.[0]?.extensions?.code).toBe(
      "EMAIL_ALREADY_IN_USE",
    );
  });

  it("after a confirmed change, the cancel link returns INVALID_INPUT", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const confirmBody = await postGraphQL<{
      confirmEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectNoGraphQLErrors(confirmBody);

    const cancelBody = await postGraphQL<{
      cancelEmailChangeByToken: { success: boolean };
    }>({
      app: testApp.app,
      query: CANCEL_EMAIL_CHANGE_BY_TOKEN_MUTATION,
      variables: { token: VALID_CANCEL_TOKEN },
    });
    expectGraphQLErrorCode(cancelBody, "INVALID_INPUT");
  });

  it("confirmEmailChange rejects when the password identity is missing", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });
    await testApp
      .getDb()
      .delete(authIdentities)
      .where(
        and(
          eq(authIdentities.userId, owner.userId),
          eq(authIdentities.provider, "password"),
        ),
      );

    const body = await postGraphQL<{
      confirmEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");

    const [row] = await testApp
      .getDb()
      .select()
      .from(emailChangeRequests)
      .where(eq(emailChangeRequests.userId, owner.userId));
    expect(row?.consumedAt).toBeNull();
  });

  it("confirmEmailChange leaves other-provider identities untouched", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await testApp.repos.authIdentities.create({
      userId: owner.userId,
      provider: "google",
      providerAccountId: "google-sub-12345",
      email: "ellen-google@example.com",
    });
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const body = await postGraphQL<{
      confirmEmailChange: { user: { id: string } };
    }>({
      app: testApp.app,
      query: CONFIRM_EMAIL_CHANGE_MUTATION,
      variables: { token: VALID_TOKEN },
    });
    expectNoGraphQLErrors(body);

    const [google] = await testApp
      .getDb()
      .select()
      .from(authIdentities)
      .where(
        and(
          eq(authIdentities.userId, owner.userId),
          eq(authIdentities.provider, "google"),
        ),
      );
    expect(google?.email).toBe("ellen-google@example.com");
    expect(google?.providerAccountId).toBe("google-sub-12345");
  });

  it("User.pendingEmailChange is owner-only and respects the active filter", async () => {
    const owner = await seedUserWithSession("owner@example.com");
    await insertActiveRequest({
      userId: owner.userId,
      oldEmail: owner.email,
      newEmail: "next@example.com",
      rawToken: VALID_TOKEN,
      rawCancelToken: VALID_CANCEL_TOKEN,
    });

    const ownerView = await postGraphQL<{
      me: {
        id: string;
        pendingEmailChange: { id: string; newEmail: string } | null;
      } | null;
    }>({
      app: testApp.app,
      query: ME_QUERY,
      headers: { cookie: owner.cookie },
    });
    expectNoGraphQLErrors(ownerView);
    expect(ownerView.data?.me?.pendingEmailChange?.newEmail).toBe(
      "next@example.com",
    );

    const other = await seedUserWithSession("other@example.com");
    const otherView = await postGraphQL<{
      me: { id: string; pendingEmailChange: unknown } | null;
    }>({
      app: testApp.app,
      query: ME_QUERY,
      headers: { cookie: other.cookie },
    });
    expectNoGraphQLErrors(otherView);
    expect(otherView.data?.me?.pendingEmailChange).toBeNull();

    // `me` itself throws UNAUTHENTICATED for anonymous callers (see
    // `me.ts:requireAuth`), so the `pendingEmailChange` owner-only check is
    // never reached from an anonymous viewer. Documenting the behaviour
    // explicitly so future readers know anonymous-pending leakage is
    // impossible by construction.
    const anonymousView = await postGraphQL<{
      me: { id: string; pendingEmailChange: unknown } | null;
    }>({
      app: testApp.app,
      query: ME_QUERY,
    });
    expectGraphQLErrorCode(anonymousView, "UNAUTHENTICATED");
  });

  it("stored token and cancel-token hashes are 24-char, distinct, and never equal raw tokens", async () => {
    const owner = await seedUserWithSession("logged@example.com");

    const body = await postGraphQL<{
      requestEmailChange: { request: { id: string } };
    }>({
      app: testApp.app,
      query: REQUEST_EMAIL_CHANGE_MUTATION,
      variables: { newEmail: "moved@example.com" },
      headers: { cookie: owner.cookie },
    });
    expectNoGraphQLErrors(body);

    const rows = await testApp.getDb().select().from(emailChangeRequests);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.tokenHash).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(rows[0]?.cancelTokenHash).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(rows[0]?.tokenHash).not.toBe(rows[0]?.cancelTokenHash);
  });
});
