import { randomUUID } from "node:crypto";
import {
  activityLog,
  eventDates,
  eventMemberships,
  guestlists,
  itemDates,
  itemGuestlists,
  items,
  roles,
  workspaces,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  activateGraphQLEvent,
  insertTestEventMembership,
  postActivateGraphQLEvent,
} from "@test/helpers/events";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { getSystemRole, insertTestMembership } from "@test/helpers/workspaces";
import { and, eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

const CREATE_EVENT = /* GraphQL */ `
  mutation CE($workspaceId: ID!, $input: CreateEventInput!) {
    createEvent(workspaceId: $workspaceId, input: $input) {
      id slug name status timezone description location scheduleState archivedAt
    }
  }
`;

const UPDATE_EVENT = /* GraphQL */ `
  mutation UE($eventId: ID!, $input: UpdateEventInput!) {
    updateEvent(eventId: $eventId, input: $input) {
      id name description location
    }
  }
`;

const ARCHIVE_EVENT = /* GraphQL */ `
  mutation ArE($eventId: ID!) {
    archiveEvent(eventId: $eventId) { id status archivedAt }
  }
`;

const RESTORE_EVENT = /* GraphQL */ `
  mutation ReE($eventId: ID!) {
    restoreEvent(eventId: $eventId) { id status archivedAt }
  }
`;

const DELETE_EVENT = /* GraphQL */ `
  mutation SE($eventId: ID!) {
    deleteEvent(eventId: $eventId) { id }
  }
`;

const EVENTS_QUERY = /* GraphQL */ `
  query Events($workspaceSlug: String!, $filter: EventsFilter) {
    events(workspaceSlug: $workspaceSlug, filter: $filter, first: 100) {
      edges { node { id name status } }
    }
  }
`;

const EVENT_QUERY = /* GraphQL */ `
  query EventQ($id: ID!) {
    event(id: $id) { id status }
  }
`;

const EVENTS_ATTENDEE_COUNT_QUERY = /* GraphQL */ `
  query EventsCount($workspaceSlug: String!) {
    events(workspaceSlug: $workspaceSlug, first: 25) {
      edges { node { id attendeeCount } }
    }
  }
`;

describeWithTestApp("event resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("Event.attendeeCount counts active-guestlist attendees for attendee.view holders, is null without the permission, and never leaks across workspaces", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const db = testApp.getDb();

    const created = await postGraphQL<{ createEvent: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({ slug: "counted" }),
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(created);
    const eventId = created.data?.createEvent.id ?? "";

    const [workspace] = await db
      .select({ slug: workspaces.slug })
      .from(workspaces)
      .where(eq(workspaces.id, wsId));
    const workspaceSlug = workspace?.slug ?? "";

    const [guestlist] = await db
      .select()
      .from(guestlists)
      .where(eq(guestlists.eventId, eventId));
    if (!guestlist) throw new Error("guestlist missing");
    await testApp.repos.attendees.create({
      workspaceId: wsId,
      eventId,
      guestlistId: guestlist.id,
      displayNumber: 1,
      name: "Attendee A",
    });

    const countFor = (
      body: Awaited<
        ReturnType<
          typeof postGraphQL<{
            events: {
              edges: Array<{
                node: { id: string; attendeeCount: number | null };
              }>;
            } | null;
          }>
        >
      >,
    ) =>
      body.data?.events?.edges.find((edge) => edge.node.id === eventId)?.node
        .attendeeCount;

    const listAs = (headers: AuthHeaders) =>
      postGraphQL<{
        events: {
          edges: Array<{ node: { id: string; attendeeCount: number | null } }>;
        } | null;
      }>({
        app: testApp.app,
        query: EVENTS_ATTENDEE_COUNT_QUERY,
        variables: { workspaceSlug },
        headers,
      });

    const asOwner = await listAs(me.auth);
    expectNoGraphQLErrors(asOwner);
    expect(countFor(asOwner)).toBe(1);

    // Member with event.view but not attendee.view: the list must still return
    // the event with a null count rather than a per-row FORBIDDEN error.
    const viewer = await registerGraphQLUser(testApp.app);
    const [noView] = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "workspace",
        name: "NoView",
        permissions: [],
      })
      .returning();
    const membership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: viewer.id,
      roleId: noView?.id ?? "",
    });
    const [eventViewOnly] = await db
      .insert(roles)
      .values({
        workspaceId: wsId,
        scope: "event",
        name: "EventViewOnly",
        permissions: ["event.view"],
      })
      .returning();
    await insertTestEventMembership(db, {
      workspaceId: wsId,
      eventId,
      workspaceMembershipId: membership.id,
      roleId: eventViewOnly?.id ?? "",
      createdBy: me.id,
    });

    const asViewer = await listAs(viewer.auth);
    expectNoGraphQLErrors(asViewer);
    expect(
      asViewer.data?.events?.edges.some((edge) => edge.node.id === eventId),
    ).toBe(true);
    expect(countFor(asViewer)).toBeNull();

    // A user outside the workspace cannot list its events (no count leak).
    const outsider = await registerGraphQLUser(testApp.app);
    await createProGraphQLWorkspace(testApp, outsider.auth);
    const asOutsider = await listAs(outsider.auth);
    const leaked =
      asOutsider.errors === undefined && countFor(asOutsider) !== undefined;
    expect(leaked).toBe(false);
  });

  it("createEvent creates setup rows atomically, returns ACTIVE, records activity, and does not grant creator event membership", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL<{
      createEvent: {
        id: string;
        slug: string;
        status: string;
        timezone: string;
      };
    }>({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          name: "Launch",
          slug: "launch",
          guestlists: [{ name: "Guests" }, { name: "Crew" }],
          items: [
            {
              name: "Ticket",
              category: "ACCESS",
              appliesToMode: "SPECIFIC_DATES",
              assignmentScope: "ATTENDEES_AND_ORDERS",
              quantityLimitMode: "TOTAL",
              quantityLimit: 25,
              eventDateIndices: [0],
              guestlistIndices: [1],
            },
            {
              name: "Forklift",
              category: "EQUIPMENT",
              appliesToMode: "NOT_DATE_SPECIFIC",
              assignmentScope: "ORDERS",
              quantityLimitMode: "PER_DATE",
            },
          ],
        }),
      },
      headers: me.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.createEvent.status).toBe("ACTIVE");
    expect(body.data?.createEvent.slug).toBe("launch");

    const eventId = body.data?.createEvent.id ?? "";
    const db = testApp.getDb();
    const memberships = await db
      .select()
      .from(eventMemberships)
      .where(eq(eventMemberships.eventId, eventId));
    expect(memberships).toHaveLength(0);

    const createdDates = await db
      .select()
      .from(eventDates)
      .where(eq(eventDates.eventId, eventId));
    const createdGuestlists = await db
      .select()
      .from(guestlists)
      .where(eq(guestlists.eventId, eventId));
    const createdItems = await db
      .select()
      .from(items)
      .where(eq(items.eventId, eventId));
    expect(createdDates).toHaveLength(1);
    expect(createdGuestlists.map((g) => g.name).sort()).toEqual([
      "Crew",
      "Guests",
    ]);
    expect(createdItems.map((i) => i.name).sort()).toEqual([
      "Forklift",
      "Ticket",
    ]);

    const ticket = createdItems.find((item) => item.name === "Ticket");
    expect(ticket).toBeDefined();
    expect(ticket).toMatchObject({
      assignmentScope: "attendees_and_orders",
      quantityLimitMode: "total",
      quantityLimit: 25,
    });
    expect(createdItems.find((item) => item.name === "Forklift")).toMatchObject(
      {
        category: "equipment",
        assignmentScope: "orders",
        quantityLimitMode: "per_date",
      },
    );
    const ticketItemDates = await db
      .select()
      .from(itemDates)
      .where(eq(itemDates.itemId, ticket?.id ?? ""));
    const ticketGuestlists = await db
      .select()
      .from(itemGuestlists)
      .where(eq(itemGuestlists.itemId, ticket?.id ?? ""));
    expect(ticketItemDates).toHaveLength(1);
    expect(ticketGuestlists).toHaveLength(1);
    expect(ticketGuestlists[0]?.guestlistId).toBe(createdGuestlists[1]?.id);

    const activityTypes = (
      await db
        .select({ type: activityLog.type })
        .from(activityLog)
        .where(eq(activityLog.eventId, eventId))
    ).map((row) => row.type);
    expect(activityTypes).toEqual(
      expect.arrayContaining([
        "event.created",
        "event.activated",
        "event.date_created",
        "guestlist.created",
        "item.created",
      ]),
    );
  });

  it("createEvent rejects unsupported timezone with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          name: "Bad TZ",
          timezone: "Mars/Olympus_Mons",
        }),
      },
      headers: me.auth,
    });

    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("activateEvent rejects events with no dates as INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, wsId, me.id, {
      name: "Empty",
    });

    const body = await postActivateGraphQLEvent(testApp.app, me.auth, {
      eventId,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("activateEvent records an event.activated activity row", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createDraftEvent(testApp, wsId, me.id);
    const start = new Date(Date.now() + 60 * 60_000);
    const end = new Date(Date.now() + 120 * 60_000);
    await testApp.repos.eventDates.create({
      workspaceId: wsId,
      eventId,
      startsAt: start,
      endsAt: end,
      isShowDay: true,
      createdBy: me.id,
      updatedBy: me.id,
    });

    await activateGraphQLEvent(testApp.app, me.auth, { eventId });

    const db = testApp.getDb();
    const rows = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetId, eventId),
          eq(activityLog.type, "event.activated"),
        ),
      );
    expect(rows).toHaveLength(1);
    expect(rows[0]?.targetType).toBe("event");
    expect(rows[0]?.eventId).toBe(eventId);
  });

  it("createEvent rolls back all rows on a duplicate guestlist failure", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          slug: "rollback-event",
          guestlists: [{ name: "Guests" }, { name: "Guests" }],
        }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "CONFLICT");

    const row = await testApp.repos.events.findNonDeletedByWorkspaceAndSlug({
      workspaceId: wsId,
      slug: "rollback-event",
    });
    expect(row).toBeNull();
  });

  it("createEvent enforces permission and workspace isolation", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const other = await registerGraphQLUser(testApp.app);
    const otherWsId = await createProGraphQLWorkspace(testApp, other.auth);
    const viewer = await registerGraphQLUser(testApp.app);
    const viewerRole = await getSystemRole(
      testApp.getDb(),
      "workspace",
      "viewer",
    );
    await insertTestMembership(testApp.getDb(), {
      workspaceId: wsId,
      userId: viewer.id,
      roleId: viewerRole.id,
    });

    const viewerBody = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: { workspaceId: wsId, input: buildCreateEventInput() },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(viewerBody, "FORBIDDEN");

    const isolatedBody = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: { workspaceId: otherWsId, input: buildCreateEventInput() },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(isolatedBody, "NOT_FOUND");
  });

  it("createEvent rejects reserved and taken slugs", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const reserved = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({ slug: "new" }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(reserved, "SLUG_RESERVED");

    const first = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({ name: "First", slug: "taken" }),
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(first);

    const second = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({ name: "Second", slug: "taken" }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(second, "SLUG_TAKEN");
  });

  it("createEvent rejects date and guestlist index validation failures", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const missingShowDay = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          dates: [{ ...defaultDate(), isShowDay: false }],
        }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(missingShowDay, "INVALID_INPUT");

    const duplicateDateIndex = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          slug: "duplicate-date-index",
          items: [
            {
              name: "Ticket",
              category: "ACCESS",
              appliesToMode: "SPECIFIC_DATES",
              eventDateIndices: [0, 0],
            },
          ],
        }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(duplicateDateIndex, "INVALID_INPUT");

    const outOfRangeDateIndex = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          slug: "out-of-range-date-index",
          items: [
            {
              name: "Ticket",
              category: "ACCESS",
              appliesToMode: "SPECIFIC_DATES",
              eventDateIndices: [1],
            },
          ],
        }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(outOfRangeDateIndex, "INVALID_INPUT");

    const duplicateGuestlistIndex = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          slug: "duplicate-guestlist-index",
          items: [
            {
              name: "Ticket",
              category: "ACCESS",
              appliesToMode: "SPECIFIC_DATES",
              eventDateIndices: [0],
              guestlistIndices: [0, 0],
            },
          ],
        }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(duplicateGuestlistIndex, "INVALID_INPUT");

    const outOfRangeGuestlistIndex = await postGraphQL({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          slug: "out-of-range-guestlist-index",
          items: [
            {
              name: "Ticket",
              category: "ACCESS",
              appliesToMode: "NOT_DATE_SPECIFIC",
              guestlistIndices: [1],
            },
          ],
        }),
      },
      headers: me.auth,
    });
    expectGraphQLErrorCode(outOfRangeGuestlistIndex, "INVALID_INPUT");
  });

  it("createEvent writes no item date rows for not-date-specific items and no guestlist rows for all-guestlist items", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);

    const body = await postGraphQL<{ createEvent: { id: string } }>({
      app: testApp.app,
      query: CREATE_EVENT,
      variables: {
        workspaceId: wsId,
        input: buildCreateEventInput({
          slug: "all-guestlists",
          items: [
            {
              name: "Meal voucher",
              category: "VOUCHER",
              appliesToMode: "NOT_DATE_SPECIFIC",
            },
            {
              name: "Parking pass",
              category: "LOGISTICS",
              appliesToMode: "NOT_DATE_SPECIFIC",
              guestlistIndices: [],
            },
          ],
        }),
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    const eventId = body.data?.createEvent.id ?? "";
    const createdItems = await testApp
      .getDb()
      .select()
      .from(items)
      .where(eq(items.eventId, eventId));
    for (const item of createdItems) {
      const dateRows = await testApp
        .getDb()
        .select()
        .from(itemDates)
        .where(eq(itemDates.itemId, item.id));
      const guestlistRows = await testApp
        .getDb()
        .select()
        .from(itemGuestlists)
        .where(eq(itemGuestlists.itemId, item.id));
      expect(dateRows).toHaveLength(0);
      expect(guestlistRows).toHaveLength(0);
    }
  });

  it("archive then restore returns status to ACTIVE and clears archivedAt", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createActiveEvent(testApp, me.auth, wsId);

    const archiveBody = await postGraphQL<{
      archiveEvent: { status: string; archivedAt: string | null };
    }>({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });
    expect(archiveBody.data?.archiveEvent.status).toBe("ARCHIVED");
    expect(archiveBody.data?.archiveEvent.archivedAt).not.toBeNull();

    const restoreBody = await postGraphQL<{
      restoreEvent: { status: string; archivedAt: string | null };
    }>({
      app: testApp.app,
      query: RESTORE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });
    expect(restoreBody.data?.restoreEvent.status).toBe("ACTIVE");
    expect(restoreBody.data?.restoreEvent.archivedAt).toBeNull();
  });

  it("deleteEvent hides the event from the default list and from event(id)", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createActiveEvent(testApp, me.auth, wsId);

    const deleteBody = await postGraphQL({
      app: testApp.app,
      query: DELETE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });
    expectNoGraphQLErrors(deleteBody);

    const events = await queryEvents(testApp, me.auth, wsId);
    expect(events.map((e) => e.id)).not.toContain(eventId);

    const single = await queryEvent(testApp, me.auth, eventId);
    expect(single).toBeNull();

    const db = testApp.getDb();
    const rows = await db
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetId, eventId),
          eq(activityLog.type, "event.deleted"),
        ),
      );
    expect(rows).toHaveLength(1);
    expect((rows[0]?.metadata as { prior_status?: string })?.prior_status).toBe(
      "active",
    );
  });

  it("updateEvent rejects an archived event with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createActiveEvent(testApp, me.auth, wsId);

    await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_EVENT,
      variables: { eventId },
      headers: me.auth,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { name: "After archive" } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("workspace member with workspace event.view lists all; member without sees only their event-membership events", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);

    const visibleEventId = await createActiveEvent(testApp, owner.auth, wsId);
    const hiddenEventId = await createActiveEvent(testApp, owner.auth, wsId);

    const db = testApp.getDb();
    const stranger = await registerGraphQLUser(testApp.app);
    const eventCreatorRole = await getSystemRole(
      db,
      "workspace",
      "event_creator",
    );
    const strangerMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: stranger.id,
      roleId: eventCreatorRole.id,
    });

    // Grant the stranger an event-scoped role with event.view on visibleEventId
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    await db.insert(eventMemberships).values({
      workspaceId: wsId,
      eventId: visibleEventId,
      workspaceMembershipId: strangerMembership.id,
      roleId: eventViewerRole.id,
      createdBy: owner.id,
    });

    const ownerEvents = await queryEvents(testApp, owner.auth, wsId);
    const ownerIds = ownerEvents.map((e) => e.id);
    expect(ownerIds).toContain(visibleEventId);
    expect(ownerIds).toContain(hiddenEventId);

    const strangerEvents = await queryEvents(testApp, stranger.auth, wsId);
    expect(strangerEvents.map((e) => e.id)).toEqual([visibleEventId]);
  });

  it("updateEvent persists description and location and records the change in activity", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createActiveEvent(testApp, me.auth, wsId);

    const body = await postGraphQL<{
      updateEvent: {
        id: string;
        description: string | null;
        location: string | null;
      };
    }>({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: {
        eventId,
        input: { description: "Backstage only", location: "Hangar 7" },
      },
      headers: me.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.updateEvent).toMatchObject({
      description: "Backstage only",
      location: "Hangar 7",
    });

    const stored = await testApp.repos.events.findById(eventId);
    expect(stored?.description).toBe("Backstage only");
    expect(stored?.location).toBe("Hangar 7");

    const updatedRows = await testApp
      .getDb()
      .select({ metadata: activityLog.metadata })
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetId, eventId),
          eq(activityLog.type, "event.updated"),
        ),
      );
    const metadata = updatedRows[0]?.metadata as {
      description?: { from: unknown; to: unknown };
      location?: { from: unknown; to: unknown };
    };
    expect(metadata.description).toEqual({ from: null, to: "Backstage only" });
    expect(metadata.location).toEqual({ from: null, to: "Hangar 7" });
  });

  it("updateEvent clears description and location to null", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createActiveEvent(testApp, me.auth, wsId);

    await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: {
        eventId,
        input: { description: "temp", location: "temp place" },
      },
      headers: me.auth,
    });

    const cleared = await postGraphQL<{
      updateEvent: { description: string | null; location: string | null };
    }>({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { description: null, location: null } },
      headers: me.auth,
    });
    expectNoGraphQLErrors(cleared);
    expect(cleared.data?.updateEvent).toMatchObject({
      description: null,
      location: null,
    });

    const stored = await testApp.repos.events.findById(eventId);
    expect(stored?.description).toBeNull();
    expect(stored?.location).toBeNull();
  });

  it("updateEvent rejects an over-long description or location with INVALID_INPUT", async () => {
    const me = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, me.auth);
    const eventId = await createActiveEvent(testApp, me.auth, wsId);

    const longDescription = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { description: "x".repeat(2001) } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(longDescription, "INVALID_INPUT");

    const longLocation = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { location: "x".repeat(256) } },
      headers: me.auth,
    });
    expectGraphQLErrorCode(longLocation, "INVALID_INPUT");
  });

  it("updateEvent requires BOTH event.update and event.settings.manage (the write key alone is insufficient)", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventId = await createActiveEvent(testApp, owner.auth, wsId);

    const db = testApp.getDb();
    // A workspace member whose only event capability is a custom event role
    // carrying `event.update` but NOT `event.settings.manage`.
    const member = await registerGraphQLUser(testApp.app);
    const workspaceViewer = await getSystemRole(db, "workspace", "viewer");
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: workspaceViewer.id,
    });
    const updateOnlyRole = await testApp.repos.roles.createCustom({
      workspaceId: wsId,
      scope: "event",
      name: "Update Only",
      permissions: ["event.view", "event.update"],
    });
    await db.insert(eventMemberships).values({
      workspaceId: wsId,
      eventId,
      workspaceMembershipId: memberMembership.id,
      roleId: updateOnlyRole.id,
      createdBy: owner.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { name: "Renamed by updater" } },
      headers: member.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });

  it("updateEvent denies an event viewer that holds neither settings key", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const wsId = await createProGraphQLWorkspace(testApp, owner.auth);
    const eventId = await createActiveEvent(testApp, owner.auth, wsId);

    const db = testApp.getDb();
    const member = await registerGraphQLUser(testApp.app);
    const workspaceViewer = await getSystemRole(db, "workspace", "viewer");
    const memberMembership = await insertTestMembership(db, {
      workspaceId: wsId,
      userId: member.id,
      roleId: workspaceViewer.id,
    });
    const eventViewerRole = await getSystemRole(db, "event", "viewer");
    await db.insert(eventMemberships).values({
      workspaceId: wsId,
      eventId,
      workspaceMembershipId: memberMembership.id,
      roleId: eventViewerRole.id,
      createdBy: owner.id,
    });

    const body = await postGraphQL({
      app: testApp.app,
      query: UPDATE_EVENT,
      variables: { eventId, input: { name: "Renamed by viewer" } },
      headers: member.auth,
    });
    expectGraphQLErrorCode(body, "FORBIDDEN");
  });
});

