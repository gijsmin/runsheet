import { randomUUID } from "node:crypto";
import { activityLog } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { truncateAll } from "@test/helpers/db";
import { activateGraphQLEvent, createGraphQLEvent } from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const CREATE_GUESTLIST = /* GraphQL */ `
  mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
    createGuestlist(eventId: $eventId, input: $input) {
      id
      name
      slug
      codePrefix
      color
      status
      customFields { id }
    }
  }
`;

const CREATE_EVENT_DATE = /* GraphQL */ `
  mutation CreateEventDate($eventId: ID!, $input: CreateEventDateInput!) {
    createEventDate(eventId: $eventId, input: $input) { id }
  }
`;

const ARCHIVE_EVENT = /* GraphQL */ `
  mutation ArchiveEvent($eventId: ID!) {
    archiveEvent(eventId: $eventId) { id status }
  }
`;

const GUESTLISTS = /* GraphQL */ `
  query Guestlists($eventId: ID!, $filter: GuestlistsFilter) {
    guestlists(eventId: $eventId, filter: $filter) {
      id
      name
      status
      event { id scheduleState }
    }
  }
`;

const REORDER_GUESTLISTS = /* GraphQL */ `
  mutation ReorderGuestlists($eventId: ID!, $input: ReorderGuestlistsInput!) {
    reorderGuestlists(eventId: $eventId, input: $input) {
      id
      sortOrder
    }
  }
`;

const ARCHIVE_GUESTLIST = /* GraphQL */ `
  mutation ArchiveGuestlist($guestlistId: ID!) {
    archiveGuestlist(guestlistId: $guestlistId) { id status }
  }
`;

const RESTORE_GUESTLIST = /* GraphQL */ `
  mutation RestoreGuestlist($guestlistId: ID!) {
    restoreGuestlist(guestlistId: $guestlistId) { id status }
  }
`;

const CREATE_CUSTOM_FIELD = /* GraphQL */ `
  mutation CreateCustomField($guestlistId: ID!, $input: CreateCustomFieldInput!) {
    createCustomField(guestlistId: $guestlistId, input: $input) {
      id
      label
      key
      type
      options
      defaultValue
    }
  }
`;

