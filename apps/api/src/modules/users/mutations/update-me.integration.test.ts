import { activityLog, users } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { sql } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const UPDATE_ME = /* GraphQL */ `
  mutation UpdateMe($input: UpdateMeInput!) {
    updateMe(input: $input) {
      id
      email
      firstName
      lastName
      language
      timezone
    }
  }
`;

type UpdateMePayload = {
  updateMe: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    language: "EN";
    timezone: string | null;
  };
};

describeWithTestApp("updateMe mutation", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
  });

  it("rejects unauthenticated callers", async () => {
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "Ada" } },
    });
    expectGraphQLErrorCode(body, "UNAUTHENTICATED");
  });

  it("updates firstName and lastName and returns the refreshed user", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "Ada", lastName: "Lovelace" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateMe.firstName).toBe("Ada");
    expect(body.data?.updateMe.lastName).toBe("Lovelace");
    expect(body.data?.updateMe.id).toBe(me.id);
    expect(body.data?.updateMe.language).toBe("EN");
    expect(body.data?.updateMe.timezone).toBeNull();
  });

  it("trims input before persisting", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "  Ada  ", lastName: "  Lovelace  " } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateMe.firstName).toBe("Ada");
    expect(body.data?.updateMe.lastName).toBe("Lovelace");
  });

  it("coerces whitespace-only firstName/lastName to null", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const seed = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "Ada", lastName: "Lovelace" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(seed);

    const clear = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "   ", lastName: "" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(clear);
    expect(clear.data?.updateMe.firstName).toBeNull();
    expect(clear.data?.updateMe.lastName).toBeNull();
  });

  it("accepts a name exactly 120 characters long after trim", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const name = "x".repeat(120);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: name } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateMe.firstName).toBe(name);
  });

  it("rejects a name longer than 120 characters with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { lastName: "x".repeat(121) } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("updates the language field", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { language: "EN" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateMe.language).toBe("EN");
  });

  it("updates and clears the timezone field", async () => {
    const me = await registerGraphQLUser(testApp.app);

    const set = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { timezone: "Europe/Amsterdam" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(set);
    expect(set.data?.updateMe.timezone).toBe("Europe/Amsterdam");

    const clear = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { timezone: "" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(clear);
    expect(clear.data?.updateMe.timezone).toBeNull();
  });

  it("rejects an unknown IANA timezone with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { timezone: "Not/A/Zone" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("accepts common IANA timezones", async () => {
    const me = await registerGraphQLUser(testApp.app);
    for (const tz of ["UTC", "Europe/Amsterdam", "America/New_York"]) {
      const body = await postGraphQL<UpdateMePayload>({
        app: testApp.app,
        query: UPDATE_ME,
        variables: { input: { timezone: tz } },
        headers: me.auth,
      });
      expectNoGraphQLErrors(body);
      expect(body.data?.updateMe.timezone).toBe(tz);
    }
  });

  it("applies all four fields atomically in a single call", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: {
        input: {
          firstName: "Ada",
          lastName: "Lovelace",
          language: "EN",
          timezone: "Europe/Amsterdam",
        },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateMe).toMatchObject({
      firstName: "Ada",
      lastName: "Lovelace",
      language: "EN",
      timezone: "Europe/Amsterdam",
    });
  });

  it("only mutates the caller's own row (cross-user isolation)", async () => {
    const a = await registerGraphQLUser(testApp.app);
    const b = await registerGraphQLUser(testApp.app);

    const aUpdate = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "Alice" } },
      headers: a.auth,
    });
    expectNoGraphQLErrors(aUpdate);

    const db = testApp.getDb();
    const [aRow] = await db
      .select()
      .from(users)
      .where(sql`${users.id} = ${a.id}`);
    const [bRow] = await db
      .select()
      .from(users)
      .where(sql`${users.id} = ${b.id}`);
    expect(aRow?.firstName).toBe("Alice");
    expect(bRow?.firstName).not.toBe("Alice");
  });

  it("writes no activity_log rows", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const db = testApp.getDb();
    const before = await db.select().from(activityLog);

    const body = await postGraphQL<UpdateMePayload>({
      app: testApp.app,
      query: UPDATE_ME,
      variables: { input: { firstName: "Ada", timezone: "Europe/Amsterdam" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);

    const after = await db.select().from(activityLog);
    expect(after.length).toBe(before.length);
  });
});
