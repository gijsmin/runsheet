import { seedSystemData } from "@runsheet/database/seed/system";
import { describeWithTestApp, type TestApp } from "@test/helpers/app";
import {
  type AttendeeFixture,
  seedAttendeeFixture,
  seedAttendeeViewer,
} from "@test/helpers/attendee-seed";
import { truncateAll } from "@test/helpers/db";
import { expectNoGraphQLErrors, postGraphQL } from "@test/helpers/graphql";
import { beforeEach, expect, it } from "vitest";

/**
 * Read surface for the 0035 check-in / issuing model: the per-row issuing fields
 * (issuedAt / issueSource / issuedBy), the CheckIn type via Attendee.activeCheckIn
 * (gated by checkin.view), and the derived Attendee.lifecycleStage. State is
 * seeded directly through the repos so this exercises the read path independently
 * of the mutations.
 */
const CREATE = /* GraphQL */ `
  mutation Create($eventId: ID!, $input: CreateAttendeeInput!) {
    createAttendee(eventId: $eventId, input: $input) { id }
  }
`;
const ASSIGN = /* GraphQL */ `
  mutation Assign($attendeeId: ID!, $input: AssignItemInput!) {
    assignItem(attendeeId: $attendeeId, input: $input) {
      assignedItems { id }
    }
  }
`;
const READ = /* GraphQL */ `
  query Read($id: ID!) {
    attendee(id: $id) {
      id
      lifecycleStage
      activeCheckIn { id checkedInAt checkedInBy { id } eventDate { id } }
      assignedItems { id issuedAt issueSource issuedBy { id } }
    }
  }
`;

type ReadResult = {
  attendee: {
    id: string;
    lifecycleStage: string;
    activeCheckIn: {
      id: string;
      checkedInAt: string;
      checkedInBy: { id: string } | null;
      eventDate: { id: string } | null;
    } | null;
    assignedItems: Array<{
      id: string;
      issuedAt: string | null;
      issueSource: string | null;
      issuedBy: { id: string } | null;
    }>;
  } | null;
};

describeWithTestApp("check-in / issuing read surface", (getTestApp) => {
  let testApp: TestApp;
  let fixture: AttendeeFixture;
  let attendeeId: string;
  let assignedItemId: string;

  beforeEach(async () => {
    testApp = getTestApp();
    await truncateAll(testApp.getDb());
    await seedSystemData(testApp.getDb());
    fixture = await seedAttendeeFixture(testApp);

    const created = await postGraphQL<{ createAttendee: { id: string } }>({
      app: testApp.app,
      query: CREATE,
      variables: {
        eventId: fixture.eventId,
        input: {
          guestlistId: fixture.crewGuestlist.id,
          name: "Reader",
          customFieldValues: [
            { customFieldId: fixture.crewRequiredField.id, value: "B" },
          ],
        },
      },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(created);
    attendeeId = created.data?.createAttendee.id ?? "";

    // Owner holds item.approve, so the assign defaults to an approved row.
    const assigned = await postGraphQL<{
      assignItem: { assignedItems: Array<{ id: string }> };
    }>({
      app: testApp.app,
      query: ASSIGN,
      variables: { attendeeId, input: { itemId: fixture.items.open.id } },
      headers: fixture.owner.auth,
    });
    expectNoGraphQLErrors(assigned);
    assignedItemId = assigned.data?.assignItem.assignedItems[0]?.id ?? "";
  });

  const read = (headers = fixture.owner.auth) =>
    postGraphQL<ReadResult>({
      app: testApp.app,
      query: READ,
      variables: { id: attendeeId },
      headers,
    });

  const issueTheItem = () =>
    testApp.repos.assignedItems.issueByIds({
      ids: [assignedItemId],
      issuedByActorType: "user",
      issuedByActorId: fixture.owner.id,
      issueSource: "internal",
    });

  it("exposes the issuing fields and the derived ISSUED stage", async () => {
    await issueTheItem();
    const body = await read();
    expectNoGraphQLErrors(body);
    const row = body.data?.attendee?.assignedItems[0];
    expect(row?.issuedAt).not.toBeNull();
    expect(row?.issueSource).toBe("INTERNAL");
    expect(row?.issuedBy?.id).toBe(fixture.owner.id);
    expect(body.data?.attendee?.activeCheckIn).toBeNull();
    expect(body.data?.attendee?.lifecycleStage).toBe("ISSUED");
  });

  it("resolves an active check-in (CHECKED_IN outranks issued) and gates it by checkin.view", async () => {
    await issueTheItem();
    const dateId = fixture.eventDates[0]?.id;
    await testApp.repos.checkIns.create({
      workspaceId: fixture.workspaceId,
      eventId: fixture.eventId,
      attendeeId,
      eventDateId: dateId,
      checkedInByActorType: "user",
      checkedInByActorId: fixture.owner.id,
    });

    // Owner sees the check-in; CHECKED_IN takes precedence over all-issued.
    const ownerBody = await read();
    expectNoGraphQLErrors(ownerBody);
    expect(ownerBody.data?.attendee?.activeCheckIn?.checkedInBy?.id).toBe(
      fixture.owner.id,
    );
    expect(ownerBody.data?.attendee?.activeCheckIn?.eventDate?.id).toBe(dateId);
    expect(ownerBody.data?.attendee?.lifecycleStage).toBe("CHECKED_IN");

    // Item Assigner lacks checkin.view: the check-in is hidden and the stage
    // falls back to the issued state it is allowed to see.
    const viewer = await seedAttendeeViewer(testApp, fixture, "item_assigner");
    const viewerBody = await read(viewer.auth);
    expectNoGraphQLErrors(viewerBody);
    expect(viewerBody.data?.attendee?.activeCheckIn).toBeNull();
    expect(viewerBody.data?.attendee?.lifecycleStage).toBe("ISSUED");
  });
});
