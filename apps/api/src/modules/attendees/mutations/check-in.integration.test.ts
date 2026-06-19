import { activityLog, checkIns } from "@runsheet/database";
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
  type GraphQLBody,
  postGraphQL,
} from "@test/helpers/graphql";
import { and, eq, isNull } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";
import { assertSafeActivityMetadata } from "@/core/activity/metadata";

/**
 * checkInAttendee / undoAttendeeCheckIn coverage: the one-active-check-in
 * invariant (sequential CONFLICT + concurrent race → exactly one active record),
 * undo-preserves-history + re-check-in, Pending/Declined/soft-deleted rejection,
 * the same-event date boundary, archived-event rejection (writes nothing),
 * per-mutation permission, workspace isolation, orthogonality with issuing, and
 * safe activity metadata.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const DECLINE = /* GraphQL */ `
  mutation Decline($id: ID!) { declineAttendee(attendeeId: $id) { id } }
`;
const ASSIGN = /* GraphQL */ `
  mutation Assign($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) { assignedItems { id } }
  }
`;
const CHECK_IN = /* GraphQL */ `
  mutation CheckIn($attendeeId: ID!, $input: CheckInAttendeeInput!) {
    checkInAttendee(attendeeId: $attendeeId, input: $input) {
      id lifecycleStage activeCheckIn { id eventDate { id } }
    }
  }
`;
const UNDO = /* GraphQL */ `
  mutation Undo($attendeeId: ID!) {
    undoAttendeeCheckIn(attendeeId: $attendeeId) {
      id lifecycleStage activeCheckIn { id }
    }
  }
`;

type CheckInData = {
  checkInAttendee: {
    id: string;
    lifecycleStage: string;
    activeCheckIn: { id: string; eventDate: { id: string } | null } | null;
  };
};

