import { randomUUID } from "node:crypto";
import { attendees as attendeesTable } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  createGraphQLWorkspace,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
  registerGraphQLUser,
} from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

/**
 * Soft-delete matrix + restore constraints (spec 0029 §State Transitions /
 * §Validation Rules; Task 07):
 * - a created-only attendee CAN be soft-deleted;
 * - an updated attendee CANNOT (history beyond `attendee.created`) -> directs to Decline;
 * - an assigned-then-removed attendee CANNOT while assignment activity exists;
 * - `restoreAttendee` clears `deleted_at`, and is rejected when the guestlist or
 *   event is archived/deleted.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const UPDATE = /* GraphQL */ `
  mutation Update($attendeeId: ID!, $input: UpdateAttendeeInput!) {
    updateAttendee(attendeeId: $attendeeId, input: $input) { id name }
  }
`;
const ASSIGN = /* GraphQL */ `
  mutation Assign($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) { id assignedItems { id } }
  }
`;
const REMOVE_ASSIGNED = /* GraphQL */ `
  mutation RemoveAssigned($assignedItemId: ID!) {
    removeAssignedItem(assignedItemId: $assignedItemId) { id }
  }
`;
const DELETE = /* GraphQL */ `
  mutation Delete($attendeeId: ID!) { deleteAttendee(attendeeId: $attendeeId) { id } }
`;
const RESTORE = /* GraphQL */ `
  mutation Restore($attendeeId: ID!) { restoreAttendee(attendeeId: $attendeeId) { id } }
`;

