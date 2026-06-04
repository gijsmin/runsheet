import { assignedItems as assignedItemsTable } from "@runsheet/database";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { seedSystemData } from "@/modules/seed-data/system";

/**
 * Assigned-item assign/remove coverage (spec 0029 §Validation Rules / §State
 * Transitions; Task 08). Covers the eligibility matrix (deleted item / scope
 * excludes attendees / guestlist not targeted / wrong-event-or-out-of-scope
 * date), quantity -> N `approved` rows, soft-delete remove, and the foundation
 * boundary (only `approved` create + soft-delete remove; no request/approve/
 * revoke/issue path is exposed).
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

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    crewAttendeeId = await createCrewAttendee();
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
  ) =>
    postGraphQL<{ assignItem: { assignedItems: AssignedRow[] } }>({
      app: testApp.app,
      query: ASSIGN,
      variables: { attendeeId, input },
      headers: fixture.owner.auth,
    });

  it("creates one approved row per unit for the requested quantity", async () => {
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

  it("defaults quantity to a single row", async () => {
    const body = await assign({ itemId: fixture.items.open.id });
    expectNoGraphQLErrors(body);
    expect(body.data?.assignItem.assignedItems).toHaveLength(1);
  });

  it("exposes all non-deleted assigned-item statuses in attendee detail", async () => {
    const approved = await assign({ itemId: fixture.items.open.id });
    expectNoGraphQLErrors(approved);
    const approvedId = approved.data?.assignItem.assignedItems[0]?.id ?? "";

    const base = {
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId: crewAttendeeId,
      itemId: fixture.items.open.id,
      createdByUserId: fixture.owner.id,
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
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects an item not targeted to the attendee's guestlist", async () => {
    // vipOnly is targeted to VIP; the attendee is on Crew.
    const body = await assign({ itemId: fixture.items.vipOnly.id });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects a date on a not-date-specific item", async () => {
    const body = await assign({
      itemId: fixture.items.open.id,
      eventDateId: fixture.eventDates[0]?.id,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
  });

  it("rejects an event date outside a dated item's scope", async () => {
    // `dated` is scoped to eventDates[0]; eventDates[1] is out of scope.
    const body = await assign({
      itemId: fixture.items.dated.id,
      eventDateId: fixture.eventDates[1]?.id,
    });
    expectGraphQLErrorCode(body, "INVALID_INPUT");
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
});
