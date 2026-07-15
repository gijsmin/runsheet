import { randomUUID } from "node:crypto";
import {
  activityLog,
  assignedItems as assignedItemsTable,
} from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";

/**
 * Assigned-item assign/remove coverage. Covers the eligibility matrix (deleted
 * item / scope excludes attendees / guestlist not targeted / wrong-event-or-out-
 * of-scope date), quantity -> N rows, soft-delete remove, and the permission-aware
 * approval default: a plain assign defaults to `approved` when the caller holds
 * `item.approve` and `pending` otherwise; an explicit `approvalIntent` always
 * wins, and `APPROVED` requires `item.approve`, so an assign-only caller is
 * FORBIDDEN and writes nothing.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const ASSIGN = /* GraphQL */ `
  mutation Assign($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) {
      id
      assignedItems { id status item { id } eventDate { id } }
    }
  }
`;
const ASSIGN_VERSION = /* GraphQL */ `
  mutation AssignVersion($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) { id version }
  }
`;
const ATTENDEE_VERSION = /* GraphQL */ `
  query AttendeeVersion($id: ID!) {
    attendee(id: $id) { id version }
  }
`;
const REMOVE = /* GraphQL */ `
  mutation Remove($assignedItemId: ID!) {
    removeAssignedItem(assignedItemId: $assignedItemId) {
      id assignedItems { id }
    }
  }
`;
const ATTENDEE_ASSIGNED_ITEMS = /* GraphQL */ `
  query Assigned($attendeeId: ID!) {
    attendee(id: $attendeeId) {
      id
      assignedItems { id status item { id } eventDate { id } }
    }
  }
`;

type AssignedRow = {
  id: string;
  status: string;
  item: { id: string };
  eventDate: { id: string } | null;
};