describeWithTestApp("guestlist resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("creates and lists guestlists with normalized fields", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);

    const body = await postGraphQL<{
      createGuestlist: {
        id: string;
        slug: string;
        codePrefix: string;
        color: string | null;
      };
    }>({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: {
        eventId,
        input: {
          name: "VIP Guests",
          codePrefix: "vip",
          color: "#abc",
        },
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.createGuestlist).toMatchObject({
      slug: "vip-guests",
      codePrefix: "VIP",
      color: "#AABBCC",
    });

    const list = await postGraphQL<{ guestlists: { id: string }[] }>({
      app: testApp.app,
      query: GUESTLISTS,
      variables: { eventId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(list);
    expect(list.data?.guestlists.map((guestlist) => guestlist.id)).toEqual([
      body.data?.createGuestlist.id,
    ]);
  });

  it("guestlist event field derives schedule state", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    await createEventDate(testApp, me.auth, eventId);
    await activateGraphQLEvent(testApp.app, me.auth, { eventId });
    await createGuestlist(testApp, me.auth, eventId, "VIP");

    const body = await postGraphQL<{
      guestlists: Array<{
        event: { id: string; scheduleState: string | null };
      }>;
    }>({
      app: testApp.app,
      query: GUESTLISTS,
      variables: { eventId },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.guestlists[0]?.event).toEqual({
      id: eventId,
      scheduleState: "UPCOMING",
    });
  });

  it("rejects custom-field management when the feature is unavailable", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const guestlistId = await createGuestlist(testApp, me.auth, eventId, "VIP");

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_CUSTOM_FIELD,
      variables: {
        guestlistId,
        input: {
          label: "Meal",
          type: "SELECT",
          options: [{ label: "Dinner" }],
          defaultValue: "dinner",
        },
      },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "FEATURE_NOT_AVAILABLE");
  });

  it("creates custom fields and validates exact reorder sets on Scale", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    await markWorkspaceScale(testApp, workspaceId);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const vipId = await createGuestlist(testApp, me.auth, eventId, "VIP");
    const generalId = await createGuestlist(
      testApp,
      me.auth,
      eventId,
      "General",
    );

    const field = await postGraphQL<{
      createCustomField: {
        key: string;
        options: unknown;
        defaultValue: unknown;
      };
    }>({
      app: testApp.app,
      query: CREATE_CUSTOM_FIELD,
      variables: {
        guestlistId: vipId,
        input: {
          label: "Meal",
          type: "SELECT",
          options: [{ label: "Dinner" }, { label: "Dinner" }],
          defaultValue: "dinner",
        },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(field);
    expect(field.data?.createCustomField).toMatchObject({
      key: "meal",
      defaultValue: "dinner",
    });
    expect(field.data?.createCustomField.options).toEqual([
      { label: "Dinner", value: "dinner", sortOrder: 0 },
      { label: "Dinner", value: "dinner_2", sortOrder: 1 },
    ]);

    const badReorder = await postGraphQL({
      app: testApp.app,
      query: REORDER_GUESTLISTS,
      variables: { eventId, input: { guestlistIds: [generalId] } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(badReorder, "INVALID_INPUT");

    const reorder = await postGraphQL<{
      reorderGuestlists: { id: string; sortOrder: number }[];
    }>({
      app: testApp.app,
      query: REORDER_GUESTLISTS,
      variables: { eventId, input: { guestlistIds: [generalId, vipId] } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(reorder);
    expect(
      reorder.data?.reorderGuestlists.map((guestlist) => guestlist.id),
    ).toEqual([generalId, vipId]);
  });

  it("rejects cross-workspace createGuestlist with FORBIDDEN on an active event", async () => {
    const userA = await registerGraphQLUser(testApp.app);
    const userB = await registerGraphQLUser(testApp.app);
    const workspaceB = await createGraphQLWorkspace(testApp.app, userB.auth);
    const eventId = await createEvent(testApp, userB.auth, workspaceB);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId, input: { name: "Probe" } },
      headers: userA.auth,
    });

    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("rejects cross-workspace createGuestlist with FORBIDDEN (not INVALID_INPUT) on an archived event", async () => {
    const userA = await registerGraphQLUser(testApp.app);
    const userB = await registerGraphQLUser(testApp.app);
    const workspaceB = await createGraphQLWorkspace(testApp.app, userB.auth);
    const eventId = await createEvent(testApp, userB.auth, workspaceB);
    await createEventDate(testApp, userB.auth, eventId);
    await activateGraphQLEvent(testApp.app, userB.auth, { eventId });

    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: userB.auth,
    });
    expectNoGraphQLErrors(archive);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId, input: { name: "Probe" } },
      headers: userA.auth,
    });

    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("rejects cross-workspace reorderGuestlists with FORBIDDEN on an active event", async () => {
    const userA = await registerGraphQLUser(testApp.app);
    const userB = await registerGraphQLUser(testApp.app);
    const workspaceB = await createGraphQLWorkspace(testApp.app, userB.auth);
    const eventId = await createEvent(testApp, userB.auth, workspaceB);

    const body = await postGraphQL({
      app: testApp.app,
      query: REORDER_GUESTLISTS,
      variables: { eventId, input: { guestlistIds: [randomUUID()] } },
      headers: userA.auth,
    });

    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("rejects cross-workspace reorderGuestlists with FORBIDDEN (not INVALID_INPUT) on an archived event", async () => {
    const userA = await registerGraphQLUser(testApp.app);
    const userB = await registerGraphQLUser(testApp.app);
    const workspaceB = await createGraphQLWorkspace(testApp.app, userB.auth);
    const eventId = await createEvent(testApp, userB.auth, workspaceB);
    await createEventDate(testApp, userB.auth, eventId);
    await activateGraphQLEvent(testApp.app, userB.auth, { eventId });

    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: userB.auth,
    });
    expectNoGraphQLErrors(archive);

    const body = await postGraphQL({
      app: testApp.app,
      query: REORDER_GUESTLISTS,
      variables: { eventId, input: { guestlistIds: [randomUUID()] } },
      headers: userA.auth,
    });

    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("rejects createGuestlist beyond the Free guestlists-per-event limit", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    // Free allows 2 guestlists per event.
    await createGuestlist(testApp, me.auth, eventId, "VIP");
    await createGuestlist(testApp, me.auth, eventId, "General");

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId, input: { name: "Crew" } },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "PLAN_LIMIT_EXCEEDED");
  });

  it("rejects a duplicate guestlist name within an event but allows it across events", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    // Scale lifts the Free single-active-event limit so a second event exists.
    await markWorkspaceScale(testApp, workspaceId);
    const eventA = await createEvent(testApp, me.auth, workspaceId);
    await createGuestlist(testApp, me.auth, eventA, "VIP");

    const dup = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId: eventA, input: { name: "VIP" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(dup, "CONFLICT");

    const eventB = await createEvent(testApp, me.auth, workspaceId);
    const other = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId: eventB, input: { name: "VIP" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(other);
  });

  it("rejects an explicit duplicate guestlist slug with SLUG_TAKEN", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const first = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId, input: { name: "VIP", slug: "list" } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(first);

    const dup = await postGraphQL({
      app: testApp.app,
      query: CREATE_GUESTLIST,
      variables: { eventId, input: { name: "General", slug: "list" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(dup, "SLUG_TAKEN");
  });

  it("rejects reorderGuestlists with duplicate or unknown ids", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const vipId = await createGuestlist(testApp, me.auth, eventId, "VIP");
    await createGuestlist(testApp, me.auth, eventId, "General");

    const duplicate = await postGraphQL({
      app: testApp.app,
      query: REORDER_GUESTLISTS,
      variables: { eventId, input: { guestlistIds: [vipId, vipId] } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(duplicate, "INVALID_INPUT");

    const unknown = await postGraphQL({
      app: testApp.app,
      query: REORDER_GUESTLISTS,
      variables: { eventId, input: { guestlistIds: [vipId, randomUUID()] } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(unknown, "INVALID_INPUT");
  });

  it("archiveGuestlist and restoreGuestlist are idempotent and do not duplicate activity", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, me.auth);
    const eventId = await createEvent(testApp, me.auth, workspaceId);
    const guestlistId = await createGuestlist(testApp, me.auth, eventId, "VIP");

    const archive = async () =>
      postGraphQL<{ archiveGuestlist: { status: string } }>({
        app: testApp.app,
        query: ARCHIVE_GUESTLIST,
        variables: { guestlistId },
        headers: me.auth,
      });
    const firstArchive = await archive();
    const secondArchive = await archive();
    expectNoGraphQLErrors(firstArchive);
    expectNoGraphQLErrors(secondArchive);
    expect(secondArchive.data?.archiveGuestlist.status).toBe("ARCHIVED");
    expect(
      await countActivity(testApp, "guestlist.archived", guestlistId),
    ).toBe(1);

    const restore = async () =>
      postGraphQL<{ restoreGuestlist: { status: string } }>({
        app: testApp.app,
        query: RESTORE_GUESTLIST,
        variables: { guestlistId },
        headers: me.auth,
      });
    const firstRestore = await restore();
    const secondRestore = await restore();
    expectNoGraphQLErrors(firstRestore);
    expectNoGraphQLErrors(secondRestore);
    expect(secondRestore.data?.restoreGuestlist.status).toBe("ACTIVE");
    expect(
      await countActivity(testApp, "guestlist.restored", guestlistId),
    ).toBe(1);
  });
});

const countActivity = async (
  testApp: TestApp,
  type: string,
  targetId: string,
): Promise<number> => {
  const rows = await testApp
    .getDb()
    .select({ id: activityLog.id })
    .from(activityLog)
    .where(and(eq(activityLog.type, type), eq(activityLog.targetId, targetId)));
  return rows.length;
};

const createEvent = async (
  testApp: TestApp,
  headers: AuthHeaders,
  workspaceId: string,
): Promise<string> => {
  const event = await createGraphQLEvent(testApp.app, headers, {
    workspaceId,
    name: `Launch ${randomUUID()}`,
  });
  return event.id;
};

const createGuestlist = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  name: string,
): Promise<string> => {
  const body = await postGraphQL<{ createGuestlist: { id: string } }>({
    app: testApp.app,
    query: CREATE_GUESTLIST,
    variables: { eventId, input: { name } },
    headers,
  });
  expectNoGraphQLErrors(body);
  const id = body.data?.createGuestlist.id;
  if (!id) throw new Error("guestlist not created");
  return id;
};

const createEventDate = async (
  testApp: TestApp,
  headers: Record<string, string>,
  eventId: string,
): Promise<void> => {
  const startsAt = new Date(Date.now() + 60 * 60_000).toISOString();
  const endsAt = new Date(Date.now() + 2 * 60 * 60_000).toISOString();
  const body = await postGraphQL({
    app: testApp.app,
    query: CREATE_EVENT_DATE,
    variables: { eventId, input: { startsAt, endsAt } },
    headers,
  });
  expectNoGraphQLErrors(body);
};

const markWorkspaceScale = async (
  testApp: TestApp,
  workspaceId: string,
): Promise<void> => {
  await testApp.repos.workspaceBilling.syncStripeSubscription({
    workspaceId,
    stripeCustomerId: `cus_${workspaceId.slice(0, 12)}`,
    stripeSubscriptionId: `sub_${workspaceId.slice(0, 12)}`,
    planKey: "scale",
    billingInterval: "monthly",
    subscriptionStatus: "active",
    currentPeriodEnd: new Date(Date.now() + 30 * 86_400_000),
    cancelAtPeriodEnd: false,
  });
};
