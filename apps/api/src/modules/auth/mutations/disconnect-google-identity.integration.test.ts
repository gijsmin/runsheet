import { randomUUID } from "node:crypto";
import { activityLog, authIdentities, emailOutbox } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { AUTH_PROVIDER_GOOGLE, AUTH_PROVIDER_PASSWORD } from "../constants";

const DISCONNECT_GOOGLE = /* GraphQL */ `
  mutation DisconnectGoogleIdentity {
    disconnectGoogleIdentity {
      id
      googleIdentity { id }
    }
  }
`;

describeWithTestApp("disconnectGoogleIdentity", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("deletes the Google identity and enqueues the mandatory security email", async () => {
    const user = await registerGraphQLUser(testApp.app);
    await addGoogleIdentity(testApp, user.id);

    const body = await postGraphQL<{
      disconnectGoogleIdentity: { googleIdentity: null };
    }>({
      app: testApp.app,
      query: DISCONNECT_GOOGLE,
      headers: user.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.disconnectGoogleIdentity.googleIdentity).toBeNull();

    const googleRows = await testApp
      .getDb()
      .select()
      .from(authIdentities)
      .where(eq(authIdentities.provider, AUTH_PROVIDER_GOOGLE));
    expect(googleRows).toHaveLength(0);

    const outboxRows = await testApp
      .getDb()
      .select()
      .from(emailOutbox)
      .where(eq(emailOutbox.templateKey, "system.google_identity_unlinked.v1"));
    expect(outboxRows).toHaveLength(1);
    expect(outboxRows[0]?.metadata).toMatchObject({
      userId: user.id,
      criticality: "critical",
    });

    const activities = await testApp.getDb().select().from(activityLog);
    expect(activities).toHaveLength(0);
  });

  it("is idempotent when no Google identity is linked", async () => {
    const user = await registerGraphQLUser(testApp.app);

    const body = await postGraphQL({
      app: testApp.app,
      query: DISCONNECT_GOOGLE,
      headers: user.auth,
    });

    expectNoGraphQLErrors(body);
  });

  it("rejects disconnecting the user's last sign-in identity", async () => {
    const user = await registerGraphQLUser(testApp.app);
    await addGoogleIdentity(testApp, user.id);
    await testApp.repos.authIdentities.deleteByUserAndProvider({
      userId: user.id,
      provider: AUTH_PROVIDER_PASSWORD,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: DISCONNECT_GOOGLE,
      headers: user.auth,
    });

    expectGraphQLErrorCode(body, "LAST_IDENTITY_PROTECTION");
  });

  it("rejects sole Owners without a password identity", async () => {
    const user = await registerGraphQLUser(testApp.app);
    await createGraphQLWorkspace(testApp.app, user.auth, "Owner Workspace");
    await addGoogleIdentity(testApp, user.id);
    await testApp.repos.authIdentities.create({
      userId: user.id,
      provider: "backup_test",
      providerAccountId: `backup-${randomUUID()}`,
      email: null,
      passwordHash: null,
    });
    await testApp.repos.authIdentities.deleteByUserAndProvider({
      userId: user.id,
      provider: AUTH_PROVIDER_PASSWORD,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: DISCONNECT_GOOGLE,
      headers: user.auth,
    });

    expectGraphQLErrorCode(body, "LAST_OWNER_NO_PASSWORD");
  });
});

const addGoogleIdentity = async (testApp: TestApp, userId: string) =>
  testApp.repos.authIdentities.create({
    userId,
    provider: AUTH_PROVIDER_GOOGLE,
    providerAccountId: `google-${randomUUID()}`,
    email: "alex@example.com",
    passwordHash: null,
  });