describeWithTestApp("assign/remove item (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let crewAttendeeId: string;
  // A second event date the `dated` item is NOT scoped to (the fixture event is
  // single-date by default), used for the out-of-scope assignment check.
  let outOfScopeDateId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    // Create the attendee while the event is still single-date (auto-assigns
    // Day 1), then add a second date the attendee does NOT attend.
    crewAttendeeId = await createCrewAttendee();
    const secondDate = await testApp.repos.eventDates.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      startsAt: new Date(Date.now() + 72 * 60 * 60_000),
      endsAt: new Date(Date.now() + 76 * 60 * 60_000),
      name: "Day 2",
    });
    outOfScopeDateId = secondDate.id;
  });

  const createCrewAttendee = async (): Promise<string> => {
    const body = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Assignee",
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    return body.data?.createAttendee.id ?? "";
  };

  const assign = (
    input: Record<string, unknown>,
    attendeeId = crewAttendeeId,
    headers = fixture.owner.auth,
  ) =>
    postGraphQL<{ assignItem: { assignedItems: AssignedRow[] } }>({
      app: testApp.app,
      query: ASSIGN,
      variables: { attendeeId, input },
      headers,
    });

  const assignedItemActivityCount = async (
    attendeeId = crewAttendeeId,
  ): Promise<number> => {
    const rows = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetType, "attendee"),
          eq(activityLog.targetId, attendeeId),
        ),
      );
    return rows.filter((r) => r.type === "assigned_item.created").length;
  };

  it("defaults to approved per unit when the caller can approve (permission-aware)", async () => {
    // The Owner fixture holds `item.approve`, so an assign with no explicit
    // `approvalIntent` defaults to `approved`.
    const body = await assign({ itemId: fixture.items.open.id, quantity: 3 });
    expectNoGraphQLErrors(body);
    const rows = body.data?.assignItem.assignedItems ?? [];
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.status === "APPROVED")).toBe(true);
    expect(rows.every((r) => r.item.id === fixture.items.open.id)).toBe(true);

    // Persisted rows confirm one row = one unit, all approved.
    const persisted = await testApp.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [crewAttendeeId],
    });
    expect(persisted).toHaveLength(3);
    expect(persisted.every((r) => r.status === "approved")).toBe(true);
  });

  it("honors an explicit PENDING_REVIEW intent even when the caller can approve", async () => {
    // Explicit intent always wins over the permission-aware default, so an Owner
    // (who could approve) can still create review-first `pending` rows.
    const body = await assign({
      itemId: fixture.items.open.id,
      approvalIntent: "PENDING_REVIEW",
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.assignedItems[0]?.status).toBe("PENDING");

    const persisted = await testApp.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [crewAttendeeId],
    });
    expect(persisted.every((r) => r.status === "pending")).toBe(true);
  });

  const createdActivity = (attendeeId = crewAttendeeId) =>
    testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(
        and(
          eq(activityLog.targetType, "attendee"),
          eq(activityLog.targetId, attendeeId),
          eq(activityLog.type, "assigned_item.created"),
        ),
      );

  it("groups a quantity>1 assign under one group id with denylist-safe snapshots", async () => {
    const body = await assign({ itemId: fixture.items.open.id, quantity: 3 });
    expectNoGraphQLErrors(body);

    const rows = await createdActivity();
    expect(rows).toHaveLength(3);
    const groupIds = new Set(
      rows.map((r) => (r.metadata as Record<string, unknown>).group_id),
    );
    expect(groupIds.size).toBe(1);
    expect([...groupIds][0]).toBeTruthy();
    for (const r of rows) {
      const md = r.metadata as Record<string, unknown>;
      expect(md.item_name).toBe("Wristband");
      expect(md.event_date_id).toBeNull();
      expect(md.event_date_label).toBeNull();
      expect(md.status).toBe("approved");
      expect(() => assertSafeActivityMetadata(md)).not.toThrow();
    }
  });

  it("snapshots the event-date label for a dated assignment", async () => {
    const body = await assign({
      itemId: fixture.items.dated.id,
      eventDateId: fixture.eventDates[0]?.id,
    });
    expectNoGraphQLErrors(body);

    const [recorded] = await createdActivity();
    const md = recorded?.metadata as Record<string, unknown>;
    expect(md?.item_name).toBe("Day-1 meal voucher");
    expect(md?.event_date_id).toBe(fixture.eventDates[0]?.id);
    expect(md?.event_date_label).toBe("Day 1");
  });

  it("creates approved rows when approvalIntent is APPROVED and the caller can approve", async () => {
    const body = await assign({
      itemId: fixture.items.open.id,
      quantity: 2,
      approvalIntent: "APPROVED",
    });
    expectNoGraphQLErrors(body);
    const rows = body.data?.assignItem.assignedItems ?? [];
    expect(rows).toHaveLength(2);
    expect(rows.every((r) => r.status === "APPROVED")).toBe(true);

    const persisted = await testApp.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [crewAttendeeId],
    });
    expect(persisted.every((r) => r.status === "approved")).toBe(true);
  });

  it("defaults to pending when an assign-only caller cannot approve (permission-aware)", async () => {
    // `item_assigner` holds `item.assign` but not `item.approve`, so the
    // permission-aware default is `pending`.
    const assigner = await seedAttendeeViewer(
      testApp,
      fixture,
      "item_assigner",
    );
    const body = await assign(
      { itemId: fixture.items.open.id },
      crewAttendeeId,
      assigner.auth,
    );
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.assignedItems[0]?.status).toBe("PENDING");
  });

  it("forbids an assign-only role from creating approved rows and writes nothing", async () => {
    const assigner = await seedAttendeeViewer(
      testApp,
      fixture,
      "item_assigner",
    );
    const body = await assign(
      { itemId: fixture.items.open.id, approvalIntent: "APPROVED" },
      crewAttendeeId,
      assigner.auth,
    );
    expectGraphQLErrorCode(body, "FORBIDDEN");

    // No assigned row and no activity were written on the denied attempt.
    const persisted = await testApp.repos.assignedItems.listByAttendeeIds({
      attendeeIds: [crewAttendeeId],
    });
    expect(persisted).toHaveLength(0);
    expect(await assignedItemActivityCount()).toBe(0);
  });

  it("applies the approval intent to a dated item's date group", async () => {
    const body = await assign({
      itemId: fixture.items.dated.id,
      eventDateId: fixture.eventDates[0]?.id,
      approvalIntent: "APPROVED",
    });
    expectNoGraphQLErrors(body);
    const row = body.data?.assignItem.assignedItems[0];
    expect(row?.status).toBe("APPROVED");
    expect(row?.eventDate?.id).toBe(fixture.eventDates[0]?.id);
  });

  it("defaults quantity to a single row", async () => {
    const body = await assign({ itemId: fixture.items.open.id });
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.assignedItems).toHaveLength(1);
  });

  it("replays a clientOperationId instead of assigning a second time", async () => {
    // The lost-response case for an offline client: without a dedupe key the
    // retry silently doubles the units, which no other item mutation can do.
    const clientOperationId = randomUUID();
    const input = {
      itemId: fixture.items.open.id,
      quantity: 2,
      clientOperationId,
    };

    const first = await assign(input);
    expectNoGraphQLErrors(first);
    expect(first.data?.assignItem.assignedItems).toHaveLength(2);

    const replay = await assign(input);
    expectNoGraphQLErrors(replay);
    expect(replay.data?.assignItem.assignedItems).toHaveLength(2);
    expect(await assignedItemActivityCount()).toBe(2);
  });

  it("rejects an operation id reused with a different payload", async () => {
    const clientOperationId = randomUUID();
    const first = await assign({
      itemId: fixture.items.open.id,
      clientOperationId,
    });
    expectNoGraphQLErrors(first);

    const mismatched = await assign({
      itemId: fixture.items.open.id,
      quantity: 3,
      clientOperationId,
    });
    expectGraphQLErrorCode(mismatched, "CONFLICT");
  });

  it("returns the attendee's post-assign version, not the one it loaded", async () => {
    // An offline client rebases its queued edits on the version it gets back;
    // a stale one manufactures a conflict on its next update.
    const before = await postGraphQL<{ attendee: { version: number } }>({
      app: testApp.app,
      query: ATTENDEE_VERSION,
      variables: { id: crewAttendeeId },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(before);
    const loaded = before.data?.attendee.version ?? 0;

    const body = await postGraphQL<{ assignItem: { version: number } }>({
      app: testApp.app,
      query: ASSIGN_VERSION,
      variables: {
        attendeeId: crewAttendeeId,
        input: { itemId: fixture.items.open.id },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.version).toBeGreaterThan(loaded);
  });

  it("exposes all non-deleted assigned-item statuses in attendee detail", async () => {
    const approved = await assign({
      itemId: fixture.items.open.id,
      approvalIntent: "APPROVED",
    });
    expectNoGraphQLErrors(approved);
    const approvedId = approved.data?.assignItem.assignedItems[0]?.id ?? "";

    const base = {
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId: crewAttendeeId,
      itemId: fixture.items.open.id,
      createdBy: fixture.owner.id,
    } as const;
    const pending = await testApp.repos.assignedItems.create({
      ...base,
      status: "pending",
    });
    const revoked = await testApp.repos.assignedItems.create({
      ...base,
      status: "revoked",
    });
    const removed = await testApp.repos.assignedItems.create({
      ...base,
      status: "approved",
    });
    await testApp.repos.assignedItems.softDelete({ id: removed.id });

    const body = await postGraphQL<{
      attendee: { assignedItems: AssignedRow[] };
    }>({
      app: testApp.app,
      query: ATTENDEE_ASSIGNED_ITEMS,
      variables: { attendeeId: crewAttendeeId },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(body);
    const rows = body.data?.attendee.assignedItems ?? [];
    const statusById = new Map(rows.map((row) => [row.id, row.status]));

    // Every non-deleted lifecycle status is surfaced; the dashboard hides
    // revoked client-side. The soft-deleted row is never returned.
    expect(statusById.get(approvedId)).toBe("APPROVED");
    expect(statusById.get(pending.id)).toBe("PENDING");
    expect(statusById.get(revoked.id)).toBe("REVOKED");
    expect(statusById.has(removed.id)).toBe(false);
  });

  it("assigns a guestlist-targeted item to an attendee in that guestlist", async () => {
    const body = await assign({ itemId: fixture.items.crewOnly.id });
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.assignedItems[0]?.item.id).toBe(
      fixture.items.crewOnly.id,
    );
  });

  it("rejects a deleted item with INVALID_INPUT", async () => {
    const body = await assign({ itemId: fixture.items.deleted.id });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects an item whose assignment scope excludes attendees", async () => {
    const body = await assign({ itemId: fixture.items.ordersScoped.id });
    expectGraphQLErrorCode(body, "ASSIGNED_ITEM_SCOPE_UNAVAILABLE");
  });

  it("rejects an item not targeted to the attendee's guestlist", async () => {
    // vipOnly is targeted to VIP; the attendee is on Crew.
    const body = await assign({ itemId: fixture.items.vipOnly.id });
    expectGraphQLErrorCode(body, "ASSIGNED_ITEM_GUESTLIST_UNAVAILABLE");
  });

  it("rejects a date on a not-date-specific item", async () => {
    const body = await assign({
      itemId: fixture.items.open.id,
      eventDateId: fixture.eventDates[0]?.id,
    });
    expectGraphQLErrorCode(body, "ASSIGNED_ITEM_DATE_UNAVAILABLE");
  });

  it("rejects a date-specific item without an event date", async () => {
    const body = await assign({ itemId: fixture.items.dated.id });
    expectGraphQLErrorCode(body, "ASSIGNED_ITEM_DATE_REQUIRED");
  });

  it("rejects an event date outside a dated item's scope", async () => {
    // `dated` is scoped to Day 1; the attendee does not attend Day 2 either, so
    // the assignment is rejected as date-unavailable.
    const body = await assign({
      itemId: fixture.items.dated.id,
      eventDateId: outOfScopeDateId,
    });
    expectGraphQLErrorCode(body, "ASSIGNED_ITEM_DATE_UNAVAILABLE");
  });

  it("accepts an in-scope event date on a dated item", async () => {
    const body = await assign({
      itemId: fixture.items.dated.id,
      eventDateId: fixture.eventDates[0]?.id,
    });
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.assignedItems[0]?.eventDate?.id).toBe(
      fixture.eventDates[0]?.id,
    );
  });

  it("rejects an item from a different event with INVALID_INPUT", async () => {
    const other = await seedAttendeeFixture(testApp);
    const body = await assign({ itemId: other.items.open.id });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("soft-deletes an assigned item on remove (row preserved, hidden from list)", async () => {
    const assigned = await assign({
      itemId: fixture.items.open.id,
      quantity: 2,
    });
    expectNoGraphQLErrors(assigned);
    const targetId = assigned.data?.assignItem.assignedItems[0]?.id ?? "";

    const removed = await postGraphQL<{
      removeAssignedItem: { assignedItems: AssignedRow[] };
    }>({
      app: testApp.app,
      query: REMOVE,
      variables: { assignedItemId: targetId },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(removed);
    expect(removed.data?.removeAssignedItem.assignedItems).toHaveLength(1);

    // The removed row is soft-deleted (deleted_at set), not hard-deleted.
    const rows = await testApp
      .getDb()
      .select()
      .from(assignedItemsTable)
      .where(eq(assignedItemsTable.id, targetId));
    expect(rows[0]?.deletedAt).not.toBeNull();

    // A second remove on the already-removed row is NOT_FOUND.
    const again = await postGraphQL({
      app: testApp.app,
      query: REMOVE,
      variables: { assignedItemId: targetId },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(again, "NOT_FOUND");

    const active = await testApp
      .getDb()
      .select()
      .from(assignedItemsTable)
      .where(
        and(
          eq(assignedItemsTable.attendeeId, crewAttendeeId),
          isNull(assignedItemsTable.deletedAt),
        ),
      );
    expect(active).toHaveLength(1);
  });

  it("rejects removing an issued copy (issued items are locked, 0035)", async () => {
    const assigned = await assign({ itemId: fixture.items.open.id });
    expectNoGraphQLErrors(assigned);
    const targetId = assigned.data?.assignItem.assignedItems[0]?.id ?? "";
    await testApp
      .getDb()
      .update(assignedItemsTable)
      .set({ issuedAt: new Date() })
      .where(eq(assignedItemsTable.id, targetId));

    const removed = await postGraphQL({
      app: testApp.app,
      query: REMOVE,
      variables: { assignedItemId: targetId },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(removed, "ASSIGNED_ITEM_INVALID_TRANSITION");

    const rows = await testApp
      .getDb()
      .select()
      .from(assignedItemsTable)
      .where(eq(assignedItemsTable.id, targetId));
    expect(rows[0]?.deletedAt).toBeNull();
  });
});