describeWithTestApp(
  "attendee soft-delete + restore (resolver)",
  (getTestApp) => {
    let testApp: TestApp;
    let fixture: AttendeeFixture;

    beforeEach(async () => {
      testApp = getTestApp();
      await truncateAll(testApp.getDb());
      await seedSystemData(testApp.getDb());
      fixture = await seedAttendeeFixture(testApp);
    });

    const createAttendee = async (name = "Subject"): Promise<string> => {
      const body = await postGraphQL<{ createAttendee: { id: string } }>({
        app: testApp.app,
        query: CREATE,
        variables: {
          eventId: fixture.eventId,
          input: {
            guestlistId: fixture.crewGuestlist.id,
            name,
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

    const deleteAttendee = (id: string) =>
      postGraphQL({
        app: testApp.app,
        query: DELETE,
        variables: { attendeeId: id },
        headers: fixture.owner.auth,
      });

    it("soft-deletes a created-only attendee", async () => {
      const id = await createAttendee();
      const body = await deleteAttendee(id);
      expectNoGraphQLErrors(body);

      const row = await testApp.repos.attendees.findById(id);
      expect(row?.deletedAt).not.toBeNull();
    });

    it("recomputes over_limit as attendees cross the plan limit on create, delete, and restore", async () => {
      // Isolated Free workspace whose only crossable limit is attendees-per-event
      // (1 event, 1 guestlist — within the Free event/guestlist/user limits), so
      // the workspace over-limit flag tracks the attendee count alone. (The shared
      // fixture seeds 3 guestlists, which already exceeds Free's limit of 2.)
      const owner = await registerGraphQLUser(testApp.app);
      const workspaceId = await createGraphQLWorkspace(
        testApp.app,
        owner.auth,
        "Attendee Limit",
      );
      const event = await testApp.repos.events.create({
        workspaceId,
        name: "Limit Event",
        slug: `limit-${randomUUID()}`,
        timezone: "UTC",
        status: "active",
        createdBy: owner.id,
        updatedBy: owner.id,
      });
      await testApp.repos.eventDates.create({
        workspaceId,
        eventId: event.id,
        startsAt: new Date("2026-07-01T10:00:00.000Z"),
        endsAt: new Date("2026-07-01T18:00:00.000Z"),
        name: "Day 1",
      });
      const guestlist = await testApp.repos.guestlists.create({
        workspaceId,
        eventId: event.id,
        name: "Crew",
        slug: `crew-${randomUUID()}`,
        codePrefix: "CRW",
        sortOrder: 0,
      });
      // Free attendeesPerEvent limit is 50; pre-seed exactly 50 active attendees
      // so the boundary is reached without 50 mutation round-trips.
      await testApp
        .getDb()
        .insert(attendeesTable)
        .values(
          Array.from({ length: 50 }, (_, i) => ({
            workspaceId,
            eventId: event.id,
            guestlistId: guestlist.id,
            displayNumber: i + 1,
            name: `Seed ${i + 1}`,
          })),
        );
      const isOverLimit = async (): Promise<boolean> =>
        (await testApp.repos.workspaceBilling.findByWorkspaceId(workspaceId))
          ?.overLimit ?? false;
      const mutate = (query: string, variables: Record<string, unknown>) =>
        postGraphQL({
          app: testApp.app,
          query,
          variables,
          headers: owner.auth,
        });

      // Create the 51st via the mutation → 51 > 50 → enters over-limit.
      const created = await postGraphQL<{ createAttendee: { id: string } }>({
        app: testApp.app,
        query: CREATE,
        variables: {
          eventId: event.id,
          input: { guestlistId: guestlist.id, name: "Tipping point" },
        },
        headers: owner.auth,
      });
      expectNoGraphQLErrors(created);
      const id = created.data?.createAttendee.id ?? "";
      expect(await isOverLimit()).toBe(true);

      // Delete it → back to 50 → clears.
      expectNoGraphQLErrors(await mutate(DELETE, { attendeeId: id }));
      expect(await isOverLimit()).toBe(false);

      // Restore it → 51 again → re-enters.
      expectNoGraphQLErrors(await mutate(RESTORE, { attendeeId: id }));
      expect(await isOverLimit()).toBe(true);
    });

    it("blocks soft-delete once the attendee has been updated (directs to Decline)", async () => {
      const id = await createAttendee("Before");
      const updated = await postGraphQL({
        app: testApp.app,
        query: UPDATE,
        variables: { attendeeId: id, input: { name: "After" } },
        headers: fixture.owner.auth,
      });
      expectNoGraphQLErrors(updated);

      const body = await deleteAttendee(id);
      expectGraphQLErrorCode(body, "CONFLICT");
      const row = await testApp.repos.attendees.findById(id);
      expect(row?.deletedAt).toBeNull();
    });

    it("blocks soft-delete while an assigned-item exists, and still blocks after it is removed (assignment activity remains)", async () => {
      const id = await createAttendee("Assignee");
      const assigned = await postGraphQL<{
        assignItem: { assignedItems: Array<{ id: string }> };
      }>({
        app: testApp.app,
        query: ASSIGN,
        variables: {
          attendeeId: id,
          input: { itemId: fixture.items.open.id },
        },
        headers: fixture.owner.auth,
      });
      expectNoGraphQLErrors(assigned);
      const assignedItemId =
        assigned.data?.assignItem.assignedItems[0]?.id ?? "";

      // With a live assigned item, delete is blocked.
      expectGraphQLErrorCode(await deleteAttendee(id), "CONFLICT");

      // Remove the assigned item; the `assigned_item.created`/`removed` activity
      // remains, so the attendee still has history and delete stays blocked.
      const removed = await postGraphQL({
        app: testApp.app,
        query: REMOVE_ASSIGNED,
        variables: { assignedItemId },
        headers: fixture.owner.auth,
      });
      expectNoGraphQLErrors(removed);
      expectGraphQLErrorCode(await deleteAttendee(id), "CONFLICT");

      const row = await testApp.repos.attendees.findById(id);
      expect(row?.deletedAt).toBeNull();
    });

    it("restores a soft-deleted attendee, clearing deleted_at and being idempotent", async () => {
      const id = await createAttendee();
      expectNoGraphQLErrors(await deleteAttendee(id));

      const restored = await postGraphQL({
        app: testApp.app,
        query: RESTORE,
        variables: { attendeeId: id },
        headers: fixture.owner.auth,
      });
      expectNoGraphQLErrors(restored);
      const row = await testApp.repos.attendees.findById(id);
      expect(row?.deletedAt).toBeNull();

      // Restoring an already-live attendee is a no-op (still succeeds).
      const again = await postGraphQL({
        app: testApp.app,
        query: RESTORE,
        variables: { attendeeId: id },
        headers: fixture.owner.auth,
      });
      expectNoGraphQLErrors(again);
    });

    it("rejects restore when the attendee's guestlist is archived (CONFLICT)", async () => {
      const id = await createAttendee();
      expectNoGraphQLErrors(await deleteAttendee(id));

      // Archive the attendee's guestlist after the soft-delete.
      await testApp.repos.guestlists.setStatus({
        id: fixture.crewGuestlist.id,
        status: "archived",
        archivedAt: new Date(),
      });

      const body = await postGraphQL({
        app: testApp.app,
        query: RESTORE,
        variables: { attendeeId: id },
        headers: fixture.owner.auth,
      });
      expectGraphQLErrorCode(body, "CONFLICT");
      const row = await testApp.repos.attendees.findById(id);
      expect(row?.deletedAt).not.toBeNull();
    });

    it("rejects restore when the event is archived (INVALID_INPUT via assertEventEditable)", async () => {
      const id = await createAttendee();
      expectNoGraphQLErrors(await deleteAttendee(id));

      await testApp.repos.events.setStatus({
        id: fixture.eventId,
        status: "archived",
        archivedAt: new Date(),
      });

      const body = await postGraphQL({
        app: testApp.app,
        query: RESTORE,
        variables: { attendeeId: id },
        headers: fixture.owner.auth,
      });
      expectGraphQLErrorCode(body, "INVALID_INPUT");
    });
  },
);
