import { randomUUID } from "node:crypto";
import {
  activityLog,
  eventDates,
  events,
  guestlists,
  items,
  roles,
} from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import { createProGraphQLWorkspace } from "@test/helpers/billing";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLEvent,
  createGraphQLEventDate,
  insertTestEventMembership,
} from "@test/helpers/events";
import {
  type AuthHeaders,
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { insertTestMembership } from "@test/helpers/workspaces";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

const CREATE_GUESTLIST = /* GraphQL */ `
  mutation CreateGuestlist($eventId: ID!, $input: CreateGuestlistInput!) {
    createGuestlist(eventId: $eventId, input: $input) {
      id
      name
      status
    }
  }
`;

const CREATE_ITEM = /* GraphQL */ `
  mutation CreateItem($eventId: ID!, $input: CreateItemInput!) {
    createItem(eventId: $eventId, input: $input) {
      id
      name
      description
      category
      appliesToMode
      assignmentScope
      quantityLimitMode
      quantityLimit
      color
      icon
      sortOrder
      status
      dates { id name }
      targetGuestlists { id name status }
    }
  }
`;

const UPDATE_ITEM = /* GraphQL */ `
  mutation UpdateItem($itemId: ID!, $input: UpdateItemInput!) {
    updateItem(itemId: $itemId, input: $input) {
      id
      name
      description
      category
      appliesToMode
      assignmentScope
      quantityLimitMode
      quantityLimit
      color
      icon
      dates { id }
      targetGuestlists { id }
    }
  }
`;

const ITEM_EVENT_QUERY = /* GraphQL */ `
  query ItemEvent($id: ID!) {
    item(id: $id) {
      id
      event { id scheduleState }
    }
  }
`;

const ACTIVATE_EVENT = /* GraphQL */ `
  mutation ActivateEvent($eventId: ID!) {
    activateEvent(eventId: $eventId) { id }
  }
`;

const ARCHIVE_ITEM = /* GraphQL */ `
  mutation ArchiveItem($itemId: ID!) {
    archiveItem(itemId: $itemId) { id status }
  }
`;

const RESTORE_ITEM = /* GraphQL */ `
  mutation RestoreItem($itemId: ID!) {
    restoreItem(itemId: $itemId) { id status sortOrder }
  }
`;

const REORDER_ITEMS = /* GraphQL */ `
  mutation ReorderItems($eventId: ID!, $input: ReorderItemsInput!) {
    reorderItems(eventId: $eventId, input: $input) { id sortOrder status }
  }
`;

const EVENT_ITEMS = /* GraphQL */ `
  query EventItems($eventId: ID!, $filter: ItemsFilter) {
    event(id: $eventId) {
      id
      items(filter: $filter) {
        id
        name
        sortOrder
        status
        dates { id }
        targetGuestlists { id }
      }
    }
  }
`;

const ITEM_QUERY = /* GraphQL */ `
  query Item($id: ID!) {
    item(id: $id) { id name }
  }
`;

const REMOVE_EVENT_DATE = /* GraphQL */ `
  mutation RemoveEventDate($eventDateId: ID!) {
    removeEventDate(eventDateId: $eventDateId)
  }
`;

type ItemResult = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  appliesToMode: string;
  assignmentScope: string;
  quantityLimitMode: string;
  quantityLimit: number | null;
  color: string | null;
  icon: string | null;
  sortOrder: number;
  status: string;
  dates: Array<{ id: string; name?: string | null }>;
  targetGuestlists: Array<{ id: string; name?: string; status?: string }>;
};

