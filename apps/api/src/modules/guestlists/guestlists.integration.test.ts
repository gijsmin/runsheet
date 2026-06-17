import { randomUUID } from "node:crypto";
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
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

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
});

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