type TestCreateEventDateInput = {
  name?: string;
  startsAt: string;
  endsAt: string;
  isShowDay: boolean;
};

type TestCreateEventGuestlistInput = {
  name: string;
  description?: string;
  color?: string;
};

type TestCreateEventItemInput = {
  name: string;
  description?: string;
  category:
    | "ACCESS"
    | "VOUCHER"
    | "LOGISTICS"
    | "EQUIPMENT"
    | "MERCH"
    | "OTHER";
  appliesToMode: "SPECIFIC_DATES" | "NOT_DATE_SPECIFIC";
  assignmentScope?:
    | "ATTENDEES"
    | "ORDERS"
    | "ATTENDEES_AND_ORDERS"
    | "OPERATIONAL";
  quantityLimitMode?: "UNLIMITED" | "TOTAL" | "PER_DATE";
  quantityLimit?: number | null;
  color?: string;
  icon?: string;
  eventDateIndices?: number[];
  guestlistIndices?: number[];
};

type TestCreateEventInput = {
  name: string;
  description?: string;
  location?: string;
  timezone: string;
  slug?: string;
  dates: TestCreateEventDateInput[];
  guestlists: TestCreateEventGuestlistInput[];
  items?: TestCreateEventItemInput[];
};

const defaultDate = (): TestCreateEventDateInput => {
  const start = new Date(Date.now() + 60 * 60_000);
  const end = new Date(Date.now() + 120 * 60_000);
  return {
    name: "Show day",
    startsAt: start.toISOString(),
    endsAt: end.toISOString(),
    isShowDay: true,
  };
};

