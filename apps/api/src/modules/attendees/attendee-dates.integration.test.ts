import { randomUUID } from "node:crypto";
import { activityLog, eventDates } from "@runsheet/database";
import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import {
  type AuthHeaders,
  expectGraphQLErrorCode,
  expectNoGraphQLErrors,
  postGraphQL,
} from "@test/helpers/graphql";
import { eq } from "drizzle-orm";
import { beforeEach, expect, it } from "vitest";

/**
 * Date-specific attendees (spec 0036): attendee_dates capture, the per-event
 * count rule, set-based edit + block-on-conflict, the assign-time attendee-date
 * guard, and the event-date deletion guard. The fixture event has two dates
 * (Day 1, Day 2), so it always exercises the "2+ dates → require one" path.
 */
const CREATE_ATTENDEE = /* GraphQL */ `
  mutation CreateAttendee($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) {
      id
      eventDates { id name }
    }
  }
`;

const UPDATE_ATTENDEE = /* GraphQL */ `
  mutation UpdateAttendee($attendeeId: ID!, $input: UpdateAttendeeInput!) {
    updateAttendee(attendeeId: $attendeeId, input: $input) {
      id
      eventDates { id }
    }
  }
`;

const ASSIGN_ITEM = /* GraphQL */ `
  mutation AssignItem($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) {
      id
      assignedItems { id eventDate { id } }
    }
  }
`;

const REMOVE_EVENT_DATE = /* GraphQL */ `
  mutation RemoveEventDate($eventDateId: ID!) {
    removeEventDate(eventDateId: $eventDateId)
  }
`;

type CreatedAttendee = {
  id: string;
  eventDates: Array<{ id: string; name: string | null }>;
};