describeWithTestApp("item resolvers", (getTestApp) => {
  let testApp: TestApp;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
  });

  it("manages item lifecycle, targeting, reorder, date removal blocking, and activity metadata", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Items Launch",
    });
    const firstDate = await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: event.id,
      startsAt: futureIso(2),
      endsAt: futureIso(3),
      name: "Opening",
    });
    const secondDate = await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: event.id,
      startsAt: futureIso(4),
      endsAt: futureIso(5),
      name: "Closing",
    });
    const vip = await createGuestlist(testApp, owner.auth, event.id, "VIP");
    const crew = await createGuestlist(testApp, owner.auth, event.id, "Crew");

    const created = await createItem(testApp, owner.auth, event.id, {
      name: "VIP pass",
      description: "  Entry pass  ",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
      assignmentScope: "ATTENDEES_AND_ORDERS",
      quantityLimitMode: "TOTAL",
      quantityLimit: 25,
      color: "#abc",
      icon: "ticket",
      eventDateIds: [firstDate.id],
      guestlistIds: [vip.id],
    });
    expect(created).toMatchObject({
      name: "VIP pass",
      description: "Entry pass",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
      assignmentScope: "ATTENDEES_AND_ORDERS",
      quantityLimitMode: "TOTAL",
      quantityLimit: 25,
      color: "#AABBCC",
      icon: "ticket",
      sortOrder: 0,
      status: "ACTIVE",
    });
    expect(created.dates.map((date) => date.id)).toEqual([firstDate.id]);
    expect(created.targetGuestlists.map((guestlist) => guestlist.id)).toEqual([
      vip.id,
    ]);

    const blockedDateRemoval = await postGraphQL({
      app: testApp.app,
      query: REMOVE_EVENT_DATE,
      variables: { eventDateId: firstDate.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(blockedDateRemoval, "INVALID_INPUT");

    const updated = await postGraphQL<{ updateItem: ItemResult }>({
      app: testApp.app,
      query: UPDATE_ITEM,
      variables: {
        itemId: created.id,
        input: {
          description: "Updated text",
          appliesToMode: "SPECIFIC_DATES",
          assignmentScope: "ORDERS",
          quantityLimitMode: "UNLIMITED",
          quantityLimit: null,
          color: null,
          icon: null,
          eventDateIds: [secondDate.id],
          guestlistIds: [crew.id],
        },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(updated);
    expect(updated.data?.updateItem).toMatchObject({
      description: "Updated text",
      assignmentScope: "ORDERS",
      quantityLimitMode: "UNLIMITED",
      quantityLimit: null,
      color: null,
      icon: null,
    });
    expect(updated.data?.updateItem.dates.map((date) => date.id)).toEqual([
      secondDate.id,
    ]);
    expect(
      updated.data?.updateItem.targetGuestlists.map(
        (guestlist) => guestlist.id,
      ),
    ).toEqual([crew.id]);

    const unblockedDateRemoval = await postGraphQL({
      app: testApp.app,
      query: REMOVE_EVENT_DATE,
      variables: { eventDateId: firstDate.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(unblockedDateRemoval);

    const second = await createItem(testApp, owner.auth, event.id, {
      name: "Meal voucher",
      category: "VOUCHER",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    expect(second.dates).toEqual([]);
    expect(second.targetGuestlists).toEqual([]);

    const defaultListBeforeArchive = await postGraphQL<{
      event: { items: Array<{ id: string; status: string }> };
    }>({
      app: testApp.app,
      query: EVENT_ITEMS,
      variables: { eventId: event.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(defaultListBeforeArchive);
    expect(
      defaultListBeforeArchive.data?.event.items.map((item) => item.id),
    ).toEqual([created.id, second.id]);

    const reordered = await postGraphQL<{
      reorderItems: Array<{ id: string; sortOrder: number }>;
    }>({
      app: testApp.app,
      query: REORDER_ITEMS,
      variables: {
        eventId: event.id,
        input: { itemIds: [second.id, created.id] },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(reordered);
    expect(reordered.data?.reorderItems.map((item) => item.id)).toEqual([
      second.id,
      created.id,
    ]);
    expect(reordered.data?.reorderItems.map((item) => item.sortOrder)).toEqual([
      0, 1,
    ]);

    const archived = await postGraphQL<{ archiveItem: { status: string } }>({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: created.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archived);
    expect(archived.data?.archiveItem.status).toBe("ARCHIVED");

    const archivedList = await postGraphQL<{
      event: { items: Array<{ id: string; status: string }> };
    }>({
      app: testApp.app,
      query: EVENT_ITEMS,
      variables: {
        eventId: event.id,
        filter: { status: "ARCHIVED", includeArchived: true },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archivedList);
    expect(archivedList.data?.event.items).toEqual([
      expect.objectContaining({ id: created.id, status: "ARCHIVED" }),
    ]);
    const allList = await postGraphQL<{
      event: { items: Array<{ id: string; status: string }> };
    }>({
      app: testApp.app,
      query: EVENT_ITEMS,
      variables: {
        eventId: event.id,
        filter: { includeArchived: true },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(allList);
    expect(allList.data?.event.items).toEqual([
      expect.objectContaining({ id: second.id, status: "ACTIVE" }),
      expect.objectContaining({ id: created.id, status: "ARCHIVED" }),
    ]);
    const defaultListAfterArchive = await postGraphQL<{
      event: { items: Array<{ id: string; status: string }> };
    }>({
      app: testApp.app,
      query: EVENT_ITEMS,
      variables: { eventId: event.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(defaultListAfterArchive);
    expect(
      defaultListAfterArchive.data?.event.items.map((item) => item.id),
    ).toEqual([second.id]);

    const restored = await postGraphQL<{ restoreItem: { status: string } }>({
      app: testApp.app,
      query: RESTORE_ITEM,
      variables: { itemId: created.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(restored);
    expect(restored.data?.restoreItem.status).toBe("ACTIVE");

    const rows = await testApp.repos.activityLog.listWorkspaceFeed({
      workspaceId,
      filter: {},
      cursor: null,
      limit: 20,
      accessibleEventIds: [event.id],
      includeAllWorkspaceEvents: true,
    });
    const activityTypes = rows.rows.map((row) => row.type);
    expect(activityTypes).toEqual(
      expect.arrayContaining([
        "item.created",
        "item.updated",
        "item.reordered",
        "item.archived",
        "item.restored",
      ]),
    );
    const updateActivity = rows.rows.find((row) => row.type === "item.updated");
    expect(updateActivity?.metadata).toMatchObject({
      description: { changed: true },
      assignment_scope: { from: "attendees_and_orders", to: "orders" },
      quantity_limit_mode: { from: "total", to: "unlimited" },
      quantity_limit: { from: 25, to: null },
      color: { from: "#AABBCC", to: null },
      icon: { from: "ticket", to: null },
      added: [secondDate.id],
      removed: [firstDate.id],
      guestlists: { added: [crew.id], removed: [vip.id] },
    });
    const reorderActivity = rows.rows.find(
      (row) => row.type === "item.reordered",
    );
    expect(reorderActivity?.targetType).toBe("event");
    expect(reorderActivity?.metadata).toEqual({
      ordered_ids: [second.id, created.id],
    });
  });

  it("item event field derives schedule state", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Schedule State Items",
    });
    await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: event.id,
      startsAt: futureIso(2),
      endsAt: futureIso(3),
      name: "Opening",
    });
    await postGraphQL({
      app: testApp.app,
      query: ACTIVATE_EVENT,
      variables: { eventId: event.id },
      headers: owner.auth,
    });

    const created = await createItem(testApp, owner.auth, event.id, {
      name: "Credential",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    const body = await postGraphQL<{
      item: { event: { id: string; scheduleState: string | null } } | null;
    }>({
      app: testApp.app,
      query: ITEM_EVENT_QUERY,
      variables: { id: created.id },
      headers: owner.auth,
    });

    expectNoGraphQLErrors(body);
    expect(body.data?.item?.event).toEqual({
      id: event.id,
      scheduleState: "UPCOMING",
    });
  });

  it("rejects invalid date scope, guestlist targeting, quantity, color, and archived-event writes", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createProGraphQLWorkspace(testApp, owner.auth);
    const firstEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Primary",
    });
    const otherEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Other",
    });
    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Other Workspace",
    );
    const crossWorkspaceEvent = await createGraphQLEvent(
      testApp.app,
      owner.auth,
      {
        workspaceId: otherWorkspaceId,
        name: "Cross Workspace",
      },
    );
    const firstDate = await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: firstEvent.id,
      startsAt: futureIso(2),
      endsAt: futureIso(3),
    });
    const otherDate = await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: otherEvent.id,
      startsAt: futureIso(4),
      endsAt: futureIso(5),
    });
    const crossWorkspaceDate = await createGraphQLEventDate(
      testApp.app,
      owner.auth,
      {
        eventId: crossWorkspaceEvent.id,
        startsAt: futureIso(6),
        endsAt: futureIso(7),
      },
    );
    const deletedDate = await createGraphQLEventDate(testApp.app, owner.auth, {
      eventId: firstEvent.id,
      startsAt: futureIso(8),
      endsAt: futureIso(9),
    });
    const firstGuestlist = await createGuestlist(
      testApp,
      owner.auth,
      firstEvent.id,
      "VIP",
    );
    const otherGuestlist = await createGuestlist(
      testApp,
      owner.auth,
      otherEvent.id,
      "Crew",
    );
    const crossWorkspaceGuestlist = await createGuestlist(
      testApp,
      owner.auth,
      crossWorkspaceEvent.id,
      "Partners",
    );
    const deletedGuestlist = await createGuestlist(
      testApp,
      owner.auth,
      firstEvent.id,
      "Deleted",
    );
    await testApp
      .getDb()
      .delete(eventDates)
      .where(eq(eventDates.id, deletedDate.id));
    await testApp
      .getDb()
      .update(guestlists)
      .set({ deletedAt: new Date() })
      .where(eq(guestlists.id, deletedGuestlist.id));

    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Cross-date",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
      eventDateIds: [otherDate.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Cross-workspace-date",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
      eventDateIds: [crossWorkspaceDate.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Missing-date",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
      eventDateIds: [randomUUID()],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Deleted-date",
      category: "ACCESS",
      appliesToMode: "SPECIFIC_DATES",
      eventDateIds: [deletedDate.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Cross-guestlist",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      guestlistIds: [otherGuestlist.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Cross-workspace-guestlist",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      guestlistIds: [crossWorkspaceGuestlist.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Missing-guestlist",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      guestlistIds: [randomUUID()],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Deleted-guestlist",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      guestlistIds: [deletedGuestlist.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Duplicate guestlists",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      guestlistIds: [firstGuestlist.id, firstGuestlist.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Date on all dates",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      eventDateIds: [firstDate.id],
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Zero limit",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      quantityLimit: 0,
    });
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Bad color",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
      color: "red",
    });

    await testApp
      .getDb()
      .update(events)
      .set({ status: "archived" })
      .where(eq(events.id, firstEvent.id));
    await expectInvalidCreate(testApp, owner.auth, firstEvent.id, {
      name: "Archived event write",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
  });

  it("requires authentication before item mutation validation or event lookup", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Auth ordering",
    });

    const createExistingEvent = await postGraphQL({
      app: testApp.app,
      query: CREATE_ITEM,
      variables: {
        eventId: event.id,
        input: {
          name: "Unauthenticated create",
          category: "ACCESS",
          appliesToMode: "NOT_DATE_SPECIFIC",
        },
      },
    });
    expectGraphQLErrorCode(createExistingEvent, "UNAUTHENTICATED");

    const createMissingEvent = await postGraphQL({
      app: testApp.app,
      query: CREATE_ITEM,
      variables: {
        eventId: randomUUID(),
        input: {
          name: "Unauthenticated missing event",
          category: "ACCESS",
          appliesToMode: "NOT_DATE_SPECIFIC",
        },
      },
    });
    expectGraphQLErrorCode(createMissingEvent, "UNAUTHENTICATED");

    const reorderMalformedInput = await postGraphQL({
      app: testApp.app,
      query: REORDER_ITEMS,
      variables: {
        eventId: event.id,
        input: { itemIds: [] },
      },
    });
    expectGraphQLErrorCode(reorderMalformedInput, "UNAUTHENTICATED");
  });

  it("enforces item.view and item.create separately from event.view", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Permissioned",
    });
    const item = await createItem(testApp, owner.auth, event.id, {
      name: "Visible item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    const viewer = await registerGraphQLUser(testApp.app);
    const db = testApp.getDb();
    const [workspaceRole] = await db
      .insert(roles)
      .values({
        workspaceId,
        scope: "workspace",
        name: "No workspace permissions",
        permissions: [],
      })
      .returning();
    const [eventRole] = await db
      .insert(roles)
      .values({
        workspaceId,
        scope: "event",
        name: "Event only",
        permissions: ["event.view"],
      })
      .returning();
    if (!workspaceRole || !eventRole) throw new Error("role setup failed");
    const membership = await insertTestMembership(db, {
      workspaceId,
      userId: viewer.id,
      roleId: workspaceRole.id,
    });
    await insertTestEventMembership(db, {
      workspaceId,
      eventId: event.id,
      workspaceMembershipId: membership.id,
      roleId: eventRole.id,
      createdBy: owner.id,
    });

    const listWithoutItemView = await postGraphQL({
      app: testApp.app,
      query: EVENT_ITEMS,
      variables: { eventId: event.id },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(listWithoutItemView, "FORBIDDEN");

    const itemWithoutItemView = await postGraphQL({
      app: testApp.app,
      query: ITEM_QUERY,
      variables: { id: item.id },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(itemWithoutItemView, "FORBIDDEN");

    await db
      .update(roles)
      .set({ permissions: ["event.view", "item.view"] })
      .where(eq(roles.id, eventRole.id));

    const listWithItemView = await postGraphQL<{
      event: { items: Array<{ id: string }> };
    }>({
      app: testApp.app,
      query: EVENT_ITEMS,
      variables: { eventId: event.id },
      headers: viewer.auth,
    });
    expectNoGraphQLErrors(listWithItemView);
    expect(listWithItemView.data?.event.items.map((row) => row.id)).toEqual([
      item.id,
    ]);

    const deniedCreate = await postGraphQL({
      app: testApp.app,
      query: CREATE_ITEM,
      variables: {
        eventId: event.id,
        input: {
          name: "Denied create",
          category: "ACCESS",
          appliesToMode: "NOT_DATE_SPECIFIC",
        },
      },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(deniedCreate, "FORBIDDEN");

    const second = await createItem(testApp, owner.auth, event.id, {
      name: "Second item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    const deniedUpdate = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ITEM,
      variables: { itemId: item.id, input: { name: "Denied update" } },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(deniedUpdate, "FORBIDDEN");
    const deniedArchive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: item.id },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(deniedArchive, "FORBIDDEN");
    const archived = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: item.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archived);
    const deniedRestore = await postGraphQL({
      app: testApp.app,
      query: RESTORE_ITEM,
      variables: { itemId: item.id },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(deniedRestore, "FORBIDDEN");
    const deniedReorder = await postGraphQL({
      app: testApp.app,
      query: REORDER_ITEMS,
      variables: {
        eventId: event.id,
        input: { itemIds: [second.id] },
      },
      headers: viewer.auth,
    });
    expectGraphQLErrorCode(deniedReorder, "FORBIDDEN");
  });

  it("records no activity for no-op updates/reorders and rejects invalid transitions", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "No-op checks",
    });
    const first = await createItem(testApp, owner.auth, event.id, {
      name: "First item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    const second = await createItem(testApp, owner.auth, event.id, {
      name: "Second item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    const updateCountBefore = await countActivity(testApp, "item.updated");
    const noOpUpdate = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ITEM,
      variables: { itemId: first.id, input: { name: first.name } },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(noOpUpdate);
    expect(await countActivity(testApp, "item.updated")).toBe(
      updateCountBefore,
    );

    const reorderCountBefore = await countActivity(testApp, "item.reordered");
    const noOpReorder = await postGraphQL({
      app: testApp.app,
      query: REORDER_ITEMS,
      variables: {
        eventId: event.id,
        input: { itemIds: [first.id, second.id] },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(noOpReorder);
    expect(await countActivity(testApp, "item.reordered")).toBe(
      reorderCountBefore,
    );

    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: first.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archive);
    const archiveCount = await countActivity(testApp, "item.archived");
    const archiveAgain = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: first.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(archiveAgain, "INVALID_INPUT");
    expect(await countActivity(testApp, "item.archived")).toBe(archiveCount);

    const restoreActive = await postGraphQL({
      app: testApp.app,
      query: RESTORE_ITEM,
      variables: { itemId: second.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(restoreActive, "INVALID_INPUT");
    expect(await countActivity(testApp, "item.restored")).toBe(0);

    await testApp
      .getDb()
      .update(events)
      .set({ status: "archived" })
      .where(eq(events.id, event.id));

    await expectInvalidMutation(testApp, owner.auth, UPDATE_ITEM, {
      itemId: second.id,
      input: { name: "Archived event update" },
    });
    await expectInvalidMutation(testApp, owner.auth, ARCHIVE_ITEM, {
      itemId: second.id,
    });
    await expectInvalidMutation(testApp, owner.auth, RESTORE_ITEM, {
      itemId: first.id,
    });
    await expectInvalidMutation(testApp, owner.auth, REORDER_ITEMS, {
      eventId: event.id,
      input: { itemIds: [second.id] },
    });

    await testApp
      .getDb()
      .update(events)
      .set({ deletedAt: new Date() })
      .where(eq(events.id, event.id));
    const deletedEventUpdate = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ITEM,
      variables: { itemId: second.id, input: { name: "Deleted event update" } },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(deletedEventUpdate, "NOT_FOUND");
  });

  it("rejects reorder inputs that do not exactly match active item ids", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createProGraphQLWorkspace(testApp, owner.auth);
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Reorder validation",
    });
    const otherEvent = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Foreign event",
    });
    const first = await createItem(testApp, owner.auth, event.id, {
      name: "First item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    const second = await createItem(testApp, owner.auth, event.id, {
      name: "Second item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    const third = await createItem(testApp, owner.auth, event.id, {
      name: "Third item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    const foreign = await createItem(testApp, owner.auth, otherEvent.id, {
      name: "Foreign item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    await expectInvalidMutation(testApp, owner.auth, REORDER_ITEMS, {
      eventId: event.id,
      input: { itemIds: [first.id, second.id] },
    });
    await expectInvalidMutation(testApp, owner.auth, REORDER_ITEMS, {
      eventId: event.id,
      input: { itemIds: [first.id, first.id, second.id] },
    });
    await expectInvalidMutation(testApp, owner.auth, REORDER_ITEMS, {
      eventId: event.id,
      input: { itemIds: [first.id, second.id, foreign.id] },
    });

    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: third.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archive);
    await expectInvalidMutation(testApp, owner.auth, REORDER_ITEMS, {
      eventId: event.id,
      input: { itemIds: [first.id, second.id, third.id] },
    });

    const deleted = await createItem(testApp, owner.auth, event.id, {
      name: "Deleted item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    await testApp
      .getDb()
      .update(items)
      .set({ deletedAt: new Date() })
      .where(eq(items.id, deleted.id));
    await expectInvalidMutation(testApp, owner.auth, REORDER_ITEMS, {
      eventId: event.id,
      input: { itemIds: [first.id, second.id, deleted.id] },
    });
  });

  it("treats ownership-chain integrity mismatches as failures", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    const otherWorkspaceId = await createGraphQLWorkspace(
      testApp.app,
      owner.auth,
      "Integrity workspace",
    );
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Integrity",
    });
    const item = await createItem(testApp, owner.auth, event.id, {
      name: "Mismatched item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    await testApp
      .getDb()
      .update(items)
      .set({ workspaceId: otherWorkspaceId })
      .where(eq(items.id, item.id));
    const mismatchedItem = await postGraphQL({
      app: testApp.app,
      query: ITEM_QUERY,
      variables: { id: item.id },
      headers: owner.auth,
    });
    expectGraphQLErrorCode(mismatchedItem, "INTERNAL_SERVER_ERROR");
  });

  it("does not introduce an item plan or entitlement gate", async () => {
    const owner = await registerGraphQLUser(testApp.app);
    const workspaceId = await createGraphQLWorkspace(testApp.app, owner.auth);
    await testApp.repos.workspaceBilling.setOverLimit({
      workspaceId,
      overLimit: true,
    });
    const event = await createGraphQLEvent(testApp.app, owner.auth, {
      workspaceId,
      name: "Over limit items",
    });

    const first = await createItem(testApp, owner.auth, event.id, {
      name: "First item",
      category: "ACCESS",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });
    const second = await createItem(testApp, owner.auth, event.id, {
      name: "Second item",
      category: "VOUCHER",
      appliesToMode: "NOT_DATE_SPECIFIC",
    });

    const update = await postGraphQL({
      app: testApp.app,
      query: UPDATE_ITEM,
      variables: { itemId: first.id, input: { quantityLimit: 10 } },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(update);
    const reorder = await postGraphQL({
      app: testApp.app,
      query: REORDER_ITEMS,
      variables: {
        eventId: event.id,
        input: { itemIds: [second.id, first.id] },
      },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(reorder);
    const archive = await postGraphQL({
      app: testApp.app,
      query: ARCHIVE_ITEM,
      variables: { itemId: first.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(archive);
    const restore = await postGraphQL({
      app: testApp.app,
      query: RESTORE_ITEM,
      variables: { itemId: first.id },
      headers: owner.auth,
    });
    expectNoGraphQLErrors(restore);
  });
});

const createGuestlist = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  name: string,
): Promise<{ id: string }> => {
  const body = await postGraphQL<{ createGuestlist: { id: string } }>({
    app: testApp.app,
    query: CREATE_GUESTLIST,
    variables: { eventId, input: { name } },
    headers,
  });
  expectNoGraphQLErrors(body);
  const id = body.data?.createGuestlist.id;
  if (!id) throw new Error("guestlist not created");
  return { id };
};

const createItem = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  input: Record<string, unknown>,
): Promise<ItemResult> => {
  const body = await postGraphQL<{ createItem: ItemResult }>({
    app: testApp.app,
    query: CREATE_ITEM,
    variables: { eventId, input },
    headers,
  });
  expectNoGraphQLErrors(body);
  const item = body.data?.createItem;
  if (!item) throw new Error("item not created");
  return item;
};

const expectInvalidCreate = async (
  testApp: TestApp,
  headers: AuthHeaders,
  eventId: string,
  input: Record<string, unknown>,
): Promise<void> => {
  const body = await postGraphQL({
    app: testApp.app,
    query: CREATE_ITEM,
    variables: { eventId, input },
    headers,
  });
  expectGraphQLErrorCode(body, "INVALID_INPUT");
};

const expectInvalidMutation = async (
  testApp: TestApp,
  headers: AuthHeaders,
  query: string,
  variables: Record<string, unknown>,
): Promise<void> => {
  const body = await postGraphQL({
    app: testApp.app,
    query,
    variables,
    headers,
  });
  expectGraphQLErrorCode(body, "INVALID_INPUT");
};

const countActivity = async (
  testApp: TestApp,
  type: string,
): Promise<number> => {
  const rows = await testApp
    .getDb()
    .select()
    .from(activityLog)
    .where(eq(activityLog.type, type));
  return rows.length;
};

const futureIso = (hoursFromNow: number): string =>
  new Date(Date.now() + hoursFromNow * 60 * 60_000).toISOString();