const buildCreateEventInput = (
  overrides: Partial<TestCreateEventInput> = {},
): TestCreateEventInput => {
  const input: TestCreateEventInput = {
    name: overrides.name ?? "Launch",
    timezone: overrides.timezone ?? "Europe/Amsterdam",
    dates: overrides.dates ?? [defaultDate()],
    guestlists: overrides.guestlists ?? [{ name: "Guests" }],
  };
  if (overrides.description !== undefined) {
    input.description = overrides.description;
  }
  if (overrides.location !== undefined) {
    input.location = overrides.location;
  }
  if (overrides.slug !== undefined) {
    input.slug = overrides.slug;
  }
  if (overrides.items !== undefined) {
    input.items = overrides.items;
  }
  return input;
};

async function createDraftEvent(
  testApp: TestApp,
  workspaceId: string,
  actorUserId: string,
  overrides?: { name?: string; timezone?: string },
): Promise<string> {
  const row = await testApp.repos.events.create({
    workspaceId,
    name: overrides?.name ?? "E",
    slug: `draft-${randomUUID()}`,
    description: null,
    location: null,
    timezone: overrides?.timezone ?? "Europe/Amsterdam",
    status: "draft",
    createdBy: actorUserId,
    updatedBy: actorUserId,
  });
  return row.id;
}