describeWithTestApp("attendee event dates (spec 0036)", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let secondDateId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);
    // The fixture event is single-date by default; add a second date so the
    // event is multi-date for these tests.
    const second = await testApp.repos.eventDates.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      startsAt: new Date(Date.now() + 72 * 60 * 60_000),
      endsAt: new Date(Date.now() + 76 * 60 * 60_000),
      name: "Day 2",
    });
    secondDateId = second.id;
  });

  const day1 = () => fixture.eventDates[0]?.id ?? "";
  const day2 = () => secondDateId;

  const createVipAttendee = (input: Record<string, unknown>) =>
    postGraphQL<{ createAttendee: CreatedAttendee }>({
      app: testApp.app,
      query: CREATE_ATTENDEE,
      variables: {
        eventId: fixture.eventId,
        input: { guestlistId: fixture.vipGuestlist.id, name: "Dana", ...input },
      },
      headers: fixture.owner.auth,
    });

  const updateAttendee = (
    attendeeId: string,
    input: Record<string, unknown>,
    auth: AuthHeaders = fixture.owner.auth,
  ) =>
    postGraphQL<{
      updateAttendee: { id: string; eventDates: { id: string }[] };
    }>({
      app: testApp.app,
      query: UPDATE_ATTENDEE,
      variables: { attendeeId, input },
      headers: auth,
    });

  const assignItem = (attendeeId: string, input: Record<string, unknown>) =>
    postGraphQL({
      app: testApp.app,
      query: ASSIGN_ITEM,
      variables: { attendeeId, input },
      headers: fixture.owner.auth,
    });

  it("requires at least one date for a multi-date event (omitted and empty)", async () => {
    expectGraphQLErrorCode(await createVipAttendee({}), "INVALID_INPUT");
    expectGraphQLErrorCode(
      await createVipAttendee({ eventDateIds: [] }),
      "INVALID_INPUT",
    );
  });

  it("creates with selected dates and exposes them sorted", async () => {
    const body = await createVipAttendee({ eventDateIds: [day2(), day1()] });
    expectNoGraphQLErrors(body);
    const dates = body.data?.createAttendee.eventDates ?? [];
    expect(dates.map((date) => date.id)).toEqual([day1(), day2()]);
  });

  it("rejects an event date from another event", async () => {
    expectGraphQLErrorCode(
      await createVipAttendee({ eventDateIds: [randomUUID()] }),
      "INVALID_INPUT",
    );
  });

  it("edits the attendee's dates and treats a reordered set as a no-op", async () => {
    const created = await createVipAttendee({
      eventDateIds: [day1(), day2()],
    });
    const attendeeId = created.data?.createAttendee.id ?? "";

    const reordered = await updateAttendee(attendeeId, {
      eventDateIds: [day2(), day1()],
    });
    expectNoGraphQLErrors(reordered);
    expect(reordered.data?.updateAttendee.eventDates).toHaveLength(2);

    const narrowed = await updateAttendee(attendeeId, {
      eventDateIds: [day2()],
    });
    expectNoGraphQLErrors(narrowed);
    expect(narrowed.data?.updateAttendee.eventDates.map((d) => d.id)).toEqual([
      day2(),
    ]);
  });

  it("blocks emptying a multi-date attendee's dates (last-date removal)", async () => {
    const created = await createVipAttendee({
      eventDateIds: [day1(), day2()],
    });
    const attendeeId = created.data?.createAttendee.id ?? "";

    // The UI prevents this client-side (minSelected=1); the resolver is the
    // backstop — an empty set on a multi-date event is rejected on update too.
    expectGraphQLErrorCode(
      await updateAttendee(attendeeId, { eventDateIds: [] }),
      "INVALID_INPUT",
    );
  });

  it("blocks removing a date that still has an assigned item pinned to it", async () => {
    const created = await createVipAttendee({
      eventDateIds: [day1(), day2()],
    });
    const attendeeId = created.data?.createAttendee.id ?? "";

    const assigned = await assignItem(attendeeId, {
      itemId: fixture.items.dated.id,
      eventDateId: day1(),
    });
    expectNoGraphQLErrors(assigned);

    const blocked = await updateAttendee(attendeeId, {
      eventDateIds: [day2()],
    });
    expectGraphQLErrorCode(blocked, "ATTENDEE_DATE_HAS_ASSIGNED_ITEMS");
    const conflicts = (
      blocked.errors?.[0]?.extensions as
        | { details?: { conflicts?: Array<{ itemId: string }> } }
        | undefined
    )?.details?.conflicts;
    expect(conflicts?.[0]?.itemId).toBe(fixture.items.dated.id);
  });

  it.each(["revoked", "declined"] as const)(
    "allows removing a date whose only assigned items are %s",
    async (status) => {
      const created = await createVipAttendee({
        eventDateIds: [day1(), day2()],
      });
      const attendeeId = created.data?.createAttendee.id ?? "";

      expectNoGraphQLErrors(
        await assignItem(attendeeId, {
          itemId: fixture.items.dated.id,
          eventDateId: day1(),
        }),
      );
      const rows = await testApp.repos.assignedItems.listByAttendeeIds({
        attendeeIds: [attendeeId],
      });
      await testApp.repos.assignedItems.updateStatusByIds({
        ids: rows.map((row) => row.id),
        status,
      });

      const removed = await updateAttendee(attendeeId, {
        eventDateIds: [day2()],
      });
      expectNoGraphQLErrors(removed);
      expect(
        removed.data?.updateAttendee.eventDates.map((date) => date.id),
      ).toEqual([day2()]);
    },
  );

  it("records dates_updated with from/to in canonical order regardless of storage order", async () => {
    // Two dates whose id order reverses their chronological order, so a raw
    // by-id `from` list would differ from the canonical (starts_at) sort.
    const earlierId = "ffffffff-ffff-4fff-8fff-ffffffffffff";
    const laterId = "00000000-0000-4000-8000-000000000001";
    await testApp
      .getDb()
      .insert(eventDates)
      .values([
        {
          id: earlierId,
          workspaceId: fixture.workspaceId,
          eventId: fixture.eventId,
          startsAt: new Date(Date.now() + 100 * 60 * 60_000),
          endsAt: new Date(Date.now() + 101 * 60 * 60_000),
          name: "Earlier",
        },
        {
          id: laterId,
          workspaceId: fixture.workspaceId,
          eventId: fixture.eventId,
          startsAt: new Date(Date.now() + 200 * 60 * 60_000),
          endsAt: new Date(Date.now() + 201 * 60 * 60_000),
          name: "Later",
        },
      ]);

    const created = await createVipAttendee({
      eventDateIds: [earlierId, laterId],
    });
    const attendeeId = created.data?.createAttendee.id ?? "";

    expectNoGraphQLErrors(
      await updateAttendee(attendeeId, { eventDateIds: [laterId] }),
    );

    const [activity] = await testApp
      .getDb()
      .select()
      .from(activityLog)
      .where(eq(activityLog.type, "attendee.dates_updated"));
    const eventDatesMeta = (
      activity?.metadata as
        | { event_dates?: { from: string[]; to: string[] } }
        | undefined
    )?.event_dates;
    expect(eventDatesMeta?.from).toEqual([earlierId, laterId]);
    expect(eventDatesMeta?.to).toEqual([laterId]);
  });

  it("rejects assigning a date-pinned item for a date the attendee does not attend", async () => {
    const created = await createVipAttendee({ eventDateIds: [day2()] });
    const attendeeId = created.data?.createAttendee.id ?? "";

    // `dated` targets Day 1, but the attendee only attends Day 2.
    const rejected = await assignItem(attendeeId, {
      itemId: fixture.items.dated.id,
      eventDateId: day1(),
    });
    expectGraphQLErrorCode(rejected, "ASSIGNED_ITEM_DATE_UNAVAILABLE");
  });

  it("allows assigning a non-date-specific item regardless of attendee dates", async () => {
    const created = await createVipAttendee({ eventDateIds: [day2()] });
    const attendeeId = created.data?.createAttendee.id ?? "";

    const assigned = await assignItem(attendeeId, {
      itemId: fixture.items.open.id,
    });
    expectNoGraphQLErrors(assigned);
  });

  it("blocks deleting an event date that attendees reference", async () => {
    const created = await createVipAttendee({
      eventDateIds: [day1(), day2()],
    });
    expect(created.data?.createAttendee.id).toBeTruthy();

    // Day 2 has no item references, so only the attendee guard can block it.
    const removed = await postGraphQL({
      app: testApp.app,
      query: REMOVE_EVENT_DATE,
      variables: { eventDateId: day2() },
      headers: fixture.owner.auth,
    });
    expectGraphQLErrorCode(removed, "INVALID_INPUT");
    const details = removed.errors?.[0]?.extensions as
      | { details?: { itemIds?: string[]; attendeeIds?: string[] } }
      | undefined;
    expect(details?.details?.attendeeIds?.length ?? 0).toBeGreaterThan(0);
    expect(details?.details?.itemIds ?? []).toHaveLength(0);
  });
});