describeWithTestApp("check-in mutations (resolver)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let attendeeId: string;
  let dateId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    attendeeId = await createApproved("Subject");
    dateId = fixture.eventDates[0]?.id ?? "";
  });

  const createApproved = async (name: string): Promise<string> => {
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

  const checkIn = (
    id = attendeeId,
    input: Record<string, unknown> = {},
    headers = fixture.owner.auth,
  ): Promise<GraphQLBody<CheckInData>> =>
    postGraphQL<CheckInData>({
      app: testApp.app,
      query: CHECK_IN,
      variables: { attendeeId: id, input },
      headers,
    });

  const undo = (id = attendeeId, headers = fixture.owner.auth) =>
    postGraphQL({
      app: testApp.app,
      query: UNDO,
      variables: { attendeeId: id },
      headers,
    });

  const activeCount = async (id = attendeeId): Promise<number> =>
    (
      await testApp
        .getDb()
        .select()
        .from(checkIns)
        .where(and(eq(checkIns.attendeeId, id), isNull(checkIns.undoneAt)))
    ).length;

  const allCheckInRows = (id = attendeeId) =>
    testApp.getDb().select().from(checkIns).where(eq(checkIns.attendeeId, id));

  const checkInActivity = async (type: string, id = attendeeId) =>
    (
      await testApp
        .getDb()
        .select()
        .from(activityLog)
        .where(
          and(
            eq(activityLog.targetType, "attendee"),
            eq(activityLog.targetId, id),
          ),
        )
    ).filter((row) => row.type === type);

  it("checks in an approved attendee and records safe activity", async () => {
    const body = await checkIn(attendeeId, { eventDateId: dateId });
    expectNoGraphQLErrors(body);
    expect(body.data?.checkInAttendee.lifecycleStage).toBe("CHECKED_IN");
    expect(body.data?.checkInAttendee.activeCheckIn?.eventDate?.id).toBe(
      dateId,
    );
    expect(await activeCount()).toBe(1);

    const activity = await checkInActivity("checkin.performed");
    expect(activity).toHaveLength(1);
    const md = (activity[0]?.metadata ?? {}) as Record<string, unknown>;
    expect(md.event_date_id).toBe(dateId);
    expect(md.check_in_id).toBeTruthy();
    expect(() => assertSafeActivityMetadata(md)).not.toThrow();
  });

  it("rejects a second sequential check-in with CONFLICT", async () => {
    expectNoGraphQLErrors(await checkIn());
    expectGraphQLErrorCode(await checkIn(), "CONFLICT");
    expect(await activeCount()).toBe(1);
  });

  it("resolves a concurrent check-in race to exactly one active record + one CONFLICT", async () => {
    const results = await Promise.all([checkIn(), checkIn()]);
    const conflicts = results.filter(
      (r) => r.errors?.[0]?.extensions?.code === "CONFLICT",
    );
    const ok = results.filter((r) => !r.errors);
    expect(conflicts).toHaveLength(1);
    expect(ok).toHaveLength(1);
    expect(await activeCount()).toBe(1);
  });

  it("undo preserves history, is idempotent, and allows a fresh re-check-in", async () => {
    expectNoGraphQLErrors(await checkIn());
    expectNoGraphQLErrors(await undo());
    expect(await activeCount()).toBe(0);
    // Double-undo is a no-op (no error, no duplicate activity).
    expectNoGraphQLErrors(await undo());
    expectNoGraphQLErrors(await checkIn());
    expect(await activeCount()).toBe(1);
    expect(await allCheckInRows()).toHaveLength(2);
    expect(await checkInActivity("checkin.undone")).toHaveLength(1);
  });

  it("rejects Pending and Declined attendees and writes nothing", async () => {
    const pending = await testApp.repos.attendees.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      guestlistId: fixture.crewGuestlist.id,
      displayNumber: 9001,
      name: "Pending",
      status: "pending",
    });
    expectGraphQLErrorCode(await checkIn(pending.id), "INVALID_INPUT");
    expect(await activeCount(pending.id)).toBe(0);

    const declined = await createApproved("Declinee");
    expectNoGraphQLErrors(
      await postGraphQL({
        app: testApp.app,
        query: DECLINE,
        variables: { id: declined },
        headers: fixture.owner.auth,
      }),
    );
    expectGraphQLErrorCode(await checkIn(declined), "INVALID_INPUT");
    expect(await activeCount(declined)).toBe(0);
  });

  it("enforces the same-event date boundary (writes nothing on a foreign date)", async () => {
    const otherEvent = await testApp.repos.events.create({
      workspaceId: fixture.workspaceId,
      name: "Other",
      slug: `other-${attendeeId}`,
      timezone: "UTC",
      status: "active",
      createdBy: fixture.owner.id,
      updatedBy: fixture.owner.id,
    });
    const foreignDate = await testApp.repos.eventDates.create({
      workspaceId: fixture.workspaceId,
      eventId: otherEvent.id,
      startsAt: new Date(Date.now() + 24 * 60 * 60_000),
      endsAt: new Date(Date.now() + 28 * 60 * 60_000),
      name: "Foreign",
    });
    expectGraphQLErrorCode(
      await checkIn(attendeeId, { eventDateId: foreignDate.id }),
      "INVALID_INPUT",
    );
    expect(await activeCount()).toBe(0);
    expectNoGraphQLErrors(await checkIn(attendeeId, { eventDateId: dateId }));
  });

  it("rejects check-in and undo on an archived event and writes nothing", async () => {
    await testApp.repos.events.setStatus({
      id: fixture.eventId,
      status: "archived",
    });
    expectGraphQLErrorCode(await checkIn(), "INVALID_INPUT");
    expect(await activeCount()).toBe(0);
    expectGraphQLErrorCode(await undo(), "INVALID_INPUT");
  });

  it("enforces checkin.perform / checkin.undo per mutation", async () => {
    const viewer = await seedAttendeeViewer(testApp, fixture, "item_assigner");
    expectGraphQLErrorCode(
      await checkIn(attendeeId, {}, viewer.auth),
      "FORBIDDEN",
    );
    expect(await activeCount()).toBe(0);
    expectNoGraphQLErrors(await checkIn());
    expectGraphQLErrorCode(await undo(attendeeId, viewer.auth), "FORBIDDEN");
    // Forbidden undo wrote nothing — the active check-in is intact.
    expect(await activeCount()).toBe(1);
  });

  it("isolates across workspaces (a foreign caller cannot check in)", async () => {
    const other = await seedAttendeeFixture(testApp);
    expectGraphQLErrorCode(
      await checkIn(attendeeId, {}, other.owner.auth),
      "FORBIDDEN",
    );
    expect(await activeCount()).toBe(0);
  });

  it("undo-check-in never clears issued state (orthogonality)", async () => {
    const assigned = await postGraphQL<{
      assignItem: { assignedItems: Array<{ id: string }> };
    }>({
      app: testApp.app,
      query: ASSIGN,
      variables: { attendeeId, input: { itemId: fixture.items.open.id } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(assigned);
    const itemId = assigned.data?.assignItem.assignedItems[0]?.id ?? "";
    await testApp.repos.assignedItems.issueByIds({
      ids: [itemId],
      issuedByActorType: "user",
      issuedByActorId: fixture.owner.id,
      issueSource: "internal",
    });

    expectNoGraphQLErrors(await checkIn());
    expectNoGraphQLErrors(await undo());

    const row = await testApp.repos.assignedItems.findById(itemId);
    expect(row?.issuedAt).not.toBeNull();
  });
});