async function createActiveEvent(
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
): Promise<string> {
  const body = await postGraphQL<{ createEvent: { id: string } }>({
    app: testApp.app,
    query: CREATE_EVENT,
    variables: {
      workspaceId,
      input: buildCreateEventInput({ slug: `event-${randomUUID()}` }),
    },
    headers: auth,
  });
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  const id = body.data?.createEvent.id;
  if (!id) throw new Error("createActiveEvent failed");
  return id;
}

async function queryEvents(
  testApp: TestApp,
  auth: AuthHeaders,
  workspaceId: string,
  filter?: { status?: "DRAFT" | "ACTIVE" | "ARCHIVED" },
): Promise<Array<{ id: string; name: string; status: string }>> {
  const slug = await workspaceSlugById(testApp, workspaceId);
  const body = await postGraphQL<{
    events: {
      edges: Array<{ node: { id: string; name: string; status: string } }>;
    };
  }>({
    app: testApp.app,
    query: EVENTS_QUERY,
    variables: { workspaceSlug: slug, filter },
    headers: auth,
  });
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data?.events.edges.map((e) => e.node) ?? [];
}

const WORKSPACE_BY_ID = /* GraphQL */ `
  query WS($id: ID!) { workspace(id: $id) { slug } }
`;

async function workspaceSlugById(
  testApp: TestApp,
  workspaceId: string,
): Promise<string> {
  const body = await postGraphQL<{ workspace: { slug: string } | null }>({
    app: testApp.app,
    query: WORKSPACE_BY_ID,
    variables: { id: workspaceId },
  });
  // The existing `workspace(id|slug)` query requires authentication. Tests
  // that need the slug already have an authorized caller; fall back to a
  // direct DB lookup if the GraphQL path returns null.
  const slug = body.data?.workspace?.slug;
  if (slug) return slug;
  const row = await testApp.repos.workspaces.findById(workspaceId);
  if (!row) throw new Error(`workspaceSlugById: workspace ${workspaceId}`);
  return row.slug;
}

async function queryEvent(
  testApp: TestApp,
  auth: AuthHeaders,
  id: string,
): Promise<{ id: string; status: string } | null> {
  const body = await postGraphQL<{
    event: { id: string; status: string } | null;
  }>({
    app: testApp.app,
    query: EVENT_QUERY,
    variables: { id },
    headers: auth,
  });
  if (body.errors) throw new Error(JSON.stringify(body.errors));
  return body.data?.event ?? null;
}
